import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { CHARACTERS } from './src/data/characters.ts';
import { CHARACTER_IMAGES } from './src/data/characterImages.ts';
import {
  computeTrainingPvpBonus,
  getCharacterPhaseMoveset,
} from './src/data/movesets.ts';
import { SEED_GROUPS, SEED_USERS } from './src/data/exercises.ts';
import {
  buildUserPvpCosmeticLoadout,
  DAILY_PVP_COIN_CAP,
  DAILY_PVP_XP_CAP,
  getShopItemById,
} from './src/data/shopCatalog.ts';
import type {
  CommunityGroup,
  DailyAccessoryPurchaseTracker,
  DailyPvpXpTracker,
  DailyShopPurchaseTracker,
  DailySurvivalCoinTracker,
  Duel3DActionKind,
  Duel3DArenaId,
  Duel3DBoostKind,
  Duel3DFighterState,
  Duel3DMatchState,
  Duel3DObstacle,
  Duel3DSkyDrop,
  EquippedAccessories,
  EquippedCosmetics,
  FriendNotification,
  KothActionType,
  KothFighterState,
  KothPlayerEntry,
  KothRoomState,
  KothRoundEvent,
  KothRoundState,
  PvpCosmeticLoadout,
  PvpEmoteEvent,
  PvpMatchKind,
  Routine,
  UserInventoryEntry,
  UserProfile,
} from './src/types/animefit.ts';

function parseCliFlag(flag: string): string | null {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === flag && i + 1 < args.length) {
      return args[i + 1];
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return null;
}

const CLI_PORT = Number(parseCliFlag('--port'));
const ENV_PORT = Number(process.env.PORT);
const PORT =
  Number.isFinite(CLI_PORT) && CLI_PORT > 0
    ? CLI_PORT
    : Number.isFinite(ENV_PORT) && ENV_PORT > 0
    ? ENV_PORT
    : 3000;
const HOST = parseCliFlag('--host') || process.env.HOST || '0.0.0.0';
const CWD_DATA_FILE = path.join(process.cwd(), '.animefit_db.json');
const TMP_DATA_FILE = path.join(os.tmpdir(), '.animefit_db.json');
const CWD_SESSIONS_FILE = path.join(process.cwd(), '.animefit_sessions.json');
const TMP_SESSIONS_FILE = path.join(os.tmpdir(), '.animefit_sessions.json');

function resolveWritableFilePath(preferred: string, fallback: string): string {
  try {
    const dir = path.dirname(preferred);
    fs.accessSync(dir, fs.constants.W_OK);
    if (fs.existsSync(preferred)) {
      fs.accessSync(preferred, fs.constants.W_OK);
    }
    return preferred;
  } catch {
    return fallback;
  }
}

const DATA_FILE = resolveWritableFilePath(CWD_DATA_FILE, TMP_DATA_FILE);
const SESSIONS_FILE = resolveWritableFilePath(CWD_SESSIONS_FILE, TMP_SESSIONS_FILE);
const SESSION_COOKIE = 'animefit_sid';
const EXCLUSIVE_GOKU_EMAIL = 'cesarcorreaa349@gmail.com';

interface DbUserRecord {
  username: string;
  email: string;
  pass?: string;
  passHash?: string;
  charId: string;
  xp: number;
  workoutsDone: number;
  prs: Record<string, number>;
  oneRmRecords?: Record<string, number>;
  history: unknown[];
  friends: string[];
  friendNotifications?: FriendNotification[];
  groups: string[];
  customExercises: unknown[];
  routines: Routine[];
  routineFolders?: unknown[];
  storyRoutineId?: string;
  pvpWins?: number;
  pvpLosses?: number;
  survivalBestWave?: number;
  dailyStreakCount?: number;
  dailyStreakBest?: number;
  dailyStreakLastDate?: string | null;
  story?: unknown;
  profileSetup?: unknown;
  wellness?: unknown;
  coins?: number;
  secondaryCoins?: number;
  unlockedChars?: string[];
  charXpOffsets?: Record<string, number>;
  inventory?: UserInventoryEntry[];
  equippedCosmetics?: EquippedCosmetics;
  ownedAccessories?: string[];
  equippedAccessories?: EquippedAccessories;
  shopDailyPurchases?: DailyShopPurchaseTracker;
  accessoryShopDailyPurchases?: DailyAccessoryPurchaseTracker;
  pvpDailyXp?: DailyPvpXpTracker;
  survivalDailyCoins?: DailySurvivalCoinTracker;
  pvpDailyCoinTracker?: { dateKey: string; coinsEarned: number };
  roomBestFloor?: number;
  roomBossMilestonesDefeated?: number[];
  roomSagaProgress?: Record<
    string,
    {
      unlocked?: boolean;
      bestWave?: number;
      completed?: boolean;
      checkpoints?: number[];
      bossMilestones?: number[];
    }
  >;
  ownedPets?: string[];
  equippedPetId?: string | null;
  claimedStorySagaChests?: string[];
  newContentIndicators?: Record<string, string[]>;
  [key: string]: unknown;
}

interface CoopBossState {
  weekKey: string;
  bossName: string;
  bossTitle: string;
  bossColor: string;
  maxHp: number;
  hp: number;
  defeated: boolean;
  contributors: Record<string, { damage: number; strikes: number; lastDateKey: string }>;
}

interface DbShape {
  users: Record<string, DbUserRecord>;
  groups: CommunityGroup[];
  activeWorkouts: Record<string, unknown>;
  coopBoss?: CoopBossState;
}

interface SessionRecord {
  username: string;
  createdAt: number;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(
  password: string,
  passHash?: string,
  legacyPlain?: string
): { valid: boolean; needsUpgrade: boolean } {
  if (typeof passHash === 'string' && passHash.startsWith('scrypt:')) {
    const parts = passHash.split(':');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, salt, expectedHex] = parts;
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const expected = Buffer.from(expectedHex, 'hex');
      if (derived.length !== expected.length) {
        return { valid: false, needsUpgrade: false };
      }
      return {
        valid: crypto.timingSafeEqual(derived, expected),
        needsUpgrade: false,
      };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }
  if (typeof legacyPlain === 'string' && legacyPlain.length > 0) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(legacyPlain, 'utf8');
    if (a.length !== b.length) return { valid: false, needsUpgrade: false };
    const ok = crypto.timingSafeEqual(a, b);
    return { valid: ok, needsUpgrade: ok };
  }
  return { valid: false, needsUpgrade: false };
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const WS_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

function signWsToken(username: string, ttlMs = 10 * 60 * 1000): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + ttlMs }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', WS_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyWsToken(
  token: string | null | undefined,
  db: DbShape
): string | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', WS_SIGNING_SECRET)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { u?: unknown; exp?: unknown };
    if (
      typeof parsed.u !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return resolveUsernameKey(db.users, parsed.u);
  } catch {
    return null;
  }
}

let memorySessions: Record<string, SessionRecord> | null = null;

function readSessions(): Record<string, SessionRecord> {
  if (memorySessions) return memorySessions;
  try {
    const target = fs.existsSync(SESSIONS_FILE)
      ? SESSIONS_FILE
      : fs.existsSync(CWD_SESSIONS_FILE)
      ? CWD_SESSIONS_FILE
      : null;
    if (!target) {
      memorySessions = {};
      return memorySessions;
    }
    const raw = fs.readFileSync(target, 'utf8');
    if (!raw.trim()) {
      memorySessions = {};
      return memorySessions;
    }
    memorySessions = JSON.parse(raw) as Record<string, SessionRecord>;
    return memorySessions;
  } catch {
    memorySessions = {};
    return memorySessions;
  }
}

function writeSessions(sessions: Record<string, SessionRecord>): void {
  memorySessions = sessions;
  try {
    const tmpFile = `${SESSIONS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(sessions), 'utf8');
    fs.renameSync(tmpFile, SESSIONS_FILE);
  } catch {
    // Keep in-memory sessions if filesystem is read-only
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isHttpsRequest(req: express.Request): boolean {
  return (
    req.secure ||
    req.get('x-forwarded-proto') === 'https' ||
    process.env.NODE_ENV === 'production'
  );
}

function buildCookieString(
  name: string,
  value: string,
  maxAgeSec: number,
  isHttps: boolean
): string {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function setSessionCookie(
  req: express.Request,
  res: express.Response,
  token: string
): void {
  res.setHeader(
    'Set-Cookie',
    buildCookieString(SESSION_COOKIE, token, 31536000, isHttpsRequest(req))
  );
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  res.setHeader(
    'Set-Cookie',
    buildCookieString(SESSION_COOKIE, '', 0, isHttpsRequest(req))
  );
}

function isAllowedCorsOrigin(origin: string, serverHost?: string): boolean {
  try {
    if (
      origin.startsWith('capacitor://') ||
      origin.startsWith('ionic://') ||
      origin.startsWith('file://')
    ) {
      return true;
    }
    const parsed = new URL(origin);
    if (serverHost && parsed.host === serverHost) return true;
    const configured = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (configured.includes(origin) || configured.includes(parsed.host)) {
      return true;
    }
    const hostname = parsed.hostname.toLowerCase();
    return (
      hostname === 'animefit-2.onrender.com' ||
      hostname.endsWith('.vercel.app') ||
      hostname.endsWith('.onrender.com') ||
      hostname.endsWith('.run.app') ||
      hostname === 'aistudio.google.com' ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

function verifyMutationOrigin(
  req: express.Request,
  res: express.Response
): boolean {
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (origin && origin !== 'null') {
    if (!isAllowedCorsOrigin(origin, host)) {
      res.status(403).json({ error: 'Origen no permitido' });
      return false;
    }
    return true;
  }
  if (req.get('x-requested-with') !== 'animefit') {
    res.status(403).json({ error: 'Solicitud no autorizada' });
    return false;
  }
  return true;
}

function createServerSeedUsers(): Record<string, DbUserRecord> {
  const seeded: Record<string, DbUserRecord> = {};
  for (const [k, u] of Object.entries(SEED_USERS)) {
    const clone = JSON.parse(JSON.stringify(u)) as DbUserRecord;
    const rawPass = clone.pass || '123';
    delete clone.pass;
    clone.passHash = hashPassword(rawPass);
    seeded[k] = clone;
  }
  return seeded;
}

let memoryDb: DbShape | null = null;

function readPersistedState(): DbShape {
  if (memoryDb) return memoryDb;
  let dirty = false;
  let parsed: (DbShape & { sessionUser?: unknown }) | null = null;

  try {
    const target = fs.existsSync(DATA_FILE)
      ? DATA_FILE
      : fs.existsSync(CWD_DATA_FILE)
      ? CWD_DATA_FILE
      : null;
    if (target) {
      const raw = fs.readFileSync(target, 'utf8');
      if (raw.trim()) {
        parsed = JSON.parse(raw) as DbShape & { sessionUser?: unknown };
      }
    }
  } catch {
    parsed = null;
  }

  if (!parsed || !parsed.users) {
    const initial: DbShape = {
      users: createServerSeedUsers(),
      groups: JSON.parse(JSON.stringify(SEED_GROUPS)) as CommunityGroup[],
      activeWorkouts: {},
    };
    writePersistedState(initial);
    return initial;
  }

  if ('sessionUser' in parsed) {
    delete parsed.sessionUser;
    dirty = true;
  }

  if (!Array.isArray(parsed.groups)) {
    parsed.groups = JSON.parse(JSON.stringify(SEED_GROUPS)) as CommunityGroup[];
    dirty = true;
  }

  if (!parsed.activeWorkouts || typeof parsed.activeWorkouts !== 'object') {
    parsed.activeWorkouts = {};
    dirty = true;
  }

  // Ensure any existing plaintext passwords in persisted DB are hashed cleanly on server
  for (const u of Object.values(parsed.users)) {
    if (u && typeof u.pass === 'string' && u.pass.length > 0 && !u.passHash) {
      u.passHash = hashPassword(u.pass);
      delete u.pass;
      dirty = true;
    } else if (u && 'pass' in u) {
      delete u.pass;
      dirty = true;
    }
  }

  const clean: DbShape = {
    users: parsed.users,
    groups: parsed.groups,
    activeWorkouts: parsed.activeWorkouts,
    coopBoss: parsed.coopBoss,
  };
  memoryDb = clean;

  if (dirty) {
    writePersistedState(clean);
  }
  return clean;
}

function writePersistedState(state: DbShape): void {
  const sanitized: DbShape = {
    users: state.users || {},
    groups: state.groups || [],
    activeWorkouts: state.activeWorkouts || {},
    ...(state.coopBoss ? { coopBoss: state.coopBoss } : {}),
  };
  memoryDb = sanitized;
  try {
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(sanitized), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

function resolveUsernameKey(
  users: Record<string, DbUserRecord>,
  candidate: string | null | undefined
): string | null {
  if (!candidate) return null;
  if (users[candidate]) return candidate;
  const lower = candidate.trim().toLowerCase();
  const found = Object.values(users).find(
    (u) => u.username.toLowerCase() === lower
  );
  return found ? found.username : null;
}

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token || null;
}

function getAuthenticatedUsername(
  headersOrCookie:
    | string
    | { cookie?: string; authorization?: string }
    | undefined,
  db: DbShape
): string | null {
  const cookieHeader =
    typeof headersOrCookie === 'string'
      ? headersOrCookie
      : headersOrCookie?.cookie;
  const authHeader =
    typeof headersOrCookie === 'object' && headersOrCookie
      ? headersOrCookie.authorization
      : undefined;

  const bearerToken = extractBearerToken(authHeader);
  const cookies = parseCookies(cookieHeader);
  const cookieToken = cookies[SESSION_COOKIE];
  const sessions = readSessions();

  for (const candidate of [bearerToken, cookieToken]) {
    if (!candidate) continue;
    const rec = sessions[hashSessionToken(candidate)];
    if (!rec) continue;
    const resolved = resolveUsernameKey(db.users, rec.username);
    if (resolved) return resolved;
  }
  return null;
}

function sanitizeSelfUser(u: DbUserRecord): UserProfile {
  const clone = JSON.parse(JSON.stringify(u)) as DbUserRecord;
  delete clone.pass;
  delete clone.passHash;
  return clone as unknown as UserProfile;
}

function sanitizePublicUsers(
  users: Record<string, DbUserRecord>
): Record<string, UserProfile> {
  const out: Record<string, UserProfile> = {};
  for (const [key, u] of Object.entries(users)) {
    out[key] = {
      username: u.username,
      email: '',
      charId: u.charId || 'goku',
      xp: Number(u.xp || 0),
      workoutsDone: Number(u.workoutsDone || 0),
      prs: (u.prs || {}) as Record<string, number>,
      history: [],
      friends: Array.isArray(u.friends) ? u.friends : [],
      groups: Array.isArray(u.groups) ? u.groups : [],
      customExercises: Array.isArray(u.customExercises)
        ? (u.customExercises as UserProfile['customExercises'])
        : [],
      routines: Array.isArray(u.routines)
        ? u.routines.filter((r) => Boolean(r?.published))
        : [],
      pvpWins: Number(u.pvpWins || 0),
      pvpLosses: Number(u.pvpLosses || 0),
      equippedCosmetics: u.equippedCosmetics,
    };
  }
  return out;
}

function getLocalServerDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeDateKey(val: unknown): string | null {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())
    ? val.trim()
    : null;
}

function getLevelFromXp(xp: number): number {
  let level = 1;
  let remaining = Math.max(0, xp || 0);
  let needed = 120;
  while (remaining >= needed && level < 150) {
    remaining -= needed;
    level++;
    needed = Math.floor(120 * Math.pow(1.12, level - 1));
  }
  return level;
}

interface FighterSeed {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  workoutsDone: number;
  prsCount: number;
  cosmetics?: PvpCosmeticLoadout;
  localDateKey?: string;
}

interface PvpFighterState {
  username: string;
  charId: string;
  stageName: string;
  level: number;
  hp: number;
  maxHp: number;
  baseAtk: number;
  critChance: number;
  aura: number;
  guarding: boolean;
  auraColor?: string;
  energyName?: string;
  energyColor?: string;
  ultBoostPct?: number;
  streakLabel?: string | null;
  streakCount?: number;
  cosmetics?: PvpCosmeticLoadout;
}

interface PvpClashState {
  initiator: string;
  endsAt: number;
  taps: Record<string, number>;
  initiatorSkill?: string;
  defenderSkill?: string;
  clashKind?: 'ultimate' | 'beam_clash';
}

interface PvpPlayerConnectionStatus {
  connected: boolean;
  reconnectingUntil?: number | null;
}

interface PvpCombatEvent {
  id: string;
  actor: string;
  target?: string;
  action:
    | 'strike'
    | 'special'
    | 'guard'
    | 'ultimate'
    | 'charge_ki'
    | 'dash'
    | 'meteor_hit'
    | 'void_fall'
    | 'clash_win'
    | 'clash_reflect'
    | 'timeout'
    | 'forfeit'
    | 'disconnect';
  damage?: number;
  heal?: number;
  auraGain?: number;
  crit?: boolean;
  blocked?: boolean;
  skillName?: string;
  auraColor?: string;
  label: string;
}

interface PvpMatchState {
  id: string;
  matchKind?: PvpMatchKind;
  realtime?: boolean;
  startedAt?: number;
  floorSeed?: number;
  defeatReason?: 'ko' | 'void_fall' | 'forfeit' | 'timeout' | 'disconnect';
  status: 'active' | 'finished';
  turn: string;
  turnEndsAt?: number;
  turnDurationMs?: number;
  round: number;
  winner: string | null;
  players: Record<string, PvpFighterState>;
  playerOrder: [string, string];
  playerStatus?: Record<string, PvpPlayerConnectionStatus>;
  clash: PvpClashState | null;
  lastEvent?: PvpCombatEvent | null;
  lastEmote?: PvpEmoteEvent | null;
  damageDealt?: Record<string, number>;
  xpRewards?: Record<string, number>;
  coinRewards?: Record<string, number>;
  xpCapNotices?: Record<string, string>;
  rematchRequestedBy?: string[];
  log: string[];
  rewardsGranted?: boolean;
}

interface OnlineEntry {
  ws: WebSocket;
  seed: FighterSeed;
}

interface PendingInvite {
  id: string;
  fromUsername: string;
  fromCharId: string;
  fromLevel: number;
  toUsername: string;
  createdAt: number;
}

interface PvpRoom {
  code: string;
  hostUsername: string;
  createdAt: number;
  hostDisconnectedAt?: number | null;
}

function buildFighterState(seed: FighterSeed): PvpFighterState {
  const db = readPersistedState();
  const dbUser = db.users?.[seed.username];
  const level = dbUser ? getLevelFromXp(Number(dbUser.xp || 0)) : seed.level;
  const workoutsDone = dbUser ? Number(dbUser.workoutsDone || 0) : seed.workoutsDone;
  const prsCount = dbUser && dbUser.prs ? Object.keys(dbUser.prs).length : seed.prsCount;
  const charId = (dbUser?.charId as string) || seed.charId || 'goku';
  const historyDates = Array.isArray(dbUser?.history)
    ? dbUser.history.map((h) => String((h as { date?: unknown })?.date || ''))
    : [];

  const moveset = getCharacterPhaseMoveset(charId, level, seed.stageName);
  const bonus = computeTrainingPvpBonus(workoutsDone, historyDates);

  const maxHp = Math.round(185 + level * 21 + workoutsDone * 5 + prsCount * 8);
  const baseAtk = Math.round(22 + level * 4 + Math.min(26, workoutsDone * 1.4));
  const critChance = Math.min(0.45, 0.16 + prsCount * 0.015);
  const cosmetics =
    seed.cosmetics ||
    (dbUser
      ? buildUserPvpCosmeticLoadout(dbUser as unknown as UserProfile)
      : undefined);

  return {
    username: seed.username,
    charId,
    stageName: moveset.stageName || seed.stageName || 'Guerrero Base',
    level,
    hp: maxHp,
    maxHp,
    baseAtk,
    critChance,
    aura: Math.min(50, 35 + bonus.bonusAura),
    guarding: false,
    auraColor: moveset.accentColor,
    energyName: moveset.energy.name,
    energyColor: moveset.energy.color,
    ultBoostPct: bonus.ultBoostPct,
    streakLabel: bonus.badgeLabel,
    streakCount: bonus.streakCount,
    cosmetics,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const onlineUsers = new Map<string, OnlineEntry>();
  const sendToUser = (username: string, payload: unknown) => {
    const entry = onlineUsers.get(username);
    if (entry && entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(JSON.stringify(payload));
    }
  };
  app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'accelerometer=*, gyroscope=*');
    const origin = req.get('origin');
    const host = req.get('x-forwarded-host') || req.get('host');
    if (origin && isAllowedCorsOrigin(origin, host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET,POST,PUT,DELETE,OPTIONS'
      );
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, X-Requested-With, Authorization'
      );
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '5mb' }));
  app.use(express.text({ type: 'text/plain', limit: '5mb' }));

  // Clean up any legacy sessionUser in .animefit_db.json immediately on boot
  readPersistedState();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/char-img/:charId', async (req, res) => {
    const rawId = String(req.params.charId || '').toLowerCase().trim();
    if (!Object.prototype.hasOwnProperty.call(CHARACTER_IMAGES, rawId)) {
      res.status(404).end();
      return;
    }
    const targetUrl = CHARACTER_IMAGES[rawId];
    if (!targetUrl || !targetUrl.startsWith('https://s4.anilist.co/')) {
      res.status(404).end();
      return;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const upstream = await fetch(targetUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (!upstream.ok) {
        res.status(502).end();
        return;
      }
      const ct = upstream.headers.get('content-type') || 'image/png';
      if (!ct.startsWith('image/')) {
        res.status(502).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      res.send(buf);
    } catch {
      res.status(504).end();
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    const me = uname ? db.users[uname] : null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      user: me ? sanitizeSelfUser(me) : null,
      activeWorkout: uname ? db.activeWorkouts[uname] || null : null,
      groups: db.groups || [],
      publicUsers: sanitizePublicUsers(db.users),
      wsToken: uname ? signWsToken(uname) : null,
    });
  });

  app.get('/api/auth/ws-token', (req, res) => {
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    res.setHeader('Cache-Control', 'no-store');
    if (!uname || !db.users[uname]) {
      res.status(401).json({ error: 'Sesión expirada o no iniciada.' });
      return;
    }
    res.json({
      ok: true,
      username: uname,
      wsToken: signWsToken(uname),
    });
  });

  const handleAutoHydrateProfile = (req: express.Request, res: express.Response) => {
    if (!verifyMutationOrigin(req, res)) return;
    res.setHeader('Cache-Control', 'no-store');

    const body = (req.body || {}) as {
      profile?: Partial<DbUserRecord>;
      activeWorkout?: unknown;
    };
    const incoming = body.profile;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      res.status(400).json({ error: 'Perfil requerido para sincronizar.' });
      return;
    }

    const rawUsername = String(incoming.username || '').trim();
    if (
      rawUsername.length < 3 ||
      rawUsername.length > 48 ||
      rawUsername === '__proto__' ||
      rawUsername === 'constructor' ||
      rawUsername === 'prototype'
    ) {
      res.status(400).json({ error: 'Nombre de usuario inválido.' });
      return;
    }

    const db = readPersistedState();
    const existingKey = resolveUsernameKey(db.users, rawUsername);
    const incomingEmail = String(incoming.email || '').trim().toLowerCase();

    if (existingKey && db.users[existingKey]) {
      const existing = db.users[existingKey];
      const existingEmail = String(existing.email || '').trim().toLowerCase();
      const hasRealExistingEmail =
        Boolean(existingEmail) && !existingEmail.endsWith('@animefit.local');
      const hasRealIncomingEmail =
        Boolean(incomingEmail) && !incomingEmail.endsWith('@animefit.local');
      const emailMatches =
        !hasRealExistingEmail ||
        !hasRealIncomingEmail ||
        existingEmail === incomingEmail;

      if (!emailMatches) {
        res.status(403).json({
          error: 'No se pudo validar automáticamente este perfil en el servidor.',
        });
        return;
      }

      const merged = mergeIncomingProfileIntoRecord(existing, incoming, db);
      db.users[existingKey] = merged;
      if (
        'activeWorkout' in body &&
        body.activeWorkout &&
        typeof body.activeWorkout === 'object' &&
        !db.activeWorkouts[existingKey]
      ) {
        db.activeWorkouts[existingKey] = body.activeWorkout;
      }
      writePersistedState(db);

      const token = crypto.randomBytes(32).toString('hex');
      const sessions = readSessions();
      sessions[hashSessionToken(token)] = {
        username: existingKey,
        createdAt: Date.now(),
      };
      writeSessions(sessions);
      setSessionCookie(req, res, token);

      res.json({
        ok: true,
        hydrated: true,
        user: sanitizeSelfUser(merged),
        activeWorkout: db.activeWorkouts[existingKey] || null,
        groups: db.groups || [],
        publicUsers: sanitizePublicUsers(db.users),
        sessionToken: token,
        wsToken: signWsToken(existingKey),
      });
      return;
    }

    // Server memory/ephemeral disk was reset (e.g. Render cold start):
    // silently recreate the full user record from the client's cached profile without password.
    const safeEmail =
      incomingEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(incomingEmail)
        ? incomingEmail
        : `${rawUsername.toLowerCase()}@animefit.local`;

    const baseRecord: DbUserRecord = {
      username: rawUsername,
      email: safeEmail,
      passHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      charId:
        typeof incoming.charId === 'string' && incoming.charId.trim()
          ? incoming.charId.trim()
          : 'goku',
      xp: Math.max(0, Number(incoming.xp || 0) || 0),
      workoutsDone: Math.max(0, Number(incoming.workoutsDone || 0) || 0),
      prs:
        incoming.prs && typeof incoming.prs === 'object' && !Array.isArray(incoming.prs)
          ? (incoming.prs as Record<string, number>)
          : {},
      oneRmRecords: sanitizeOneRmRecordsPayload(incoming.oneRmRecords, {}),
      history: Array.isArray(incoming.history) ? incoming.history.slice(-80) : [],
      friends: Array.isArray(incoming.friends)
        ? incoming.friends
            .map((f) => resolveUsernameKey(db.users, String(f || '')))
            .filter((f): f is string => Boolean(f && f !== rawUsername))
        : [],
      friendNotifications: [],
      groups: Array.isArray(incoming.groups) ? incoming.groups : [],
      customExercises: Array.isArray(incoming.customExercises)
        ? incoming.customExercises
        : [],
      routines: Array.isArray(incoming.routines) ? incoming.routines : [],
      routineFolders: Array.isArray(incoming.routineFolders)
        ? incoming.routineFolders
        : [],
      storyRoutineId:
        typeof incoming.storyRoutineId === 'string'
          ? incoming.storyRoutineId
          : undefined,
      pvpWins: Math.max(0, Number(incoming.pvpWins || 0) || 0),
      pvpLosses: Math.max(0, Number(incoming.pvpLosses || 0) || 0),
      survivalBestWave: Math.max(
        0,
        Math.floor(Number(incoming.survivalBestWave || 0) || 0)
      ),
      dailyStreakCount: Math.max(0, Number(incoming.dailyStreakCount || 0) || 0),
      dailyStreakBest: Math.max(0, Number(incoming.dailyStreakBest || 0) || 0),
      dailyStreakLastDate:
        typeof incoming.dailyStreakLastDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(incoming.dailyStreakLastDate)
          ? incoming.dailyStreakLastDate
          : null,
      story: incoming.story !== undefined ? incoming.story : undefined,
      profileSetup:
        incoming.profileSetup !== undefined ? incoming.profileSetup : undefined,
      wellness: sanitizeWellnessPayload(incoming.wellness, undefined),
      coins:
        typeof incoming.coins === 'number' && Number.isFinite(incoming.coins)
          ? Math.max(0, Math.floor(incoming.coins))
          : 0,
      unlockedChars: Array.isArray(incoming.unlockedChars)
        ? incoming.unlockedChars.map(String).filter(Boolean)
        : undefined,
      charXpOffsets:
        incoming.charXpOffsets && typeof incoming.charXpOffsets === 'object'
          ? (incoming.charXpOffsets as Record<string, number>)
          : undefined,
      inventory: Array.isArray(incoming.inventory)
        ? (incoming.inventory as UserInventoryEntry[])
        : undefined,
      equippedCosmetics:
        incoming.equippedCosmetics && typeof incoming.equippedCosmetics === 'object'
          ? (incoming.equippedCosmetics as EquippedCosmetics)
          : undefined,
      shopDailyPurchases:
        incoming.shopDailyPurchases && typeof incoming.shopDailyPurchases === 'object'
          ? (incoming.shopDailyPurchases as DailyShopPurchaseTracker)
          : undefined,
      pvpDailyXp:
        incoming.pvpDailyXp && typeof incoming.pvpDailyXp === 'object'
          ? (incoming.pvpDailyXp as DailyPvpXpTracker)
          : undefined,
      survivalDailyCoins:
        incoming.survivalDailyCoins && typeof incoming.survivalDailyCoins === 'object'
          ? (incoming.survivalDailyCoins as DailySurvivalCoinTracker)
          : undefined,
    };

    db.users[rawUsername] = baseRecord;
    if (
      'activeWorkout' in body &&
      body.activeWorkout &&
      typeof body.activeWorkout === 'object'
    ) {
      db.activeWorkouts[rawUsername] = body.activeWorkout;
    }
    writePersistedState(db);

    const token = crypto.randomBytes(32).toString('hex');
    const sessions = readSessions();
    sessions[hashSessionToken(token)] = {
      username: rawUsername,
      createdAt: Date.now(),
    };
    writeSessions(sessions);
    setSessionCookie(req, res, token);

    res.json({
      ok: true,
      hydrated: true,
      user: sanitizeSelfUser(baseRecord),
      activeWorkout: db.activeWorkouts[rawUsername] || null,
      groups: db.groups || [],
      publicUsers: sanitizePublicUsers(db.users),
      sessionToken: token,
      wsToken: signWsToken(rawUsername),
    });
  };

  app.post('/api/auth/auto-sync', handleAutoHydrateProfile);
  app.post('/api/auth/resume-pvp', handleAutoHydrateProfile);

  app.post('/api/auth/login', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const body = (req.body || {}) as { identifier?: unknown; password?: unknown };
    const identifier = String(body.identifier || '').trim();
    const lowerId = identifier.toLowerCase();
    const password = String(body.password || '').trim();

    if (!identifier || !password) {
      res.status(400).json({ error: 'Ingresa tu usuario/correo y contraseña.' });
      return;
    }

    const db = readPersistedState();
    const found =
      db.users[identifier] ||
      Object.values(db.users).find(
        (u) =>
          u.username.toLowerCase() === lowerId ||
          (u.email || '').toLowerCase() === lowerId
      );

    if (!found) {
      res.status(401).json({ error: 'Usuario/correo o contraseña incorrectos.' });
      return;
    }

    const check = verifyPassword(password, found.passHash, found.pass);
    if (!check.valid) {
      res.status(401).json({ error: 'Usuario/correo o contraseña incorrectos.' });
      return;
    }

    if (check.needsUpgrade) {
      found.passHash = hashPassword(password);
      delete found.pass;
      writePersistedState(db);
    }

    const token = crypto.randomBytes(32).toString('hex');
    const sessions = readSessions();
    sessions[hashSessionToken(token)] = {
      username: found.username,
      createdAt: Date.now(),
    };
    writeSessions(sessions);
    setSessionCookie(req, res, token);

    res.json({
      user: sanitizeSelfUser(found),
      activeWorkout: db.activeWorkouts[found.username] || null,
      groups: db.groups || [],
      publicUsers: sanitizePublicUsers(db.users),
      sessionToken: token,
      wsToken: signWsToken(found.username),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const body = (req.body || {}) as {
      username?: unknown;
      email?: unknown;
      password?: unknown;
    };
    const username = String(body.username || '').trim();
    const rawEmail = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '').trim();

    if (username.length < 3 || password.length < 3) {
      res
        .status(400)
        .json({ error: 'Usuario y contraseña deben tener al menos 3 caracteres.' });
      return;
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }

    const email = rawEmail || `${username.toLowerCase()}@animefit.local`;
    const db = readPersistedState();

    const usernameTaken = Object.keys(db.users).some(
      (existing) => existing.toLowerCase() === username.toLowerCase()
    );
    if (usernameTaken) {
      res
        .status(409)
        .json({ error: 'Ese nombre de usuario ya está en uso. Elige otro.' });
      return;
    }

    if (rawEmail) {
      const emailTaken = Object.values(db.users).some(
        (u) => (u.email || '').toLowerCase() === rawEmail
      );
      if (emailTaken) {
        res.status(409).json({
          error: 'Ese correo electrónico ya está registrado. Inicia sesión.',
        });
        return;
      }
    }

    const nonGokuPool = CHARACTERS.filter((c) => c.id !== 'goku');
    const assignedChar =
      email === EXCLUSIVE_GOKU_EMAIL
        ? CHARACTERS.find((c) => c.id === 'goku') || CHARACTERS[0]
        : nonGokuPool[Math.floor(Math.random() * nonGokuPool.length)] ||
          CHARACTERS[0];

    const newUser: DbUserRecord = {
      username,
      email,
      passHash: hashPassword(password),
      charId: assignedChar.id,
      xp: 0,
      workoutsDone: 0,
      prs: {},
      oneRmRecords: {},
      history: [],
      friends: [],
      groups: [],
      customExercises: [],
      routines: [
        {
          id: `r_starter_${Date.now()}`,
          name: 'Full Body Inicial (Guerrero Nv.1)',
          published: false,
          author: username,
          likes: 0,
          exercises: [
            { exId: 'm_chest_press', sets: 3, targetReps: '10-12' },
            { exId: 'm_lat_pulldown_wide', sets: 3, targetReps: '10-12' },
            { exId: 'm_leg_press_45', sets: 3, targetReps: '10-12' },
            { exId: 'm_shoulder_press', sets: 3, targetReps: '10' },
            { exId: 'm_ab_crunch', sets: 3, targetReps: '15' },
          ],
        },
      ],
    };

    db.users[username] = newUser;
    writePersistedState(db);

    const token = crypto.randomBytes(32).toString('hex');
    const sessions = readSessions();
    sessions[hashSessionToken(token)] = {
      username,
      createdAt: Date.now(),
    };
    writeSessions(sessions);
    setSessionCookie(req, res, token);

    res.json({
      user: sanitizeSelfUser(newUser),
      activeWorkout: null,
      groups: db.groups || [],
      publicUsers: sanitizePublicUsers(db.users),
      sessionToken: token,
      wsToken: signWsToken(newUser.username),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const cookies = parseCookies(req.headers.cookie);
    const token =
      extractBearerToken(req.headers.authorization) || cookies[SESSION_COOKIE];
    if (token) {
      const sessions = readSessions();
      const h = hashSessionToken(token);
      if (sessions[h]) {
        delete sessions[h];
        writeSessions(sessions);
      }
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname || !db.users[uname]) {
      res.status(401).json({ error: 'Sesión expirada o no iniciada.' });
      return;
    }

    const body = (req.body || {}) as {
      newPassword?: unknown;
    };
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

    if (newPassword.length < 3 || newPassword.length > 128) {
      res.status(400).json({
        error: 'La nueva contraseña debe tener entre 3 y 128 caracteres.',
      });
      return;
    }

    const userRecord = db.users[uname];
    userRecord.passHash = hashPassword(newPassword);
    delete userRecord.pass;
    writePersistedState(db);

    // Rotate session tokens for this user and issue a fresh cookie
    const sessions = readSessions();
    const targetLower = uname.toLowerCase();
    for (const [h, rec] of Object.entries(sessions)) {
      if (rec.username.toLowerCase() === targetLower) {
        delete sessions[h];
      }
    }
    const freshToken = crypto.randomBytes(32).toString('hex');
    sessions[hashSessionToken(freshToken)] = {
      username: uname,
      createdAt: Date.now(),
    };
    writeSessions(sessions);
    setSessionCookie(req, res, freshToken);

    res.json({ ok: true, sessionToken: freshToken, wsToken: signWsToken(uname) });
  });

  app.delete('/api/auth/account', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const targetLower = uname.toLowerCase();
    const nextUsers: Record<string, DbUserRecord> = {};
    for (const [key, u] of Object.entries(db.users)) {
      if (key.toLowerCase() === targetLower || u.username.toLowerCase() === targetLower) {
        continue;
      }
      u.friends = (u.friends || []).filter((f) => f.toLowerCase() !== targetLower);
      nextUsers[key] = u;
    }
    db.users = nextUsers;
    delete db.activeWorkouts[uname];
    db.groups = (db.groups || []).map((g) => ({
      ...g,
      members: (g.members || []).filter((m) => m.toLowerCase() !== targetLower),
    }));
    writePersistedState(db);

    const sessions = readSessions();
    for (const [h, rec] of Object.entries(sessions)) {
      if (rec.username.toLowerCase() === targetLower) {
        delete sessions[h];
      }
    }
    writeSessions(sessions);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  function sanitizeWellnessPayload(
    incomingRaw: unknown,
    existingRaw: unknown
  ): Record<string, unknown> | undefined {
    if (!incomingRaw || typeof incomingRaw !== 'object') {
      return existingRaw && typeof existingRaw === 'object'
        ? (existingRaw as Record<string, unknown>)
        : undefined;
    }

    const incoming = incomingRaw as Record<string, unknown>;
    const existing =
      existingRaw && typeof existingRaw === 'object'
        ? (existingRaw as Record<string, unknown>)
        : {};

    const stepGoal = Math.max(
      3000,
      Math.min(50000, Math.round(Number(incoming.stepGoal) || Number(existing.stepGoal) || 8000))
    );
    const sleepGoal = Math.max(
      4,
      Math.min(14, Math.round((Number(incoming.sleepGoal) || Number(existing.sleepGoal) || 8) * 10) / 10)
    );

    const existingLogs =
      existing.logs && typeof existing.logs === 'object'
        ? (existing.logs as Record<string, Record<string, unknown>>)
        : {};
    const incomingLogs =
      incoming.logs && typeof incoming.logs === 'object'
        ? (incoming.logs as Record<string, Record<string, unknown>>)
        : {};

    const mergedLogs: Record<string, Record<string, unknown>> = { ...existingLogs };
    const dateKeys = Object.keys(incomingLogs)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort()
      .slice(-30);

    const validQualities = new Set(['mala', 'regular', 'buena', 'excelente']);

    for (const dateKey of dateKeys) {
      const entry = incomingLogs[dateKey];
      if (!entry || typeof entry !== 'object') continue;
      const prevEntry = existingLogs[dateKey];
      const prevSteps = Math.max(0, Math.round(Number(prevEntry?.steps) || 0));
      const requestedSteps = Math.max(
        0,
        Math.min(60000, Math.round(Number(entry.steps) || 0))
      );

      // Anti-cheat: steps only accumulate monotonically and cannot spike > 1500 in one sync
      const safeSteps = Math.max(
        prevSteps,
        Math.min(requestedSteps, prevSteps + 1500)
      );
      const safeLogStepGoal = Math.max(
        3000,
        Math.min(50000, Math.round(Number(entry.stepGoal) || stepGoal))
      );
      const safeSleepHours = Math.max(
        0,
        Math.min(24, Math.round((Number(entry.sleepHours) || 0) * 10) / 10)
      );
      const safeLogSleepGoal = Math.max(
        4,
        Math.min(14, Math.round((Number(entry.sleepGoal) || sleepGoal) * 10) / 10)
      );

      mergedLogs[dateKey] = {
        date: dateKey,
        steps: safeSteps,
        stepGoal: safeLogStepGoal,
        sleepHours: safeSleepHours,
        sleepGoal: safeLogSleepGoal,
        ...(typeof entry.sleepQuality === 'string' && validQualities.has(entry.sleepQuality)
          ? { sleepQuality: entry.sleepQuality }
          : prevEntry?.sleepQuality
          ? { sleepQuality: prevEntry.sleepQuality }
          : {}),
        ...(typeof entry.bedTime === 'string' && /^\d{2}:\d{2}$/.test(entry.bedTime)
          ? { bedTime: entry.bedTime }
          : {}),
        ...(typeof entry.wakeTime === 'string' && /^\d{2}:\d{2}$/.test(entry.wakeTime)
          ? { wakeTime: entry.wakeTime }
          : {}),
        stepsXpAwarded:
          Boolean(prevEntry?.stepsXpAwarded) ||
          (Boolean(entry.stepsXpAwarded) && safeSteps >= safeLogStepGoal),
        sleepXpAwarded:
          Boolean(prevEntry?.sleepXpAwarded) ||
          (Boolean(entry.sleepXpAwarded) &&
            safeSleepHours >= Math.min(safeLogSleepGoal, 7)),
      };
    }

    const recentKeys = Object.keys(mergedLogs).sort().slice(-30);
    const prunedLogs: Record<string, Record<string, unknown>> = {};
    for (const k of recentKeys) {
      prunedLogs[k] = mergedLogs[k];
    }

    return {
      stepGoal,
      sleepGoal,
      logs: prunedLogs,
    };
  }

  function sanitizeOneRmRecordsPayload(
    incomingRaw: unknown,
    existingRaw: unknown
  ): Record<string, number> {
    const out: Record<string, number> = {};
    const addEntries = (src: unknown) => {
      if (!src || typeof src !== 'object' || Array.isArray(src)) return;
      for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
        if (
          !k ||
          k.length > 80 ||
          k === '__proto__' ||
          k === 'constructor' ||
          k === 'prototype'
        ) {
          continue;
        }
        const num = Number(v);
        if (!Number.isFinite(num) || num <= 0 || num > 2000) continue;
        const rounded = Math.round(num * 10) / 10;
        if (rounded > (out[k] || 0)) {
          out[k] = rounded;
        }
      }
    };
    addEntries(existingRaw);
    addEntries(incomingRaw);
    const keys = Object.keys(out).slice(0, 500);
    const bounded: Record<string, number> = {};
    for (const k of keys) {
      bounded[k] = out[k];
    }
    return bounded;
  }

  function mergeIncomingProfileIntoRecord(
    existing: DbUserRecord,
    incoming: Partial<DbUserRecord>,
    db: DbShape
  ): DbUserRecord {
    const sanitizedWellness = sanitizeWellnessPayload(
      incoming.wellness,
      existing.wellness
    );
    const nextFriends = Array.isArray(incoming.friends)
      ? incoming.friends
          .map((f) => resolveUsernameKey(db.users, String(f || '')))
          .filter((f): f is string => Boolean(f && f !== existing.username))
      : existing.friends;

    const merged: DbUserRecord = {
      ...existing,
      email:
        typeof incoming.email === 'string' && incoming.email.trim()
          ? incoming.email
          : existing.email,
      charId:
        typeof incoming.charId === 'string' && incoming.charId.trim()
          ? incoming.charId
          : existing.charId,
      xp: Math.max(Number(existing.xp || 0), Number(incoming.xp || 0)),
      workoutsDone: Math.max(
        Number(existing.workoutsDone || 0),
        Number(incoming.workoutsDone || 0)
      ),
      pvpWins: Math.max(
        Number(existing.pvpWins || 0),
        Number(incoming.pvpWins || 0)
      ),
      pvpLosses: Math.max(
        Number(existing.pvpLosses || 0),
        Number(incoming.pvpLosses || 0)
      ),
      survivalBestWave: Math.max(
        Math.floor(Number(existing.survivalBestWave || 0)),
        Math.floor(Number(incoming.survivalBestWave || 0))
      ),
      dailyStreakCount: Math.max(
        Number(existing.dailyStreakCount || 0),
        Number(incoming.dailyStreakCount || 0)
      ),
      dailyStreakBest: Math.max(
        Number(existing.dailyStreakBest || 0),
        Number(incoming.dailyStreakBest || 0)
      ),
      dailyStreakLastDate:
        typeof incoming.dailyStreakLastDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(incoming.dailyStreakLastDate) &&
        (!existing.dailyStreakLastDate ||
          incoming.dailyStreakLastDate >= String(existing.dailyStreakLastDate))
          ? incoming.dailyStreakLastDate
          : (existing.dailyStreakLastDate ?? null),
      prs:
        incoming.prs && typeof incoming.prs === 'object'
          ? { ...(existing.prs || {}), ...incoming.prs }
          : existing.prs,
      oneRmRecords: sanitizeOneRmRecordsPayload(
        incoming.oneRmRecords,
        existing.oneRmRecords
      ),
      history:
        Array.isArray(incoming.history) &&
        incoming.history.length >= (Array.isArray(existing.history) ? existing.history.length : 0)
          ? incoming.history
          : existing.history,
      friends: nextFriends,
      friendNotifications: Array.isArray(existing.friendNotifications)
        ? existing.friendNotifications
        : [],
      groups: Array.isArray(incoming.groups) ? incoming.groups : existing.groups,
      customExercises: Array.isArray(incoming.customExercises)
        ? incoming.customExercises
        : existing.customExercises,
      routines:
        Array.isArray(incoming.routines) && incoming.routines.length > 0
          ? incoming.routines
          : existing.routines,
      routineFolders: Array.isArray(incoming.routineFolders)
        ? incoming.routineFolders
        : existing.routineFolders,
      storyRoutineId:
        typeof incoming.storyRoutineId === 'string'
          ? incoming.storyRoutineId
          : existing.storyRoutineId,
      story: incoming.story !== undefined ? incoming.story : existing.story,
      profileSetup:
        incoming.profileSetup !== undefined
          ? incoming.profileSetup
          : existing.profileSetup,
      wellness: sanitizedWellness,
      coins:
        typeof incoming.coins === 'number' && Number.isFinite(incoming.coins)
          ? Math.max(0, Math.floor(incoming.coins))
          : Math.max(0, Math.floor(Number(existing.coins || 0))),
      unlockedChars: Array.isArray(incoming.unlockedChars)
        ? Array.from(
            new Set([
              ...(Array.isArray(existing.unlockedChars) ? existing.unlockedChars : []),
              ...incoming.unlockedChars.map(String).filter(Boolean),
            ])
          )
        : existing.unlockedChars,
      charXpOffsets:
        incoming.charXpOffsets && typeof incoming.charXpOffsets === 'object'
          ? { ...(existing.charXpOffsets || {}), ...(incoming.charXpOffsets as Record<string, number>) }
          : existing.charXpOffsets,
      inventory: Array.isArray(incoming.inventory)
        ? (incoming.inventory as UserInventoryEntry[])
        : existing.inventory,
      equippedCosmetics:
        incoming.equippedCosmetics && typeof incoming.equippedCosmetics === 'object'
          ? (incoming.equippedCosmetics as EquippedCosmetics)
          : existing.equippedCosmetics,
      shopDailyPurchases:
        incoming.shopDailyPurchases && typeof incoming.shopDailyPurchases === 'object'
          ? (incoming.shopDailyPurchases as DailyShopPurchaseTracker)
          : existing.shopDailyPurchases,
      pvpDailyXp:
        incoming.pvpDailyXp &&
        typeof incoming.pvpDailyXp === 'object' &&
        (!existing.pvpDailyXp ||
          String(incoming.pvpDailyXp.dateKey || '') > String(existing.pvpDailyXp.dateKey || '') ||
          (incoming.pvpDailyXp.dateKey === existing.pvpDailyXp.dateKey &&
            Number(incoming.pvpDailyXp.xpEarned || 0) >= Number(existing.pvpDailyXp.xpEarned || 0)))
          ? (incoming.pvpDailyXp as DailyPvpXpTracker)
          : existing.pvpDailyXp,
      survivalDailyCoins:
        incoming.survivalDailyCoins && typeof incoming.survivalDailyCoins === 'object'
          ? (incoming.survivalDailyCoins as DailySurvivalCoinTracker)
          : existing.survivalDailyCoins,
      secondaryCoins:
        typeof incoming.secondaryCoins === 'number' &&
        Number.isFinite(incoming.secondaryCoins)
          ? Math.max(0, Math.floor(incoming.secondaryCoins))
          : Math.max(0, Math.floor(Number(existing.secondaryCoins || 0))),
      ownedAccessories: Array.isArray(incoming.ownedAccessories)
        ? Array.from(
            new Set([
              ...(Array.isArray(existing.ownedAccessories)
                ? existing.ownedAccessories
                : []),
              ...incoming.ownedAccessories.map(String).filter(Boolean),
            ])
          )
        : existing.ownedAccessories,
      equippedAccessories:
        incoming.equippedAccessories && typeof incoming.equippedAccessories === 'object'
          ? (incoming.equippedAccessories as EquippedAccessories)
          : existing.equippedAccessories,
      accessoryShopDailyPurchases:
        incoming.accessoryShopDailyPurchases &&
        typeof incoming.accessoryShopDailyPurchases === 'object'
          ? (incoming.accessoryShopDailyPurchases as DailyAccessoryPurchaseTracker)
          : existing.accessoryShopDailyPurchases,
      roomBestFloor: Math.max(
        Math.floor(Number(existing.roomBestFloor || 0)),
        Math.floor(Number(incoming.roomBestFloor || 0))
      ),
      roomBossMilestonesDefeated: Array.from(
        new Set([
          ...(Array.isArray(existing.roomBossMilestonesDefeated)
            ? existing.roomBossMilestonesDefeated
            : []),
          ...(Array.isArray(incoming.roomBossMilestonesDefeated)
            ? incoming.roomBossMilestonesDefeated
            : []),
        ])
      )
        .map((n) => Math.floor(Number(n)))
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b),
      roomSagaProgress: (() => {
        const mergedMap: Record<
          string,
          {
            unlocked: boolean;
            bestWave: number;
            completed: boolean;
            checkpoints: number[];
            bossMilestones: number[];
          }
        > = {};
        const a = existing.roomSagaProgress || {};
        const b =
          incoming.roomSagaProgress && typeof incoming.roomSagaProgress === 'object'
            ? incoming.roomSagaProgress
            : {};
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        for (const k of keys) {
          const ea = a[k] || {};
          const eb = b[k] || {};
          const bestWave = Math.max(
            0,
            Math.floor(Number(ea.bestWave || 0)),
            Math.floor(Number(eb.bestWave || 0))
          );
          mergedMap[k] = {
            unlocked: Boolean(ea.unlocked || eb.unlocked || bestWave > 0),
            bestWave,
            completed: Boolean(ea.completed || eb.completed || bestWave >= 100),
            checkpoints: Array.from(
              new Set([
                ...(Array.isArray(ea.checkpoints) ? ea.checkpoints : []),
                ...(Array.isArray(eb.checkpoints) ? eb.checkpoints : []),
              ])
            )
              .map((n) => Math.floor(Number(n)))
              .filter((n) => Number.isFinite(n) && n > 0)
              .sort((x, y) => x - y),
            bossMilestones: Array.from(
              new Set([
                ...(Array.isArray(ea.bossMilestones) ? ea.bossMilestones : []),
                ...(Array.isArray(eb.bossMilestones) ? eb.bossMilestones : []),
              ])
            )
              .map((n) => Math.floor(Number(n)))
              .filter((n) => Number.isFinite(n) && n > 0)
              .sort((x, y) => x - y),
          };
        }
        return Object.keys(mergedMap).length > 0 ? mergedMap : existing.roomSagaProgress;
      })(),
      ownedPets: Array.from(
        new Set([
          ...(Array.isArray(existing.ownedPets) ? existing.ownedPets : []),
          ...(Array.isArray(incoming.ownedPets) ? incoming.ownedPets : []),
        ])
      )
        .map(String)
        .filter(Boolean),
      equippedPetId:
        incoming.equippedPetId !== undefined
          ? incoming.equippedPetId
          : (existing.equippedPetId ?? null),
      claimedStorySagaChests: Array.from(
        new Set([
          ...(Array.isArray(existing.claimedStorySagaChests)
            ? existing.claimedStorySagaChests
            : []),
          ...(Array.isArray(incoming.claimedStorySagaChests)
            ? incoming.claimedStorySagaChests
            : []),
        ])
      )
        .map(String)
        .filter(Boolean),
      newContentIndicators:
        incoming.newContentIndicators && typeof incoming.newContentIndicators === 'object'
          ? (incoming.newContentIndicators as Record<string, string[]>)
          : existing.newContentIndicators,
      username: existing.username,
      passHash: existing.passHash,
    };
    delete merged.pass;
    return merged;
  }

  app.put('/api/user/sync', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname || !db.users[uname]) {
      res.status(401).json({ error: 'Sesión expirada o no iniciada' });
      return;
    }

    let rawBody: unknown = req.body;
    if (typeof rawBody === 'string') {
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        res.status(400).json({ error: 'Payload inválido' });
        return;
      }
    }

    const payload = (rawBody || {}) as {
      profile?: Partial<DbUserRecord>;
      activeWorkout?: unknown;
    };

    const existing = db.users[uname];
    const newlyAddedFriendNotifs: Array<{
      targetUsername: string;
      notification: FriendNotification;
    }> = [];

    if (payload.profile && typeof payload.profile === 'object') {
      const incoming = payload.profile;
      const sanitizedWellness = sanitizeWellnessPayload(
        incoming.wellness,
        existing.wellness
      );
      const prevFriendSet = new Set(
        (Array.isArray(existing.friends) ? existing.friends : []).map((f) =>
          String(f).toLowerCase()
        )
      );
      const nextFriends = Array.isArray(incoming.friends)
        ? incoming.friends
            .map((f) => resolveUsernameKey(db.users, String(f || '')))
            .filter((f): f is string => Boolean(f && f !== uname))
        : existing.friends;

      const merged: DbUserRecord = {
        ...existing,
        email: typeof incoming.email === 'string' ? incoming.email : existing.email,
        charId: typeof incoming.charId === 'string' ? incoming.charId : existing.charId,
        xp: Math.max(Number(existing.xp || 0), Number(incoming.xp || 0)),
        workoutsDone: Math.max(
          Number(existing.workoutsDone || 0),
          Number(incoming.workoutsDone || 0)
        ),
        pvpWins: Math.max(
          Number(existing.pvpWins || 0),
          Number(incoming.pvpWins || 0)
        ),
        pvpLosses: Math.max(
          Number(existing.pvpLosses || 0),
          Number(incoming.pvpLosses || 0)
        ),
        survivalBestWave: Math.max(
          Math.floor(Number(existing.survivalBestWave || 0)),
          Math.floor(Number(incoming.survivalBestWave || 0))
        ),
        dailyStreakCount:
          typeof incoming.dailyStreakCount === 'number' &&
          Number.isFinite(incoming.dailyStreakCount)
            ? Math.max(0, Math.round(incoming.dailyStreakCount))
            : Number(existing.dailyStreakCount || 0),
        dailyStreakBest: Math.max(
          Number(existing.dailyStreakBest || 0),
          Number(incoming.dailyStreakBest || 0)
        ),
        dailyStreakLastDate:
          typeof incoming.dailyStreakLastDate === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(incoming.dailyStreakLastDate)
            ? incoming.dailyStreakLastDate
            : (existing.dailyStreakLastDate ?? null),
        prs:
          incoming.prs && typeof incoming.prs === 'object'
            ? incoming.prs
            : existing.prs,
        oneRmRecords: sanitizeOneRmRecordsPayload(
          incoming.oneRmRecords,
          existing.oneRmRecords
        ),
        history: Array.isArray(incoming.history) ? incoming.history : existing.history,
        friends: nextFriends,
        friendNotifications: Array.isArray(existing.friendNotifications)
          ? existing.friendNotifications
          : [],
        groups: Array.isArray(incoming.groups) ? incoming.groups : existing.groups,
        customExercises: Array.isArray(incoming.customExercises)
          ? incoming.customExercises
          : existing.customExercises,
        routines: Array.isArray(incoming.routines)
          ? incoming.routines
          : existing.routines,
        routineFolders: Array.isArray(incoming.routineFolders)
          ? incoming.routineFolders
          : existing.routineFolders,
        storyRoutineId:
          typeof incoming.storyRoutineId === 'string'
            ? incoming.storyRoutineId
            : existing.storyRoutineId,
        story: incoming.story !== undefined ? incoming.story : existing.story,
        profileSetup:
          incoming.profileSetup !== undefined
            ? incoming.profileSetup
            : existing.profileSetup,
        wellness: sanitizedWellness,
        coins:
          typeof incoming.coins === 'number' && Number.isFinite(incoming.coins)
            ? Math.max(0, Math.floor(incoming.coins))
            : Math.max(0, Math.floor(Number(existing.coins || 0))),
        unlockedChars: Array.isArray(incoming.unlockedChars)
          ? incoming.unlockedChars.map(String).filter(Boolean)
          : existing.unlockedChars,
        charXpOffsets:
          incoming.charXpOffsets && typeof incoming.charXpOffsets === 'object'
            ? (incoming.charXpOffsets as Record<string, number>)
            : existing.charXpOffsets,
        inventory: Array.isArray(incoming.inventory)
          ? (incoming.inventory as UserInventoryEntry[])
          : existing.inventory,
        equippedCosmetics:
          incoming.equippedCosmetics && typeof incoming.equippedCosmetics === 'object'
            ? (incoming.equippedCosmetics as EquippedCosmetics)
            : existing.equippedCosmetics,
        shopDailyPurchases:
          incoming.shopDailyPurchases && typeof incoming.shopDailyPurchases === 'object'
            ? (incoming.shopDailyPurchases as DailyShopPurchaseTracker)
            : existing.shopDailyPurchases,
        pvpDailyXp:
          incoming.pvpDailyXp &&
          typeof incoming.pvpDailyXp === 'object' &&
          (!existing.pvpDailyXp ||
            String(incoming.pvpDailyXp.dateKey || '') > String(existing.pvpDailyXp.dateKey || '') ||
            (incoming.pvpDailyXp.dateKey === existing.pvpDailyXp.dateKey &&
              Number(incoming.pvpDailyXp.xpEarned || 0) >= Number(existing.pvpDailyXp.xpEarned || 0)))
            ? (incoming.pvpDailyXp as DailyPvpXpTracker)
            : existing.pvpDailyXp,
        survivalDailyCoins:
          incoming.survivalDailyCoins && typeof incoming.survivalDailyCoins === 'object'
            ? (incoming.survivalDailyCoins as DailySurvivalCoinTracker)
            : existing.survivalDailyCoins,
        secondaryCoins:
          typeof incoming.secondaryCoins === 'number' &&
          Number.isFinite(incoming.secondaryCoins)
            ? Math.max(0, Math.floor(incoming.secondaryCoins))
            : Math.max(0, Math.floor(Number(existing.secondaryCoins || 0))),
        ownedAccessories: Array.isArray(incoming.ownedAccessories)
          ? Array.from(
              new Set(incoming.ownedAccessories.map(String).filter(Boolean))
            )
          : existing.ownedAccessories,
        equippedAccessories:
          incoming.equippedAccessories && typeof incoming.equippedAccessories === 'object'
            ? (incoming.equippedAccessories as EquippedAccessories)
            : existing.equippedAccessories,
        accessoryShopDailyPurchases:
          incoming.accessoryShopDailyPurchases &&
          typeof incoming.accessoryShopDailyPurchases === 'object'
            ? (incoming.accessoryShopDailyPurchases as DailyAccessoryPurchaseTracker)
            : existing.accessoryShopDailyPurchases,
        roomBestFloor: Math.max(
          Math.floor(Number(existing.roomBestFloor || 0)),
          Math.floor(Number(incoming.roomBestFloor || 0))
        ),
        roomBossMilestonesDefeated: Array.from(
          new Set([
            ...(Array.isArray(existing.roomBossMilestonesDefeated)
              ? existing.roomBossMilestonesDefeated
              : []),
            ...(Array.isArray(incoming.roomBossMilestonesDefeated)
              ? incoming.roomBossMilestonesDefeated
              : []),
          ])
        )
          .map((n) => Math.floor(Number(n)))
          .filter((n) => Number.isFinite(n) && n > 0)
          .sort((a, b) => a - b),
        roomSagaProgress: (() => {
          const mergedMap: Record<
            string,
            {
              unlocked: boolean;
              bestWave: number;
              completed: boolean;
              checkpoints: number[];
              bossMilestones: number[];
            }
          > = {};
          const a = existing.roomSagaProgress || {};
          const b =
            incoming.roomSagaProgress && typeof incoming.roomSagaProgress === 'object'
              ? incoming.roomSagaProgress
              : {};
          const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
          for (const k of keys) {
            const ea = a[k] || {};
            const eb = b[k] || {};
            const bestWave = Math.max(
              0,
              Math.floor(Number(ea.bestWave || 0)),
              Math.floor(Number(eb.bestWave || 0))
            );
            mergedMap[k] = {
              unlocked: Boolean(ea.unlocked || eb.unlocked || bestWave > 0),
              bestWave,
              completed: Boolean(ea.completed || eb.completed || bestWave >= 100),
              checkpoints: Array.from(
                new Set([
                  ...(Array.isArray(ea.checkpoints) ? ea.checkpoints : []),
                  ...(Array.isArray(eb.checkpoints) ? eb.checkpoints : []),
                ])
              )
                .map((n) => Math.floor(Number(n)))
                .filter((n) => Number.isFinite(n) && n > 0)
                .sort((x, y) => x - y),
              bossMilestones: Array.from(
                new Set([
                  ...(Array.isArray(ea.bossMilestones) ? ea.bossMilestones : []),
                  ...(Array.isArray(eb.bossMilestones) ? eb.bossMilestones : []),
                ])
              )
                .map((n) => Math.floor(Number(n)))
                .filter((n) => Number.isFinite(n) && n > 0)
                .sort((x, y) => x - y),
            };
          }
          return Object.keys(mergedMap).length > 0 ? mergedMap : existing.roomSagaProgress;
        })(),
        ownedPets: Array.from(
          new Set([
            ...(Array.isArray(existing.ownedPets) ? existing.ownedPets : []),
            ...(Array.isArray(incoming.ownedPets) ? incoming.ownedPets : []),
          ])
        )
          .map(String)
          .filter(Boolean),
        equippedPetId:
          incoming.equippedPetId !== undefined
            ? incoming.equippedPetId
            : (existing.equippedPetId ?? null),
        claimedStorySagaChests: Array.from(
          new Set([
            ...(Array.isArray(existing.claimedStorySagaChests)
              ? existing.claimedStorySagaChests
              : []),
            ...(Array.isArray(incoming.claimedStorySagaChests)
              ? incoming.claimedStorySagaChests
              : []),
          ])
        )
          .map(String)
          .filter(Boolean),
        newContentIndicators:
          incoming.newContentIndicators && typeof incoming.newContentIndicators === 'object'
            ? (incoming.newContentIndicators as Record<string, string[]>)
            : existing.newContentIndicators,
        username: existing.username,
        passHash: existing.passHash,
      };
      delete merged.pass;
      db.users[uname] = merged;

      for (const targetUsername of nextFriends) {
        if (prevFriendSet.has(targetUsername.toLowerCase())) continue;
        const targetRecord = db.users[targetUsername];
        if (!targetRecord) continue;
        const existingNotifs = Array.isArray(targetRecord.friendNotifications)
          ? targetRecord.friendNotifications
          : [];
        const hasRecentFromSender = existingNotifs.some(
          (n) =>
            n.fromUsername.toLowerCase() === uname.toLowerCase() &&
            (!n.read || Date.now() - new Date(n.createdAt).getTime() < 10 * 60 * 1000)
        );
        if (hasRecentFromSender) continue;

        const notif: FriendNotification = {
          id: `fn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fromUsername: uname,
          fromCharId: String(merged.charId || 'goku'),
          fromLevel: getLevelFromXp(Number(merged.xp || 0)),
          createdAt: new Date().toISOString(),
          read: false,
        };
        targetRecord.friendNotifications = [notif, ...existingNotifs].slice(0, 25);
        newlyAddedFriendNotifs.push({ targetUsername, notification: notif });
      }
    }

    if ('activeWorkout' in payload) {
      if (payload.activeWorkout && typeof payload.activeWorkout === 'object') {
        db.activeWorkouts[uname] = payload.activeWorkout;
      } else {
        delete db.activeWorkouts[uname];
      }
    }

    writePersistedState(db);
    for (const item of newlyAddedFriendNotifs) {
      sendToUser(item.targetUsername, {
        type: 'social:friend_added',
        notification: item.notification,
      });
    }
    res.json({
      ok: true,
      groups: db.groups,
      publicUsers: sanitizePublicUsers(db.users),
    });
  });

  app.post('/api/notifications/friend-read', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }
    const body = (req.body || {}) as { ids?: unknown };
    const idSet = Array.isArray(body.ids)
      ? new Set(body.ids.map((v) => String(v)))
      : null;

    const userRecord = db.users[uname];
    const current = Array.isArray(userRecord.friendNotifications)
      ? userRecord.friendNotifications
      : [];
    userRecord.friendNotifications = current.map((n) =>
      !idSet || idSet.has(n.id) ? { ...n, read: true } : n
    );
    writePersistedState(db);
    res.json({
      ok: true,
      friendNotifications: userRecord.friendNotifications,
    });
  });

  app.post('/api/groups', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }
    const body = (req.body || {}) as { name?: unknown; desc?: unknown };
    const name = String(body.name || '').trim();
    const desc = String(body.desc || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Escribe un nombre para el grupo.' });
      return;
    }
    const group: CommunityGroup = {
      id: `grp_${Date.now()}`,
      name,
      desc: desc || 'Comunidad de entrenamiento AnimeFit',
      members: [uname],
    };
    db.groups = [group, ...(db.groups || [])];
    writePersistedState(db);
    res.json({ ok: true, groups: db.groups });
  });

  app.post('/api/groups/:groupId/toggle', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }
    const groupId = String(req.params.groupId || '');
    db.groups = (db.groups || []).map((g) => {
      if (g.id !== groupId) return g;
      const isMember = (g.members || []).includes(uname);
      return {
        ...g,
        members: isMember
          ? g.members.filter((m) => m !== uname)
          : [...g.members, uname],
      };
    });
    writePersistedState(db);
    res.json({ ok: true, groups: db.groups });
  });

  // === WEEKLY COOPERATIVE BOSS (powered by real workouts/consistency) ===
  const getIsoWeekKey = (d = new Date()): string => {
    const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  };
  const WEEKLY_BOSS_ROSTER = [
    { name: 'Freezer Cósmico', title: 'Emperador Galáctico', color: '#C084FC', maxHp: 40000 },
    { name: 'Titán Colosal', title: 'Asedio del Muro', color: '#FB7185', maxHp: 48000 },
    { name: 'Madara Espectral', title: 'Señor de la Guerra', color: '#F97316', maxHp: 52000 },
    { name: 'Sukuna de la Semana', title: 'Rey de Maldiciones', color: '#E62129', maxHp: 56000 },
  ];
  const ensureCoopBoss = (db: DbShape): CoopBossState => {
    const wk = getIsoWeekKey();
    if (!db.coopBoss || db.coopBoss.weekKey !== wk) {
      const seed = Number(wk.replace(/\D/g, '')) || 1;
      const pick = WEEKLY_BOSS_ROSTER[seed % WEEKLY_BOSS_ROSTER.length];
      db.coopBoss = {
        weekKey: wk,
        bossName: pick.name,
        bossTitle: pick.title,
        bossColor: pick.color,
        maxHp: pick.maxHp,
        hp: pick.maxHp,
        defeated: false,
        contributors: {},
      };
      writePersistedState(db);
    }
    return db.coopBoss;
  };
  const formatBossPayload = (boss: CoopBossState, uname: string | null) => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const topContributors = Object.entries(boss.contributors || {})
      .map(([username, info]) => ({ username, damage: info.damage, strikes: info.strikes }))
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 5);
    const mine = uname ? boss.contributors?.[uname] : undefined;
    return {
      weekKey: boss.weekKey,
      bossName: boss.bossName,
      bossTitle: boss.bossTitle,
      bossColor: boss.bossColor,
      maxHp: boss.maxHp,
      hp: boss.hp,
      defeated: boss.defeated,
      contributorCount: Object.keys(boss.contributors || {}).length,
      topContributors,
      myDamage: mine?.damage || 0,
      myStrikes: mine?.strikes || 0,
      struckToday: mine?.lastDateKey === todayKey,
    };
  };

  app.get('/api/coop-boss', (req, res) => {
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    const boss = ensureCoopBoss(db);
    res.json({ ok: true, boss: formatBossPayload(boss, uname) });
  });

  app.post('/api/coop-boss/strike', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const db = readPersistedState();
    const uname = getAuthenticatedUsername(req.headers, db);
    if (!uname) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }
    const boss = ensureCoopBoss(db);
    const user = db.users[uname];
    const todayKey = new Date().toISOString().slice(0, 10);
    const prev = boss.contributors[uname] || { damage: 0, strikes: 0, lastDateKey: '' };
    if (prev.lastDateKey === todayKey) {
      res.json({ ok: true, alreadyStruck: true, damageDealt: 0, boss: formatBossPayload(boss, uname) });
      return;
    }
    const workouts = Math.max(1, Number(user?.workoutsDone || 1));
    const histLen = Array.isArray(user?.history) ? user.history.length : 0;
    const xp = Math.max(0, Number(user?.xp || 0));
    const lv = Math.max(1, Math.floor(xp / 500) + 1);
    const damageDealt = Math.min(4500, Math.round(900 + lv * 85 + Math.min(18, workouts) * 65 + Math.min(14, histLen) * 60));
    boss.hp = Math.max(0, boss.hp - damageDealt);
    if (boss.hp <= 0) boss.defeated = true;
    boss.contributors[uname] = {
      damage: prev.damage + damageDealt,
      strikes: prev.strikes + 1,
      lastDateKey: todayKey,
    };
    writePersistedState(db);
    res.json({ ok: true, alreadyStruck: false, damageDealt, boss: formatBossPayload(boss, uname) });
  });

  // === Shared routines by short 5-char code ===
  interface SharedRoutineEntry {
    code: string;
    name: string;
    author: string;
    createdAt: string;
    exercises: Array<{
      exId: string;
      sets: number;
      targetReps: string;
      plannedSets?: Array<{ weight: number | ''; reps: number | '' }>;
      supersetGroup?: string;
    }>;
  }
  const SHARED_ROUTINES_FILE = path.join(path.dirname(DATA_FILE), 'shared_routines.json');
  const SHARED_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let memorySharedRoutines: Record<string, SharedRoutineEntry> | null = null;

  const readSharedRoutines = (): Record<string, SharedRoutineEntry> => {
    if (memorySharedRoutines) return memorySharedRoutines;
    try {
      if (fs.existsSync(SHARED_ROUTINES_FILE)) {
        const raw = fs.readFileSync(SHARED_ROUTINES_FILE, 'utf8');
        if (raw.trim()) {
          memorySharedRoutines = JSON.parse(raw) as Record<string, SharedRoutineEntry>;
          return memorySharedRoutines;
        }
      }
    } catch {
      // fallback to memory
    }
    memorySharedRoutines = {};
    return memorySharedRoutines;
  };

  const writeSharedRoutines = (map: Record<string, SharedRoutineEntry>) => {
    memorySharedRoutines = map;
    try {
      const tmp = `${SHARED_ROUTINES_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(map), 'utf8');
      fs.renameSync(tmp, SHARED_ROUTINES_FILE);
    } catch {
      // keep in memory if read-only
    }
  };

  app.post('/api/routines/share', (req, res) => {
    if (!verifyMutationOrigin(req, res)) return;
    const rawRoutine = req.body?.routine as Record<string, unknown> | undefined;
    if (!rawRoutine || typeof rawRoutine.name !== 'string' || !Array.isArray(rawRoutine.exercises)) {
      res.status(400).json({ error: 'Rutina inválida para compartir.' });
      return;
    }
    const cleanName = rawRoutine.name.trim().slice(0, 80);
    if (!cleanName || rawRoutine.exercises.length === 0) {
      res.status(400).json({ error: 'La rutina necesita nombre y al menos 1 ejercicio.' });
      return;
    }
    const cleanExercises = rawRoutine.exercises
      .slice(0, 30)
      .map((item: unknown) => {
        const obj = (item || {}) as Record<string, unknown>;
        const exId = String(obj.exId || '').trim().slice(0, 64);
        if (!exId) return null;
        const sets = Math.max(1, Math.min(20, Number(obj.sets) || 1));
        const targetReps = String(obj.targetReps || '').trim().slice(0, 20);
        const plannedSets = Array.isArray(obj.plannedSets)
          ? obj.plannedSets.slice(0, 20).map((ps: unknown) => {
              const p = (ps || {}) as Record<string, unknown>;
              const w = p.weight === '' || p.weight === undefined ? '' : Number(p.weight);
              const r = p.reps === '' || p.reps === undefined ? '' : Number(p.reps);
              return {
                weight: (w === '' || !Number.isFinite(w) ? '' : Math.max(0, w)) as number | '',
                reps: (r === '' || !Number.isFinite(r) ? '' : Math.max(0, r)) as number | '',
              };
            })
          : undefined;
        const supersetGroup =
          typeof obj.supersetGroup === 'string' && obj.supersetGroup.trim()
            ? obj.supersetGroup.trim().slice(0, 16)
            : undefined;
        return { exId, sets, targetReps, plannedSets, supersetGroup };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (cleanExercises.length === 0) {
      res.status(400).json({ error: 'No hay ejercicios válidos para compartir.' });
      return;
    }

    const store = readSharedRoutines();
    let code = '';
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let cand = '';
      for (let i = 0; i < 5; i += 1) {
        cand += SHARED_CODE_CHARS[Math.floor(Math.random() * SHARED_CODE_CHARS.length)];
      }
      if (!store[cand]) {
        code = cand;
        break;
      }
    }
    if (!code) {
      code = Math.random().toString(36).slice(2, 7).toUpperCase();
    }

    store[code] = {
      code,
      name: cleanName,
      author: String(rawRoutine.author || 'Atleta').trim().slice(0, 40),
      createdAt: new Date().toISOString(),
      exercises: cleanExercises,
    };
    writeSharedRoutines(store);
    res.json({ ok: true, code });
  });

  app.get('/api/routines/share/:code', (req, res) => {
    const code = String(req.params.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (code.length < 4 || code.length > 8) {
      res.status(400).json({ error: 'Código inválido.' });
      return;
    }
    const store = readSharedRoutines();
    const entry = store[code];
    if (!entry) {
      res.status(404).json({ error: `No encontramos una rutina con código ${code}.` });
      return;
    }
    res.json({
      ok: true,
      routine: {
        name: entry.name,
        author: entry.author,
        exercises: entry.exercises,
      },
    });
  });

  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const candidates = [
      path.join(process.cwd(), 'dist', '.well-known', 'assetlinks.json'),
      path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    if (target) {
      res.send(fs.readFileSync(target, 'utf8'));
      return;
    }
    res.send('[]');
  });

  const server = http.createServer(app);

  const distDir = path.join(process.cwd(), 'dist');
  const isProdStart =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' &&
      fs.existsSync(path.join(distDir, 'index.html')));

  if (!isProdStart) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: ['.run.app', '.onrender.com', '.vercel.app'],
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (
            filePath.endsWith('sw.js') ||
            filePath.endsWith('index.html') ||
            filePath.endsWith('version.json')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.endsWith('assetlinks.json')) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const wss = new WebSocketServer({ noServer: true });

  const PVP_TURN_DURATION_MS = 22_000;
  const PVP_DISCONNECT_GRACE_MS = 30_000;

  const socketToUser = new Map<WebSocket, string>();
  const socketVerifiedUser = new Map<WebSocket, string>();
  const pendingInvites = new Map<string, PendingInvite>();
  const rooms = new Map<string, PvpRoom>();
  const matches = new Map<string, PvpMatchState>();
  const clashTimers = new Map<string, NodeJS.Timeout>();
  const turnTimers = new Map<string, NodeJS.Timeout>();
  const disconnectTimers = new Map<string, NodeJS.Timeout>();
  const roomGraceTimers = new Map<string, NodeJS.Timeout>();
  const guardExpireTimers = new Map<string, NodeJS.Timeout>();
  const rtActionCooldowns = new Map<string, number>();
  const recentSpecialByMatch = new Map<
    string,
    { actor: string; skillName: string; ts: number }
  >();
  const lastKnownSeeds = new Map<string, FighterSeed>();
  const publicQueue: string[] = [];

  // === Rey de la Sala (King of the Room) isolated in-memory state machine ===
  const KOTH_DEFAULT_ROOM_ID = 'koth_main';
  const KOTH_ROOM_CAPACITY = 8;
  const KOTH_INTRO_MS = 1200;
  const KOTH_ROUND_DURATION_MS = 45_000;
  const KOTH_ROUND_END_MS = 1500;
  const KOTH_ROTATE_MS = 320;
  const KOTH_DISCONNECT_GRACE_MS = 12_000;
  const KOTH_STAMINA_REGEN_PER_TICK = 7; // every 500ms => +14/s
  const KOTH_ACTION_COOLDOWNS_MS: Record<KothActionType, number> = {
    strike: 520,
    guard: 650,
    special: 900,
    charge_ki: 360,
  };
  const KOTH_STAMINA_COSTS: Record<KothActionType, number> = {
    strike: 14,
    guard: 8,
    special: 26,
    charge_ki: 0,
  };

  interface KothRuntimeRoom {
    state: KothRoomState;
    roundCounter: number;
    phaseTimer: NodeJS.Timeout | null;
    regenTimer: NodeJS.Timeout | null;
    cooldowns: Map<string, number>;
    lastRoundOutcome: { winner: string; loser: string; kingWon: boolean } | null;
  }

  const kothRooms = new Map<string, KothRuntimeRoom>();
  const kothDisconnectTimers = new Map<string, NodeJS.Timeout>();

  const clearKothDisconnectTimer = (roomId: string, username: string) => {
    const key = `${roomId}:${username}`;
    const existing = kothDisconnectTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      kothDisconnectTimers.delete(key);
    }
  };

  const getOrCreateKothRoom = (roomIdRaw?: unknown): KothRuntimeRoom => {
    const roomId =
      typeof roomIdRaw === 'string' && /^[a-zA-Z0-9_-]{2,24}$/.test(roomIdRaw.trim())
        ? roomIdRaw.trim()
        : KOTH_DEFAULT_ROOM_ID;
    let rt = kothRooms.get(roomId);
    if (!rt) {
      rt = {
        state: {
          roomId,
          capacity: KOTH_ROOM_CAPACITY,
          phase: 'waiting',
          phaseEndsAt: null,
          king: null,
          kingStreak: 0,
          queue: [],
          members: {},
          round: null,
          bestStreak: null,
          recentResults: [],
          lastNotice: 'Esperando guerreros en la sala.',
          updatedAt: Date.now(),
        },
        roundCounter: 0,
        phaseTimer: null,
        regenTimer: null,
        cooldowns: new Map<string, number>(),
        lastRoundOutcome: null,
      };
      kothRooms.set(roomId, rt);
    }
    return rt;
  };

  const clearKothTimers = (rt: KothRuntimeRoom) => {
    if (rt.phaseTimer) {
      clearTimeout(rt.phaseTimer);
      rt.phaseTimer = null;
    }
    if (rt.regenTimer) {
      clearInterval(rt.regenTimer);
      rt.regenTimer = null;
    }
  };

  const buildKothMember = (seed: FighterSeed): KothPlayerEntry => {
    const moveset = getCharacterPhaseMoveset(seed.charId, seed.level, seed.stageName);
    return {
      username: seed.username,
      charId: seed.charId,
      stageName: seed.stageName,
      level: seed.level,
      ready: false,
      connected: onlineUsers.has(seed.username),
      reconnectingUntil: null,
      auraColor: moveset.accentColor,
    };
  };

  const buildKothFighter = (seed: FighterSeed): KothFighterState => {
    const base = buildFighterState(seed);
    const moveset = getCharacterPhaseMoveset(base.charId, base.level, base.stageName);
    return {
      username: base.username,
      charId: base.charId,
      stageName: base.stageName,
      level: base.level,
      hp: base.maxHp,
      maxHp: base.maxHp,
      ki: 0,
      maxKi: 100,
      stamina: 100,
      maxStamina: 100,
      baseAtk: base.baseAtk,
      guarding: false,
      hitstunUntil: 0,
      auraColor: base.auraColor || moveset.accentColor,
      energyName: moveset.energy.name,
      energyColor: moveset.energy.color,
    };
  };

  const broadcastKoth = (rt: KothRuntimeRoom, payload: Record<string, unknown>) => {
    const members = Object.keys(rt.state.members);
    for (const uname of members) {
      sendToUser(uname, payload);
    }
  };

  const broadcastKothState = (rt: KothRuntimeRoom) => {
    rt.state.updatedAt = Date.now();
    broadcastKoth(rt, { type: 'pvp:koth_state', state: rt.state });
  };

  const ensureKothKingFromQueue = (rt: KothRuntimeRoom) => {
    if (rt.state.king && !rt.state.members[rt.state.king]) {
      rt.state.king = null;
      rt.state.kingStreak = 0;
    }
    rt.state.queue = rt.state.queue.filter(
      (u, idx, arr) =>
        u !== rt.state.king &&
        Boolean(rt.state.members[u]) &&
        arr.indexOf(u) === idx
    );
    if (!rt.state.king && rt.state.queue.length > 0) {
      rt.state.king = rt.state.queue.shift() || null;
      rt.state.kingStreak = 0;
    }
  };

  const cleanupKothRoundState = (rt: KothRuntimeRoom, nextNotice?: string) => {
    clearKothTimers(rt);
    rt.cooldowns.clear();
    rt.lastRoundOutcome = null;
    rt.state.phase = 'cleanup';
    rt.state.phaseEndsAt = null;
    rt.state.round = null;
    ensureKothKingFromQueue(rt);
    rt.state.phase = 'waiting';
    if (nextNotice) {
      rt.state.lastNotice = nextNotice;
    }
  };

  const maybeStartKothIntro = (rt: KothRuntimeRoom) => {
    if (rt.state.phase !== 'waiting') return;
    ensureKothKingFromQueue(rt);
    const kingName = rt.state.king;
    const challengerName = rt.state.queue[0] || null;
    if (!kingName || !challengerName) {
      rt.state.lastNotice = kingName
        ? 'Esperando retador en la cola.'
        : 'Trono libre: entra a la cola para tomar la corona.';
      return;
    }
    const kingMember = rt.state.members[kingName];
    const chalMember = rt.state.members[challengerName];
    if (!kingMember || !chalMember) return;
    if (!kingMember.connected || !chalMember.connected) {
      rt.state.lastNotice = 'Esperando reconexión para iniciar el cruce.';
      return;
    }
    if (!kingMember.ready || !chalMember.ready) {
      const missing = !kingMember.ready && !chalMember.ready
        ? 'Ambos deben marcar Listo'
        : !kingMember.ready
        ? `Esperando que ${kingName} marque Listo`
        : `Esperando que ${challengerName} marque Listo`;
      rt.state.lastNotice = missing;
      return;
    }

    const kingSeed = onlineUsers.get(kingName)?.seed || lastKnownSeeds.get(kingName);
    const chalSeed = onlineUsers.get(challengerName)?.seed || lastKnownSeeds.get(challengerName);
    if (!kingSeed || !chalSeed) return;

    clearKothTimers(rt);
    rt.cooldowns.clear();
    rt.roundCounter += 1;
    const now = Date.now();
    const roundId = `koth_${rt.state.roomId}_${rt.roundCounter}_${now.toString(36)}`;
    const round: KothRoundState = {
      roundId,
      roundNumber: rt.roundCounter,
      king: kingName,
      challenger: challengerName,
      startedAt: now + KOTH_INTRO_MS,
      endsAt: now + KOTH_INTRO_MS + KOTH_ROUND_DURATION_MS,
      durationMs: KOTH_ROUND_DURATION_MS,
      fighters: {
        [kingName]: buildKothFighter(kingSeed),
        [challengerName]: buildKothFighter(chalSeed),
      },
      lastEvent: null,
      winner: null,
      loser: null,
      reason: null,
      kingStreakAfter: rt.state.kingStreak,
    };

    rt.state.phase = 'intro';
    rt.state.phaseEndsAt = now + KOTH_INTRO_MS;
    rt.state.round = round;
    rt.state.lastNotice = `¡${kingName} (Rey) vs ${challengerName}!`;
    broadcastKoth(rt, {
      type: 'pvp:koth_round_start',
      roomId: rt.state.roomId,
      round,
      phaseEndsAt: rt.state.phaseEndsAt,
    });
    broadcastKothState(rt);

    rt.phaseTimer = setTimeout(() => {
      rt.phaseTimer = null;
      if (rt.state.phase !== 'intro' || rt.state.round?.roundId !== roundId) return;
      const startNow = Date.now();
      rt.state.phase = 'active';
      rt.state.round.startedAt = startNow;
      rt.state.round.endsAt = startNow + KOTH_ROUND_DURATION_MS;
      rt.state.phaseEndsAt = rt.state.round.endsAt;
      rt.state.lastNotice = '¡A pelear!';
      broadcastKothState(rt);

      rt.regenTimer = setInterval(() => {
        if (rt.state.phase !== 'active' || !rt.state.round || rt.state.round.roundId !== roundId) {
          if (rt.regenTimer) {
            clearInterval(rt.regenTimer);
            rt.regenTimer = null;
          }
          return;
        }
        let changed = false;
        const t = Date.now();
        for (const f of Object.values(rt.state.round.fighters)) {
          if (f.stamina < f.maxStamina) {
            f.stamina = Math.min(f.maxStamina, f.stamina + KOTH_STAMINA_REGEN_PER_TICK);
            changed = true;
          }
          if (f.guarding && t > f.hitstunUntil && f.stamina < 6) {
            f.guarding = false;
            changed = true;
          }
        }
        if (changed) {
          broadcastKothState(rt);
        }
      }, 500);

      rt.phaseTimer = setTimeout(() => {
        rt.phaseTimer = null;
        if (rt.state.phase !== 'active' || rt.state.round?.roundId !== roundId) return;
        const r = rt.state.round;
        const kf = r.fighters[r.king];
        const cf = r.fighters[r.challenger];
        if (!kf || !cf) return;
        const kPct = kf.hp / Math.max(1, kf.maxHp);
        const cPct = cf.hp / Math.max(1, cf.maxHp);
        const kingWins = kPct >= cPct;
        const winner = kingWins ? r.king : r.challenger;
        const loser = kingWins ? r.challenger : r.king;
        concludeKothRound(
          rt,
          winner,
          loser,
          kingWins
            ? `⏱️ Tiempo agotado: ${winner} conserva la corona`
            : `⏱️ Tiempo agotado: ${winner} supera en HP y toma la corona`,
          {
            id: makeEventId(),
            actor: winner,
            target: loser,
            action: 'timeout',
            label: `⏱️ Fin de ronda · gana ${winner}`,
          }
        );
      }, KOTH_ROUND_DURATION_MS + 80);
    }, KOTH_INTRO_MS);
  };

  const concludeKothRound = (
    rt: KothRuntimeRoom,
    winner: string,
    loser: string,
    reason: string,
    ev?: KothRoundEvent | null
  ) => {
    if (rt.state.phase !== 'active' && rt.state.phase !== 'intro') return;
    if (!rt.state.round) return;
    clearKothTimers(rt);
    rt.cooldowns.clear();

    const round = rt.state.round;
    const kingWon = winner === round.king;
    const nextStreak = kingWon ? rt.state.kingStreak + 1 : 1;

    // Reset transient combat flags immediately on round close
    for (const f of Object.values(round.fighters)) {
      f.guarding = false;
      f.hitstunUntil = 0;
    }

    round.winner = winner;
    round.loser = loser;
    round.reason = reason;
    round.kingStreakAfter = nextStreak;
    if (ev) round.lastEvent = ev;

    if (!rt.state.bestStreak || nextStreak > rt.state.bestStreak.streak) {
      rt.state.bestStreak = { username: winner, streak: nextStreak };
    }
    const prevResults = Array.isArray(rt.state.recentResults)
      ? rt.state.recentResults
      : [];
    rt.state.recentResults = [
      {
        roundId: round.roundId,
        winner,
        loser,
        kingWon,
        streakAfter: nextStreak,
        ts: Date.now(),
      },
      ...prevResults,
    ].slice(0, 3);

    rt.lastRoundOutcome = { winner, loser, kingWon };
    rt.state.phase = 'round_end';
    rt.state.phaseEndsAt = Date.now() + KOTH_ROUND_END_MS;
    rt.state.lastNotice = reason;

    const roundId = round.roundId;
    broadcastKoth(rt, {
      type: 'pvp:koth_round_end',
      roomId: rt.state.roomId,
      roundId,
      winner,
      loser,
      king: winner,
      kingStreak: nextStreak,
      reason,
      nextRotationAt: rt.state.phaseEndsAt,
    });
    broadcastKothState(rt);

    rt.phaseTimer = setTimeout(() => {
      rt.phaseTimer = null;
      if (rt.state.phase !== 'round_end' || rt.state.round?.roundId !== roundId) return;
      rt.state.phase = 'rotate';
      rt.state.phaseEndsAt = Date.now() + KOTH_ROTATE_MS;

      const outcome = rt.lastRoundOutcome;
      if (outcome) {
        const winnerStillIn = Boolean(rt.state.members[outcome.winner]);
        const loserStillIn = Boolean(rt.state.members[outcome.loser]);
        rt.state.queue = rt.state.queue.filter(
          (u) => u !== outcome.winner && u !== outcome.loser && Boolean(rt.state.members[u])
        );
        if (winnerStillIn) {
          rt.state.king = outcome.winner;
          rt.state.kingStreak = outcome.kingWon ? rt.state.kingStreak + 1 : 1;
          // King stays ready to keep rotations snappy
          if (rt.state.members[outcome.winner]) {
            rt.state.members[outcome.winner].ready = true;
          }
        } else {
          rt.state.king = null;
          rt.state.kingStreak = 0;
        }
        if (loserStillIn) {
          rt.state.queue.push(outcome.loser);
          rt.state.members[outcome.loser].ready = false;
        }
      }
      ensureKothKingFromQueue(rt);

      broadcastKoth(rt, {
        type: 'pvp:koth_rotated',
        roomId: rt.state.roomId,
        king: rt.state.king,
        kingStreak: rt.state.kingStreak,
        queue: rt.state.queue,
      });
      broadcastKothState(rt);

      rt.phaseTimer = setTimeout(() => {
        rt.phaseTimer = null;
        if (rt.state.phase !== 'rotate') return;
        const notice = rt.state.king
          ? rt.state.queue.length > 0
            ? `Siguiente cruce: ${rt.state.king} vs ${rt.state.queue[0]}`
            : `Corona defendida por ${rt.state.king}. Esperando nuevo retador.`
          : 'Trono libre: entra a la cola para tomar la corona.';
        cleanupKothRoundState(rt, notice);
        if (
          rt.state.roomId !== KOTH_DEFAULT_ROOM_ID &&
          Object.keys(rt.state.members).length === 0
        ) {
          clearKothTimers(rt);
          kothRooms.delete(rt.state.roomId);
          return;
        }
        maybeStartKothIntro(rt);
        broadcastKothState(rt);
      }, KOTH_ROTATE_MS);
    }, KOTH_ROUND_END_MS);
  };

  const removeUserFromKothRoom = (rt: KothRuntimeRoom, username: string) => {
    clearKothDisconnectTimer(rt.state.roomId, username);
    if (!rt.state.members[username]) return false;
    const activeRound = rt.state.round;
    const wasInRound =
      activeRound &&
      (rt.state.phase === 'active' || rt.state.phase === 'intro') &&
      (activeRound.king === username || activeRound.challenger === username);

    delete rt.state.members[username];
    rt.state.queue = rt.state.queue.filter((u) => u !== username);

    if (wasInRound && activeRound) {
      const survivor =
        activeRound.king === username ? activeRound.challenger : activeRound.king;
      concludeKothRound(
        rt,
        survivor,
        username,
        `🚪 ${username} salió de la sala. ¡Gana ${survivor}!`,
        {
          id: makeEventId(),
          actor: username,
          target: survivor,
          action: 'disconnect',
          label: `🚪 ${username} salió`,
        }
      );
      return true;
    }

    if (rt.state.king === username) {
      rt.state.king = null;
      rt.state.kingStreak = 0;
    }
    ensureKothKingFromQueue(rt);

    if (
      rt.state.roomId !== KOTH_DEFAULT_ROOM_ID &&
      Object.keys(rt.state.members).length === 0 &&
      rt.state.phase === 'waiting'
    ) {
      clearKothTimers(rt);
      kothRooms.delete(rt.state.roomId);
      return true;
    }

    if (rt.state.phase === 'waiting') {
      maybeStartKothIntro(rt);
    }
    broadcastKothState(rt);
    return true;
  };

  // === Duelo 3D 1vs1 (Real-Time Three.js Arena with Sky Boosts & Sudden Death Ki Storm) ===
  const D3D_ARENA_W = 420;
  const D3D_ARENA_H = 660;
  const D3D_WALL_PAD = 20;
  const D3D_WALL_TOP = 42;
  const D3D_CENTER_X = D3D_ARENA_W / 2;
  const D3D_CENTER_Y = (D3D_WALL_TOP + (D3D_ARENA_H - D3D_WALL_PAD)) / 2;
  const D3D_ROUND_DURATION_MS = 55_000;
  const D3D_SUDDEN_DEATH_MS = 15_000;
  const D3D_COUNTDOWN_MS = 2_400;
  const D3D_ROUND_END_MS = 2_400;
  const D3D_STORM_START_R = 182;
  const D3D_STORM_END_R = 182;
  const D3D_DROP_FALL_MS = 1_600;
  const D3D_DROP_EXPIRE_MS = 14_000;
  const D3D_VALID_ARENAS: Duel3DArenaId[] = [
    'konoha',
    'wastelands',
    'grandline',
    'wisteria',
  ];

  const D3D_BOOST_META: Record<
    Duel3DBoostKind,
    { label: string; color: string }
  > = {
    heal: { label: '+28% HP Senzu', color: '#34D399' },
    fury: { label: '🔥 Furia ×1.45 (7s)', color: '#FB7185' },
    ki: { label: '⚡ +55% Energía', color: '#FACC15' },
    shield: { label: '🛡️ Escudo +2', color: '#38BDF8' },
    haste: { label: '💨 Prisa Shunpo (6s)', color: '#A78BFA' },
    meteor: { label: '☄️ ¡Meteorito al rival!', color: '#F97316' },
  };

  interface D3DQueueEntry {
    username: string;
    arenaId: Duel3DArenaId;
    petId: string | null;
    joinedAt: number;
  }

  interface D3DPrivateRoom {
    code: string;
    host: string;
    arenaId: Duel3DArenaId;
    hostPetId: string | null;
    fairMode?: boolean;
    createdAt: number;
  }

  interface D3DRuntimeMatch {
    state: Duel3DMatchState;
    isPublic: boolean;
    tickTimer: NodeJS.Timeout | null;
    phaseTimer: NodeJS.Timeout | null;
    nextDropAt: number;
    dropCounter: number;
    cooldowns: Map<string, Record<string, number>>;
    hitCooldowns: Map<string, Record<string, number>>;
    dashUntil: Map<string, number>;
    oneHitSuddenDeath: boolean;
    activeProjectiles: Map<
      string,
      { from: string; action: Duel3DActionKind; createdAt: number }
    >;
    rewardsGranted: boolean;
  }

  const d3dPublicQueue: D3DQueueEntry[] = [];
  const d3dPrivateRooms = new Map<string, D3DPrivateRoom>();
  const d3dMatches = new Map<string, D3DRuntimeMatch>();
  const d3dUserMatch = new Map<string, string>();
  let d3dMatchCounter = 0;

  const pickD3DArenaId = (raw?: unknown): Duel3DArenaId => {
    const val = String(raw || '') as Duel3DArenaId;
    return D3D_VALID_ARENAS.includes(val) ? val : 'konoha';
  };

  const buildD3DObstacles = (arenaId: Duel3DArenaId): Duel3DObstacle[] => {
    if (arenaId === 'wastelands') {
      return [
        { id: 'd3d_p1', x: 78, y: 210, w: 46, h: 36 },
        { id: 'd3d_p2', x: 296, y: 210, w: 46, h: 36 },
        { id: 'd3d_p3', x: 78, y: 444, w: 46, h: 36 },
        { id: 'd3d_p4', x: 296, y: 444, w: 46, h: 36 },
      ];
    }
    if (arenaId === 'grandline') {
      return [
        { id: 'd3d_c1', x: 176, y: 318, w: 68, h: 32 },
        { id: 'd3d_p1', x: 64, y: 220, w: 38, h: 38 },
        { id: 'd3d_p2', x: 318, y: 430, w: 38, h: 38 },
      ];
    }
    if (arenaId === 'wisteria') {
      return [
        { id: 'd3d_p1', x: 96, y: 230, w: 36, h: 42 },
        { id: 'd3d_p2', x: 288, y: 230, w: 36, h: 42 },
        { id: 'd3d_p3', x: 96, y: 420, w: 36, h: 42 },
        { id: 'd3d_p4', x: 288, y: 420, w: 36, h: 42 },
      ];
    }
    return [
      { id: 'd3d_p1', x: 88, y: 260, w: 42, h: 42 },
      { id: 'd3d_p2', x: 290, y: 380, w: 42, h: 42 },
    ];
  };

  const buildD3DFighter = (
    seed: FighterSeed,
    spawnIdx: 0 | 1,
    petId: string | null
  ): Duel3DFighterState => {
    const ch =
      CHARACTERS.find((c) => c.id === seed.charId) || CHARACTERS[0];
    const lv = Math.max(1, Math.min(100, Number(seed.level || 1)));
    const workouts = Math.max(0, Number(seed.workoutsDone || 0));
    const maxHp = Math.round(320 + lv * 14 + Math.min(180, workouts * 3));
    const baseAtk = Math.round(28 + lv * 1.4 + Math.min(18, workouts * 0.25));
    const spawnX = D3D_CENTER_X;
    const spawnY = spawnIdx === 0 ? 545 : 145;
    return {
      username: seed.username,
      charId: ch.id,
      stageName: seed.stageName || ch.stages[0]?.phase || 'Base',
      level: lv,
      auraColor: ch.auraColor || '#38BDF8',
      petId,
      baseAtk,
      hp: maxHp,
      maxHp,
      ki: 0,
      shieldCharges: 0,
      furyUntil: 0,
      hasteUntil: 0,
      x: spawnX,
      y: spawnY,
      facingAngle: spawnIdx === 0 ? -Math.PI / 2 : Math.PI / 2,
      isMoving: false,
      dashing: false,
      petX: spawnX + (spawnIdx === 0 ? 32 : -32),
      petY: spawnY,
      lastHitAt: 0,
      lastAtkAt: 0,
      lastBoostText: null,
      lastBoostAt: 0,
    };
  };

  const clearD3DTimers = (rt: D3DRuntimeMatch) => {
    if (rt.tickTimer) {
      clearInterval(rt.tickTimer);
      rt.tickTimer = null;
    }
    if (rt.phaseTimer) {
      clearTimeout(rt.phaseTimer);
      rt.phaseTimer = null;
    }
  };

  const broadcastD3D = (
    rt: D3DRuntimeMatch,
    payload: Record<string, unknown>
  ) => {
    for (const uname of rt.state.playerOrder) {
      sendToUser(uname, payload);
    }
  };

  const broadcastD3DState = (rt: D3DRuntimeMatch) => {
    rt.state.updatedAt = Date.now();
    broadcastD3D(rt, { type: 'pvp:d3d_state', match: rt.state });
  };

  const broadcastD3DQueueSize = () => {
    for (const entry of d3dPublicQueue) {
      sendToUser(entry.username, {
        type: 'pvp:d3d_queue',
        queued: true,
        queueSize: d3dPublicQueue.length,
        arenaId: entry.arenaId,
      });
    }
  };

  const removeFromD3DQueue = (username: string) => {
    const idx = d3dPublicQueue.findIndex((e) => e.username === username);
    if (idx >= 0) {
      d3dPublicQueue.splice(idx, 1);
      return true;
    }
    return false;
  };

  const generateD3DRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!d3dPrivateRooms.has(code)) return code;
    }
    return String(Date.now()).slice(-4);
  };

  const spawnD3DSkyDrop = (rt: D3DRuntimeMatch, now: number) => {
    const s = rt.state;
    const maxDrops = s.suddenDeath ? 3 : 2;
    const activeDrops = s.skyDrops.filter(
      (d) => !d.claimedBy && d.expiresAt > now
    );
    if (activeDrops.length >= maxDrops) return;

    const pool: Duel3DBoostKind[] = s.suddenDeath
      ? ['fury', 'fury', 'meteor', 'meteor', 'ki', 'shield', 'haste']
      : ['heal', 'fury', 'ki', 'shield', 'haste', 'meteor'];
    const kind = pool[Math.floor(Math.random() * pool.length)];

    // Spawn freely across the arena (no shrinking storm ring)
    const maxR = 155;
    let x = D3D_CENTER_X;
    let y = D3D_CENTER_Y;
    for (let tries = 0; tries < 14; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 28 + Math.random() * (maxR - 28);
      const cx = Math.max(
        D3D_WALL_PAD + 34,
        Math.min(D3D_ARENA_W - D3D_WALL_PAD - 34, D3D_CENTER_X + Math.cos(ang) * dist)
      );
      const cy = Math.max(
        D3D_WALL_TOP + 38,
        Math.min(D3D_ARENA_H - D3D_WALL_PAD - 38, D3D_CENTER_Y + Math.sin(ang) * dist)
      );
      const hitsObs = s.obstacles.some(
        (o) => cx > o.x - 18 && cx < o.x + o.w + 18 && cy > o.y - 18 && cy < o.y + o.h + 18
      );
      if (!hitsObs) {
        x = Math.round(cx);
        y = Math.round(cy);
        break;
      }
    }

    rt.dropCounter += 1;
    const drop: Duel3DSkyDrop = {
      id: `drop_${s.roundNumber}_${rt.dropCounter}_${now.toString(36)}`,
      kind,
      x,
      y,
      dropStartedAt: now,
      landsAt: now + D3D_DROP_FALL_MS,
      expiresAt: now + D3D_DROP_FALL_MS + D3D_DROP_EXPIRE_MS,
      claimedBy: null,
    };
    s.skyDrops = [...activeDrops, drop];
    broadcastD3D(rt, {
      type: 'pvp:d3d_drop_spawned',
      matchId: s.matchId,
      drop,
    });
  };

  const finishD3DMatch = (
    rt: D3DRuntimeMatch,
    winner: string,
    reason: string
  ) => {
    const s = rt.state;
    if (s.status === 'finished') return;
    clearD3DTimers(rt);
    s.status = 'finished';
    s.winner = winner;
    s.reason = reason;
    s.lastBanner = `🏆 ¡${winner} gana el Duelo 3D!`;
    s.phaseEndsAt = null;

    if (!rt.rewardsGranted) {
      rt.rewardsGranted = true;
      const zeniMap: Record<string, number> = {};
      const db = readPersistedState();
      for (const uname of s.playerOrder) {
        const won = uname === winner;
        const u = db?.users?.[uname];
        const dateKey =
          sanitizeDateKey(lastKnownSeeds.get(uname)?.localDateKey) ||
          getLocalServerDateKey();

        let xpEarned = 0;
        let coinsEarned = 0;
        let zeniEarned = 0;
        let xpCapReached = false;
        let dailyXpEarned = 0;
        let notice: string | undefined;

        if (rt.isPublic) {
          const baseXp = won ? 95 : 40;
          const prevXpTracker = u?.pvpDailyXp;
          const prevXpToday =
            prevXpTracker && prevXpTracker.dateKey === dateKey
              ? Math.max(0, Number(prevXpTracker.xpEarned || 0))
              : 0;
          const remainingXp = Math.max(0, DAILY_PVP_XP_CAP - prevXpToday);
          xpEarned = Math.min(baseXp, remainingXp);
          dailyXpEarned = prevXpToday + xpEarned;
          xpCapReached = dailyXpEarned >= DAILY_PVP_XP_CAP;

          const baseCoins = won ? 18 : 6;
          const prevCoinTracker = u?.pvpDailyCoinTracker;
          const prevCoinsToday =
            prevCoinTracker && prevCoinTracker.dateKey === dateKey
              ? Math.max(0, Number(prevCoinTracker.coinsEarned || 0))
              : 0;
          const remainingCoins = Math.max(0, DAILY_PVP_COIN_CAP - prevCoinsToday);
          coinsEarned = Math.min(baseCoins, remainingCoins);

          zeniEarned = won ? 30 : 14;
          if (u) {
            u.pvpDailyXp = { dateKey, xpEarned: dailyXpEarned };
            u.pvpDailyCoinTracker = {
              dateKey,
              coinsEarned: prevCoinsToday + coinsEarned,
            };
          }
        } else {
          notice =
            'Sala privada de Duelo 3D: 0 XP / 0 monedas / 0 Zeni (anti-farmeo). Busca en cola pública para ganar recompensas.';
        }

        zeniMap[uname] = zeniEarned;
        let totalXp: number | undefined;
        let totalCoins: number | undefined;
        let pvpWins: number | undefined;
        let pvpLosses: number | undefined;
        if (u) {
          u.xp = Number(u.xp || 0) + xpEarned;
          u.coins = Math.max(0, Number(u.coins || 0)) + coinsEarned;
          u.pvpWins = Number(u.pvpWins || 0) + (won ? 1 : 0);
          u.pvpLosses = Number(u.pvpLosses || 0) + (won ? 0 : 1);
          totalXp = u.xp;
          totalCoins = u.coins;
          pvpWins = u.pvpWins;
          pvpLosses = u.pvpLosses;
        }
        sendToUser(uname, {
          type: 'pvp:reward',
          matchId: s.matchId,
          matchKind: rt.isPublic ? 'public_random' : 'private_room',
          won,
          xpEarned,
          coinsEarned,
          zeniEarned,
          xpCapReached,
          dailyXpEarned,
          dailyXpCap: DAILY_PVP_XP_CAP,
          notice,
          totalXp,
          totalCoins,
          pvpWins,
          pvpLosses,
          pvpDailyXp: u?.pvpDailyXp,
        });
      }
      s.zeniRewarded = zeniMap;
      if (db) {
        try {
          writePersistedState(db);
        } catch {
          // ignore disk errors
        }
      }
    }

    broadcastD3DState(rt);
  };

  const concludeD3DRound = (
    rt: D3DRuntimeMatch,
    winner: string,
    reason: string
  ) => {
    const s = rt.state;
    if (s.status !== 'fighting') return;
    clearD3DTimers(rt);
    s.scores[winner] = (s.scores[winner] || 0) + 1;
    s.roundWinner = winner;
    s.reason = reason;
    s.lastBanner = `Ronda ${s.roundNumber}: ¡Gana ${winner}!`;

    if ((s.scores[winner] || 0) >= 2) {
      finishD3DMatch(rt, winner, reason);
      return;
    }

    s.status = 'round_end';
    s.phaseEndsAt = Date.now() + D3D_ROUND_END_MS;
    broadcastD3DState(rt);

    rt.phaseTimer = setTimeout(() => {
      rt.phaseTimer = null;
      if (s.status !== 'round_end') return;
      startD3DRound(rt, s.roundNumber + 1);
    }, D3D_ROUND_END_MS);
  };

  const startD3DRound = (rt: D3DRuntimeMatch, roundNumber: number) => {
    clearD3DTimers(rt);
    const s = rt.state;
    const now = Date.now();
    s.roundNumber = roundNumber;
    s.status = 'countdown';
    s.roundWinner = null;
    s.suddenDeath = false;
    s.stormRadius = D3D_STORM_START_R;
    s.skyDrops = [];
    rt.activeProjectiles.clear();
    rt.hitCooldowns.clear();
    rt.dashUntil.clear();
    rt.oneHitSuddenDeath = false;
    s.lastBanner = `¡Ronda ${roundNumber}! Prepárate...`;
    s.phaseEndsAt = now + D3D_COUNTDOWN_MS;

    s.playerOrder.forEach((uname, idx) => {
      const f = s.fighters[uname];
      if (!f) return;
      f.hp = f.maxHp;
      f.ki = 0;
      f.shieldCharges = 0;
      f.furyUntil = 0;
      f.hasteUntil = 0;
      f.x = D3D_CENTER_X;
      f.y = idx === 0 ? 545 : 145;
      f.facingAngle = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
      f.isMoving = false;
      f.dashing = false;
      f.lastBoostText = null;
    });

    broadcastD3DState(rt);

    rt.phaseTimer = setTimeout(() => {
      rt.phaseTimer = null;
      if (s.status !== 'countdown') return;
      const fightNow = Date.now();
      s.status = 'fighting';
      s.roundStartedAt = fightNow;
      s.roundEndsAt = fightNow + D3D_ROUND_DURATION_MS;
      s.phaseEndsAt = s.roundEndsAt;
      s.lastBanner = '¡A LUCHAR!';
      rt.nextDropAt = fightNow + 4_200;
      broadcastD3DState(rt);

      rt.tickTimer = setInterval(() => {
        if (s.status !== 'fighting') {
          clearD3DTimers(rt);
          return;
        }
        const t = Date.now();
        const remMs = Math.max(0, s.roundEndsAt - t);
        let stateDirty = false;

        // Clean expired drops
        const beforeDrops = s.skyDrops.length;
        s.skyDrops = s.skyDrops.filter((d) => !d.claimedBy && d.expiresAt > t);
        if (s.skyDrops.length !== beforeDrops) stateDirty = true;

        // Spawn sky boosts faster during Sudden Death!
        if (t >= rt.nextDropAt) {
          spawnD3DSkyDrop(rt, t);
          rt.nextDropAt = t + (s.suddenDeath ? 3_400 : 6_200);
          stateDirty = true;
        }

        // Ki no longer regenerates freely — fighters must charge Ki (or land shots/hits)!

        // Golpe Decisivo phase (final 15s: zero healing, higher damage, faster boosts)
        if (remMs <= D3D_SUDDEN_DEATH_MS) {
          if (!s.suddenDeath) {
            s.suddenDeath = true;
            s.lastBanner = '⚔️ ¡GOLPE DECISIVO! Sin curación y daño ×1.75';
            rt.nextDropAt = Math.min(rt.nextDropAt, t + 900);
            stateDirty = true;
          }
        }

        // Round timer expired → True 1-Hit Sudden Death (first clean hit wins the round!)
        if (remMs <= 0 && !rt.oneHitSuddenDeath) {
          rt.oneHitSuddenDeath = true;
          s.lastBanner = '⚔️ ¡1 GOLPE GANA! Conecta el golpe decisivo';
          stateDirty = true;
        }

        if (stateDirty || Math.floor(t / 500) !== Math.floor((t - 250) / 500)) {
          broadcastD3DState(rt);
        }
      }, 250);
    }, D3D_COUNTDOWN_MS);
  };

  const createD3DMatch = (
    pA: { username: string; petId: string | null },
    pB: { username: string; petId: string | null },
    arenaId: Duel3DArenaId,
    isPublic: boolean,
    roomCode?: string | null,
    fairMode?: boolean
  ): D3DRuntimeMatch | null => {
    const seedA = onlineUsers.get(pA.username)?.seed || lastKnownSeeds.get(pA.username);
    const seedB = onlineUsers.get(pB.username)?.seed || lastKnownSeeds.get(pB.username);
    if (!seedA || !seedB) return null;

    const fighterA = buildD3DFighter(seedA, 0, pA.petId);
    const fighterB = buildD3DFighter(seedB, 1, pB.petId);
    if (fairMode) {
      fighterA.maxHp = 480;
      fighterA.hp = 480;
      fighterA.baseAtk = 44;
      fighterB.maxHp = 480;
      fighterB.hp = 480;
      fighterB.baseAtk = 44;
    }

    d3dMatchCounter += 1;
    const matchId = `d3d_${Date.now().toString(36)}_${d3dMatchCounter}`;
    const state: Duel3DMatchState = {
      matchId,
      roomCode: roomCode || null,
      arenaId,
      status: 'countdown',
      bestOf: 3,
      roundNumber: 1,
      roundStartedAt: Date.now(),
      roundEndsAt: Date.now() + D3D_ROUND_DURATION_MS,
      phaseEndsAt: Date.now() + D3D_COUNTDOWN_MS,
      suddenDeath: false,
      stormRadius: D3D_STORM_START_R,
      stormCenterX: D3D_CENTER_X,
      stormCenterY: D3D_CENTER_Y,
      playerOrder: [pA.username, pB.username],
      scores: { [pA.username]: 0, [pB.username]: 0 },
      fighters: {
        [pA.username]: fighterA,
        [pB.username]: fighterB,
      },
      skyDrops: [],
      obstacles: buildD3DObstacles(arenaId),
      winner: null,
      roundWinner: null,
      reason: null,
      lastBanner: fairMode ? '⚖️ ¡Duelo 3D Modo Justo!' : '¡Duelo 3D iniciado!',
      rematchRequestedBy: [],
      updatedAt: Date.now(),
    };
    const rt: D3DRuntimeMatch = {
      state,
      isPublic,
      tickTimer: null,
      phaseTimer: null,
      nextDropAt: Date.now() + 4_500,
      dropCounter: 0,
      cooldowns: new Map(),
      hitCooldowns: new Map(),
      dashUntil: new Map(),
      oneHitSuddenDeath: false,
      activeProjectiles: new Map(),
      rewardsGranted: false,
    };
    d3dMatches.set(matchId, rt);
    d3dUserMatch.set(pA.username, matchId);
    d3dUserMatch.set(pB.username, matchId);
    startD3DRound(rt, 1);
    return rt;
  };

  const leaveD3DForUser = (username: string, reason?: string) => {
    removeFromD3DQueue(username);
    broadcastD3DQueueSize();
    for (const [code, room] of d3dPrivateRooms.entries()) {
      if (room.host === username) {
        d3dPrivateRooms.delete(code);
      }
    }
    const activeId = d3dUserMatch.get(username);
    if (activeId) {
      d3dUserMatch.delete(username);
      const rt = d3dMatches.get(activeId);
      if (rt && rt.state.status !== 'finished') {
        const opp = rt.state.playerOrder.find((n) => n !== username) || username;
        finishD3DMatch(
          rt,
          opp,
          reason || `🏳️ ${username} salió del Duelo 3D.`
        );
      }
      if (rt && rt.state.status === 'finished') {
        const stillIn = rt.state.playerOrder.some((n) => d3dUserMatch.get(n) === activeId);
        if (!stillIn) {
          clearD3DTimers(rt);
          d3dMatches.delete(activeId);
        }
      }
    }
  };

  const removeFromPublicQueue = (username: string) => {
    const idx = publicQueue.indexOf(username);
    if (idx !== -1) {
      publicQueue.splice(idx, 1);
      return true;
    }
    return false;
  };

  const broadcastQueueSize = () => {
    for (const qUser of publicQueue) {
      sendToUser(qUser, {
        type: 'pvp:queue_status',
        queued: true,
        queueSize: publicQueue.length,
      });
    }
  };

  const makeEventId = () =>
    `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const clearTurnTimer = (matchId: string) => {
    const t = turnTimers.get(matchId);
    if (t) {
      clearTimeout(t);
      turnTimers.delete(matchId);
    }
  };

  const clearMatchDisconnectTimers = (matchId: string) => {
    const prefix = `${matchId}:`;
    for (const [key, timer] of disconnectTimers.entries()) {
      if (key.startsWith(prefix)) {
        clearTimeout(timer);
        disconnectTimers.delete(key);
      }
    }
  };

  const broadcastPresence = () => {
    const list = Array.from(onlineUsers.values()).map((e) => ({
      username: e.seed.username,
      charId: e.seed.charId,
      stageName: e.seed.stageName,
      level: e.seed.level,
    }));
    for (const entry of onlineUsers.values()) {
      if (entry.ws.readyState === WebSocket.OPEN) {
        entry.ws.send(JSON.stringify({ type: 'pvp:presence', users: list }));
      }
    }
  };

  const broadcastMatch = (match: PvpMatchState) => {
    for (const uname of match.playerOrder) {
      sendToUser(uname, { type: 'pvp:match_state', match });
    }
  };

  const clearGuardExpireTimer = (matchId: string, username?: string) => {
    if (username) {
      const key = `${matchId}:${username}`;
      const gt = guardExpireTimers.get(key);
      if (gt) {
        clearTimeout(gt);
        guardExpireTimers.delete(key);
      }
      return;
    }
    const prefix = `${matchId}:`;
    for (const [k, gt] of guardExpireTimers.entries()) {
      if (k.startsWith(prefix)) {
        clearTimeout(gt);
        guardExpireTimers.delete(k);
      }
    }
    for (const k of rtActionCooldowns.keys()) {
      if (k.startsWith(prefix)) {
        rtActionCooldowns.delete(k);
      }
    }
  };

  const scheduleTurnTimer = (match: PvpMatchState) => {
    clearTurnTimer(match.id);
    if (match.status !== 'active' || match.clash || match.realtime) {
      match.turnEndsAt = undefined;
      return;
    }
    match.turnDurationMs = PVP_TURN_DURATION_MS;
    match.turnEndsAt = Date.now() + PVP_TURN_DURATION_MS;

    const scheduledTurn = match.turn;
    const scheduledRound = match.round;

    const timer = setTimeout(() => {
      turnTimers.delete(match.id);
      const current = matches.get(match.id);
      if (
        !current ||
        current.status !== 'active' ||
        current.clash ||
        current.realtime ||
        current.turn !== scheduledTurn ||
        current.round !== scheduledRound
      ) {
        return;
      }

      const timedOutUser = current.turn;
      const nextUser =
        current.playerOrder.find((n) => n !== timedOutUser) || timedOutUser;
      if (current.players[timedOutUser]) {
        current.players[timedOutUser].guarding = false;
      }
      current.lastEvent = {
        id: makeEventId(),
        actor: timedOutUser,
        target: nextUser,
        action: 'timeout',
        label: `⏱️ Tiempo agotado para ${timedOutUser}`,
      };
      current.log = [
        `⏱️ Tiempo agotado para ${timedOutUser}. ¡Turno de ${nextUser}!`,
        ...current.log.slice(0, 7),
      ];
      current.turn = nextUser;
      current.round += 1;
      scheduleTurnTimer(current);
      broadcastMatch(current);
    }, PVP_TURN_DURATION_MS + 120);

    turnTimers.set(match.id, timer);
  };

  const finishMatch = (
    match: PvpMatchState,
    winnerUsername: string,
    reason?: string,
    lastEvent?: PvpCombatEvent | null
  ) => {
    if (match.status === 'finished') return;
    const t = clashTimers.get(match.id);
    if (t) {
      clearTimeout(t);
      clashTimers.delete(match.id);
    }
    clearTurnTimer(match.id);
    clearMatchDisconnectTimers(match.id);
    clearGuardExpireTimer(match.id);
    recentSpecialByMatch.delete(match.id);
    match.clash = null;
    match.status = 'finished';
    match.winner = winnerUsername;
    match.turnEndsAt = undefined;
    if (lastEvent) {
      match.lastEvent = lastEvent;
    }
    if (reason) {
      match.log = [reason, ...match.log.slice(0, 7)];
    }

    const matchKind: PvpMatchKind = match.matchKind || 'private_room';
    const isPublicRandom = matchKind === 'public_random';

    const xpMap: Record<string, number> = {};
    const coinMap: Record<string, number> = {};
    const noticeMap: Record<string, string> = {};

    if (!match.rewardsGranted) {
      match.rewardsGranted = true;
      const db = readPersistedState();
      for (const uname of match.playerOrder) {
        const won = uname === winnerUsername;
        const u = db?.users?.[uname];
        const dateKey =
          sanitizeDateKey(lastKnownSeeds.get(uname)?.localDateKey) ||
          getLocalServerDateKey();

        let xpEarned = 0;
        let coinsEarned = 0;
        let xpCapReached = false;
        let dailyXpEarned = 0;
        let notice: string | undefined;

        if (isPublicRandom) {
          const baseXp = won ? 80 : 35;
          const prevXpTracker = u?.pvpDailyXp;
          const prevXpToday =
            prevXpTracker && prevXpTracker.dateKey === dateKey
              ? Math.max(0, Number(prevXpTracker.xpEarned || 0))
              : 0;
          const remainingXp = Math.max(0, DAILY_PVP_XP_CAP - prevXpToday);
          xpEarned = Math.min(baseXp, remainingXp);
          dailyXpEarned = prevXpToday + xpEarned;
          xpCapReached = dailyXpEarned >= DAILY_PVP_XP_CAP;

          if (xpEarned === 0) {
            notice = `Tope diario de XP en PvP alcanzado (${DAILY_PVP_XP_CAP}/${DAILY_PVP_XP_CAP} XP hoy). Puedes seguir peleando sin límite, pero ganarás 0 XP hasta mañana.`;
          } else if (xpCapReached) {
            notice = `Alcanzaste el tope diario de XP PvP (${DAILY_PVP_XP_CAP}/${DAILY_PVP_XP_CAP} XP hoy). Próximos duelos hoy darán 0 XP.`;
          }

          const baseCoins = won ? 12 : 4;
          const prevCoinTracker = u?.pvpDailyCoinTracker;
          const prevCoinsToday =
            prevCoinTracker && prevCoinTracker.dateKey === dateKey
              ? Math.max(0, Number(prevCoinTracker.coinsEarned || 0))
              : 0;
          const remainingCoins = Math.max(0, DAILY_PVP_COIN_CAP - prevCoinsToday);
          coinsEarned = Math.min(baseCoins, remainingCoins);

          if (u) {
            u.pvpDailyXp = { dateKey, xpEarned: dailyXpEarned };
            u.pvpDailyCoinTracker = {
              dateKey,
              coinsEarned: prevCoinsToday + coinsEarned,
            };
          }
        } else {
          xpEarned = 0;
          coinsEarned = 0;
          notice =
            matchKind === 'friend_duel'
              ? 'Duelo con amigos / revancha: 0 monedas y 0 XP (protección anti-farmeo). Busca en Arena Pública para obtener recompensas.'
              : 'Sala privada: 0 monedas y 0 XP (protección anti-farmeo). Busca en Arena Pública para obtener recompensas.';
        }

        xpMap[uname] = xpEarned;
        coinMap[uname] = coinsEarned;
        if (notice) {
          noticeMap[uname] = notice;
        }

        let totalXp: number | undefined;
        let totalCoins: number | undefined;
        let pvpWins: number | undefined;
        let pvpLosses: number | undefined;

        if (u) {
          u.xp = Number(u.xp || 0) + xpEarned;
          u.coins = Math.max(0, Number(u.coins || 0)) + coinsEarned;
          u.pvpWins = Number(u.pvpWins || 0) + (won ? 1 : 0);
          u.pvpLosses = Number(u.pvpLosses || 0) + (won ? 0 : 1);
          totalXp = u.xp;
          totalCoins = u.coins;
          pvpWins = u.pvpWins;
          pvpLosses = u.pvpLosses;
        }
        sendToUser(uname, {
          type: 'pvp:reward',
          matchId: match.id,
          matchKind,
          won,
          xpEarned,
          coinsEarned,
          xpCapReached,
          dailyXpEarned,
          dailyXpCap: DAILY_PVP_XP_CAP,
          notice,
          totalXp,
          totalCoins,
          pvpWins,
          pvpLosses,
          pvpDailyXp: u?.pvpDailyXp,
        });
      }
      if (db) {
        try {
          writePersistedState(db);
        } catch {
          // ignore disk errors
        }
      }
    } else {
      for (const uname of match.playerOrder) {
        xpMap[uname] = match.xpRewards?.[uname] ?? 0;
        coinMap[uname] = match.coinRewards?.[uname] ?? 0;
      }
    }

    match.xpRewards = xpMap;
    match.coinRewards = coinMap;
    if (Object.keys(noticeMap).length > 0) {
      match.xpCapNotices = noticeMap;
    }
    broadcastMatch(match);
  };

  const startMatch = (
    p1Seed: FighterSeed,
    p2Seed: FighterSeed,
    matchKind: PvpMatchKind = 'private_room'
  ) => {
    removeFromPublicQueue(p1Seed.username);
    removeFromPublicQueue(p2Seed.username);
    sendToUser(p1Seed.username, {
      type: 'pvp:queue_status',
      queued: false,
      queueSize: publicQueue.length,
    });
    sendToUser(p2Seed.username, {
      type: 'pvp:queue_status',
      queued: false,
      queueSize: publicQueue.length,
    });
    broadcastQueueSize();

    // End any stale match references for these players
    for (const [mId, m] of matches.entries()) {
      if (
        m.status === 'active' &&
        (m.playerOrder.includes(p1Seed.username) ||
          m.playerOrder.includes(p2Seed.username))
      ) {
        finishMatch(
          m,
          m.playerOrder[0],
          'Combate cerrado por inicio de nueva partida.'
        );
        matches.delete(mId);
      }
    }

    const p1 = buildFighterState(p1Seed);
    const p2 = buildFighterState(p2Seed);
    const p1Moveset = getCharacterPhaseMoveset(p1.charId, p1.level, p1.stageName);
    const p2Moveset = getCharacterPhaseMoveset(p2.charId, p2.level, p2.stageName);
    const id = `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const modeBanner =
      matchKind === 'public_random'
        ? '⚔️ ¡ARENA PÚBLICA!'
        : '⚔️ ¡DUELO PRIVADO / AMISTOSO! (0 monedas · 0 XP)';
    const match: PvpMatchState = {
      id,
      matchKind,
      startedAt: Date.now(),
      floorSeed: Math.floor(Math.random() * 1_000_000_000),
      status: 'active',
      turn: p1.username,
      turnEndsAt: Date.now() + PVP_TURN_DURATION_MS,
      turnDurationMs: PVP_TURN_DURATION_MS,
      round: 1,
      winner: null,
      players: {
        [p1.username]: p1,
        [p2.username]: p2,
      },
      playerOrder: [p1.username, p2.username],
      playerStatus: {
        [p1.username]: { connected: onlineUsers.has(p1.username), reconnectingUntil: null },
        [p2.username]: { connected: onlineUsers.has(p2.username), reconnectingUntil: null },
      },
      clash: null,
      lastEvent: null,
      lastEmote: null,
      damageDealt: {
        [p1.username]: 0,
        [p2.username]: 0,
      },
      rematchRequestedBy: [],
      log: [
        `${modeBanner} ${p1.username} (${p1.stageName} · ${p1Moveset.energy.name}) vs ${p2.username} (${p2.stageName} · ${p2Moveset.energy.name}). ¡Turno inicial de ${p1.username}!`,
      ],
    };
    matches.set(id, match);
    scheduleTurnTimer(match);
    broadcastMatch(match);
  };

  const resolveClash = (match: PvpMatchState) => {
    if (match.status !== 'active' || !match.clash) return;
    const t = clashTimers.get(match.id);
    if (t) {
      clearTimeout(t);
      clashTimers.delete(match.id);
    }

    const initiatorName = match.clash.initiator;
    const defenderName = match.playerOrder.find((n) => n !== initiatorName) || initiatorName;
    const initiator = match.players[initiatorName];
    const defender = match.players[defenderName];
    const initTaps = match.clash.taps[initiatorName] || 0;
    const defTaps = match.clash.taps[defenderName] || 0;

    match.clash = null;
    match.damageDealt = match.damageDealt || { [initiatorName]: 0, [defenderName]: 0 };

    const initiatorMoveset = getCharacterPhaseMoveset(
      initiator.charId,
      initiator.level,
      initiator.stageName
    );
    const defenderMoveset = getCharacterPhaseMoveset(
      defender.charId,
      defender.level,
      defender.stageName
    );

    if (initTaps >= defTaps) {
      const ultMult =
        1 + Math.min(15, Math.max(0, Number(initiator.ultBoostPct || 0))) / 100;
      const dmg = Math.round(
        initiator.baseAtk * (initTaps > defTaps ? 2.25 : 1.75) * ultMult
      );
      const wasBlocked = defender.guarding;
      const actualDmg = wasBlocked ? Math.round(dmg * 0.6) : dmg;
      defender.hp = Math.max(0, defender.hp - actualDmg);
      defender.guarding = false;
      match.damageDealt[initiatorName] =
        (match.damageDealt[initiatorName] || 0) + actualDmg;

      const ev: PvpCombatEvent = {
        id: makeEventId(),
        actor: initiator.username,
        target: defender.username,
        action: 'clash_win',
        damage: actualDmg,
        blocked: wasBlocked,
        skillName: initiatorMoveset.ultimate.name,
        auraColor: initiator.auraColor || initiatorMoveset.accentColor,
        label: `🔥 ¡${initiatorMoveset.ultimate.name} de ${initiator.username}! -${actualDmg} HP`,
      };
      match.lastEvent = ev;
      match.log = [
        `🔥 ¡${initiator.username} domina el ${initiatorMoveset.energy.clashLabel} (${initTaps} vs ${defTaps}) con ${initiatorMoveset.ultimate.name} e inflige -${actualDmg} HP a ${defender.username}!`,
        ...match.log.slice(0, 7),
      ];
      if (defender.hp <= 0) {
        finishMatch(
          match,
          initiator.username,
          `🏆 ¡REMATE DEFINITIVO! ${initiator.username} derrota a ${defender.username} con ${initiatorMoveset.ultimate.name}!`,
          ev
        );
        return;
      }
    } else {
      const reflect = Math.round(defender.baseAtk * 1.1);
      initiator.hp = Math.max(0, initiator.hp - reflect);
      defender.guarding = false;
      match.damageDealt[defenderName] =
        (match.damageDealt[defenderName] || 0) + reflect;

      const ev: PvpCombatEvent = {
        id: makeEventId(),
        actor: defender.username,
        target: initiator.username,
        action: 'clash_reflect',
        damage: reflect,
        skillName: defenderMoveset.guard.name,
        auraColor: defender.auraColor || defenderMoveset.accentColor,
        label: `🛡️ ¡${defenderMoveset.guard.name} de ${defender.username}! -${reflect} HP`,
      };
      match.lastEvent = ev;
      match.log = [
        `🛡️ ¡${defender.username} resiste con ${defenderMoveset.guard.name} (${defTaps} vs ${initTaps} toques) y devuelve -${reflect} HP!`,
        ...match.log.slice(0, 7),
      ];
      if (initiator.hp <= 0) {
        finishMatch(
          match,
          defender.username,
          `🏆 ¡REMONTADA ÉPICA! ${defender.username} desvía el ${initiatorMoveset.energy.clashLabel} y sella la victoria!`,
          ev
        );
        return;
      }
    }

    match.turn = defenderName;
    match.round += 1;
    if (!match.realtime) {
      scheduleTurnTimer(match);
    } else {
      clearTurnTimer(match.id);
      match.turnEndsAt = undefined;
    }
    broadcastMatch(match);
  };

  const aliveSockets = new Map<WebSocket, boolean>();
  const wsHeartbeatTimer = setInterval(() => {
    for (const client of wss.clients) {
      if (aliveSockets.get(client) === false) {
        client.terminate();
        continue;
      }
      aliveSockets.set(client, false);
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.ping();
        } catch {
          // ignore broken socket
        }
      }
    }
  }, 25000);
  wss.on('close', () => clearInterval(wsHeartbeatTimer));

  wss.on('connection', (ws: WebSocket) => {
    aliveSockets.set(ws, true);
    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      const currentUsername = socketToUser.get(ws);

      if (type === 'pvp:auth') {
        let verified = socketVerifiedUser.get(ws) || null;
        if (!verified && typeof msg.token === 'string' && msg.token.trim()) {
          const db = readPersistedState();
          verified = verifyWsToken(msg.token.trim(), db);
          if (verified) {
            socketVerifiedUser.set(ws, verified);
          }
        }
        if (!verified) {
          ws.send(
            JSON.stringify({
              type: 'pvp:error',
              code: 'AUTH_REQUIRED',
              message: 'Debes iniciar sesión en tu cuenta para conectarte al PvP.',
            })
          );
          return;
        }
        const username = verified;
        const incomingCosmetics =
          msg.cosmetics && typeof msg.cosmetics === 'object'
            ? (msg.cosmetics as PvpCosmeticLoadout)
            : undefined;
        const seed: FighterSeed = {
          username,
          charId: String(msg.charId || 'goku'),
          stageName: String(msg.stageName || 'Guerrero Base'),
          level: Number(msg.level || 1),
          workoutsDone: Number(msg.workoutsDone || 0),
          prsCount: Number(msg.prsCount || 0),
          cosmetics: incomingCosmetics,
          localDateKey: sanitizeDateKey(msg.localDateKey) || undefined,
        };
        const prev = onlineUsers.get(username);
        if (prev && prev.ws !== ws) {
          socketToUser.delete(prev.ws);
        }
        onlineUsers.set(username, { ws, seed });
        lastKnownSeeds.set(username, seed);
        socketToUser.set(ws, username);
        sendToUser(username, { type: 'pvp:authenticated', username });
        broadcastPresence();

        // Recover active match if player reconnected within grace period
        let hasActiveMatch = false;
        const clientActiveMatchId =
          typeof msg.activeMatchId === 'string' && msg.activeMatchId.trim()
            ? msg.activeMatchId.trim()
            : null;
        for (const m of matches.values()) {
          if (m.playerOrder.includes(username) && m.status === 'active') {
            hasActiveMatch = true;
            const dKey = `${m.id}:${username}`;
            const dTimer = disconnectTimers.get(dKey);
            if (dTimer) {
              clearTimeout(dTimer);
              disconnectTimers.delete(dKey);
            }
            const prevConnected = m.playerStatus?.[username]?.connected;
            m.playerStatus = {
              ...(m.playerStatus || {}),
              [username]: { connected: true, reconnectingUntil: null },
            };
            if (prevConnected === false) {
              m.log = [`✅ ¡${username} se reconectó al combate!`, ...m.log.slice(0, 7)];
              broadcastMatch(m);
            } else {
              sendToUser(username, { type: 'pvp:match_state', match: m });
            }
          } else if (
            clientActiveMatchId &&
            m.id === clientActiveMatchId &&
            m.status === 'finished' &&
            m.playerOrder.includes(username)
          ) {
            hasActiveMatch = true;
            sendToUser(username, { type: 'pvp:match_state', match: m });
          }
        }

        // If client still displays an active match ID that no longer exists (e.g. server restarted)
        if (!hasActiveMatch && clientActiveMatchId && !matches.has(clientActiveMatchId)) {
          sendToUser(username, {
            type: 'pvp:match_lost',
            matchId: clientActiveMatchId,
            message: 'El servidor se reinició y finalizó la partida anterior.',
          });
        }

        // Restore private room if host reconnected within 30s grace window
        for (const r of rooms.values()) {
          if (r.hostUsername === username) {
            const rt = roomGraceTimers.get(r.code);
            if (rt) {
              clearTimeout(rt);
              roomGraceTimers.delete(r.code);
            }
            r.hostDisconnectedAt = null;
            if (!hasActiveMatch) {
              sendToUser(username, { type: 'pvp:room_created', code: r.code });
            }
          }
        }

        // Resend pending invites
        for (const inv of pendingInvites.values()) {
          if (inv.toUsername === username) {
            sendToUser(username, { type: 'pvp:invite', invite: inv });
          }
        }
        // Sync King of the Room membership if user reconnected within grace window
        for (const rt of kothRooms.values()) {
          if (rt.state.members[username]) {
            clearKothDisconnectTimer(rt.state.roomId, username);
            rt.state.members[username].connected = true;
            rt.state.members[username].reconnectingUntil = null;
            rt.state.members[username].charId = seed.charId;
            rt.state.members[username].stageName = seed.stageName;
            rt.state.members[username].level = seed.level;
            broadcastKothState(rt);
          }
        }
        return;
      }

      if (!currentUsername) return;
      const meEntry = onlineUsers.get(currentUsername);
      if (!meEntry) return;

      if (type === 'pvp:challenge') {
        const toUsername = String(msg.toUsername || '').trim();
        if (!toUsername || toUsername === currentUsername) return;
        const target = onlineUsers.get(toUsername);
        if (!target) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `${toUsername} no está conectado en este momento. Comparte una Sala PvP para invitarlo.`,
          });
          return;
        }
        const invId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const invite: PendingInvite = {
          id: invId,
          fromUsername: currentUsername,
          fromCharId: meEntry.seed.charId,
          fromLevel: meEntry.seed.level,
          toUsername,
          createdAt: Date.now(),
        };
        pendingInvites.set(invId, invite);
        sendToUser(toUsername, { type: 'pvp:invite', invite });
        sendToUser(currentUsername, {
          type: 'pvp:invite_sent',
          toUsername,
        });
        return;
      }

      if (type === 'pvp:accept') {
        const inviteId = String(msg.inviteId || '');
        const inv = pendingInvites.get(inviteId);
        if (!inv || inv.toUsername !== currentUsername) return;
        pendingInvites.delete(inviteId);
        const challenger = onlineUsers.get(inv.fromUsername);
        if (!challenger) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `${inv.fromUsername} se desconectó antes de iniciar el duelo.`,
          });
          return;
        }
        startMatch(challenger.seed, meEntry.seed, 'friend_duel');
        return;
      }

      if (type === 'pvp:decline') {
        const inviteId = String(msg.inviteId || '');
        const inv = pendingInvites.get(inviteId);
        if (!inv || inv.toUsername !== currentUsername) return;
        pendingInvites.delete(inviteId);
        sendToUser(inv.fromUsername, {
          type: 'pvp:invite_declined',
          byUsername: currentUsername,
        });
        return;
      }

      if (type === 'pvp:create_room') {
        // Clear existing room hosted by this user
        for (const [c, r] of rooms.entries()) {
          if (r.hostUsername === currentUsername) {
            const rt = roomGraceTimers.get(c);
            if (rt) {
              clearTimeout(rt);
              roomGraceTimers.delete(c);
            }
            rooms.delete(c);
          }
        }
        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 5; i++) {
          code += alphabet[Math.floor(Math.random() * alphabet.length)];
        }
        rooms.set(code, {
          code,
          hostUsername: currentUsername,
          createdAt: Date.now(),
          hostDisconnectedAt: null,
        });
        sendToUser(currentUsername, { type: 'pvp:room_created', code });
        return;
      }

      if (type === 'pvp:leave_room') {
        for (const [c, r] of rooms.entries()) {
          if (r.hostUsername === currentUsername) {
            const rt = roomGraceTimers.get(c);
            if (rt) {
              clearTimeout(rt);
              roomGraceTimers.delete(c);
            }
            rooms.delete(c);
          }
        }
        sendToUser(currentUsername, { type: 'pvp:room_closed' });
        return;
      }

      if (type === 'pvp:join_room') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `No existe ninguna Sala PvP activa con el código "${code}".`,
          });
          return;
        }
        if (room.hostUsername === currentUsername) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: 'Ya eres el anfitrión de esa sala. Comparte el código con tu amigo.',
          });
          return;
        }
        const host = onlineUsers.get(room.hostUsername);
        if (!host) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: room.hostDisconnectedAt
              ? `${room.hostUsername} está reconectándose. Intenta entrar en unos segundos.`
              : 'El anfitrión se desconectó. Pídele que cree otra sala.',
          });
          return;
        }
        const rt = roomGraceTimers.get(code);
        if (rt) {
          clearTimeout(rt);
          roomGraceTimers.delete(code);
        }
        rooms.delete(code);
        startMatch(host.seed, meEntry.seed, 'private_room');
        return;
      }

      if (type === 'pvp:queue_join') {
        const inActiveMatch = Array.from(matches.values()).some(
          (m) => m.status === 'active' && m.playerOrder.includes(currentUsername)
        );
        if (inActiveMatch) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: 'Ya tienes un combate PvP activo.',
          });
          return;
        }
        if (publicQueue.includes(currentUsername)) {
          sendToUser(currentUsername, {
            type: 'pvp:queue_status',
            queued: true,
            queueSize: publicQueue.length,
          });
          return;
        }

        const db = readPersistedState();
        const myFriends = new Set(
          (db.users?.[currentUsername]?.friends || []).map((f) => String(f).toLowerCase())
        );

        let opponentName: string | null = null;
        for (const candidate of publicQueue) {
          if (candidate === currentUsername) continue;
          if (!onlineUsers.has(candidate)) continue;
          const candidateBusy = Array.from(matches.values()).some(
            (m) => m.status === 'active' && m.playerOrder.includes(candidate)
          );
          if (candidateBusy) continue;
          const candidateFriends = new Set(
            (db.users?.[candidate]?.friends || []).map((f) => String(f).toLowerCase())
          );
          if (
            myFriends.has(candidate.toLowerCase()) ||
            candidateFriends.has(currentUsername.toLowerCase())
          ) {
            continue;
          }
          opponentName = candidate;
          break;
        }

        if (opponentName) {
          const opponentEntry = onlineUsers.get(opponentName);
          if (opponentEntry) {
            removeFromPublicQueue(opponentName);
            removeFromPublicQueue(currentUsername);
            for (const [c, r] of rooms.entries()) {
              if (r.hostUsername === currentUsername || r.hostUsername === opponentName) {
                const rt = roomGraceTimers.get(c);
                if (rt) {
                  clearTimeout(rt);
                  roomGraceTimers.delete(c);
                }
                rooms.delete(c);
              }
            }
            startMatch(opponentEntry.seed, meEntry.seed, 'public_random');
            return;
          }
        }

        publicQueue.push(currentUsername);
        sendToUser(currentUsername, {
          type: 'pvp:queue_status',
          queued: true,
          queueSize: publicQueue.length,
        });
        broadcastQueueSize();
        return;
      }

      if (type === 'pvp:queue_leave') {
        if (removeFromPublicQueue(currentUsername)) {
          broadcastQueueSize();
        }
        sendToUser(currentUsername, {
          type: 'pvp:queue_status',
          queued: false,
          queueSize: publicQueue.length,
        });
        return;
      }

      if (type === 'pvp:emote') {
        const matchId = String(msg.matchId || '');
        const emoteId = String(msg.emoteId || '');
        const match = matches.get(matchId);
        if (!match || !match.playerOrder.includes(currentUsername)) return;
        const item = getShopItemById(emoteId);
        if (!item || item.category !== 'pvp_emote' || !item.emoteSoundKey) return;

        const db = readPersistedState();
        const dbUser = db.users?.[currentUsername];
        const ownsInDb =
          Array.isArray(dbUser?.inventory) &&
          dbUser.inventory.some((e) => e.itemId === emoteId && Number(e.quantity || 0) > 0);
        const ownsInSeed =
          Array.isArray(meEntry.seed.cosmetics?.ownedEmotes) &&
          meEntry.seed.cosmetics.ownedEmotes.includes(emoteId);
        if (!ownsInDb && !ownsInSeed) return;

        const ev: PvpEmoteEvent = {
          id: makeEventId(),
          sender: currentUsername,
          emoteId,
          label: item.name.replace(/^Emote PvP:\s*/i, ''),
          icon: item.icon,
          phrase: item.emotePhrase || item.name,
          soundKey: item.emoteSoundKey,
          ts: Date.now(),
        };
        match.lastEmote = ev;
        for (const uname of match.playerOrder) {
          sendToUser(uname, {
            type: 'pvp:emote',
            matchId: match.id,
            event: ev,
          });
        }
        return;
      }

      if (type === 'pvp:action') {
        const matchId = String(msg.matchId || '');
        const action = String(msg.action || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active') return;
        if (match.clash || match.turn !== currentUsername) return;

        const attacker = match.players[currentUsername];
        const opponentName = match.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        const defender = match.players[opponentName];
        if (!attacker || !defender) return;

        match.damageDealt = match.damageDealt || {
          [attacker.username]: 0,
          [defender.username]: 0,
        };
        const attackerMoveset = getCharacterPhaseMoveset(
          attacker.charId,
          attacker.level,
          attacker.stageName
        );
        const accentColor = attacker.auraColor || attackerMoveset.accentColor;
        const attackerEnergy = attackerMoveset.energy;

        if (action === 'strike') {
          const isCrit = Math.random() < attacker.critChance;
          const rawDmg = Math.round(
            attacker.baseAtk * (0.75 + Math.random() * 0.2) * (isCrit ? 1.4 : 1)
          );
          const wasGuarding = defender.guarding;
          const guardMult = wasGuarding ? 0.35 : 1;
          const dmg = Math.max(4, Math.round(rawDmg * guardMult));
          defender.hp = Math.max(0, defender.hp - dmg);
          attacker.aura = Math.min(100, attacker.aura + 30);
          match.damageDealt[attacker.username] =
            (match.damageDealt[attacker.username] || 0) + dmg;

          let logLine = isCrit
            ? `⚡ ¡CRÍTICO con ${attackerMoveset.physical.name} de ${attacker.username}! -${dmg} HP (+30% ${attackerEnergy.shortName}).`
            : `👊 ${attacker.username} ejecutó ${attackerMoveset.physical.name} (-${dmg} HP, +30% ${attackerEnergy.shortName}).`;
          let evLabel = isCrit
            ? `⚡ ¡CRÍTICO · ${attackerMoveset.physical.name}! -${dmg} HP (+30% ${attackerEnergy.shortName})`
            : `👊 ${attackerMoveset.physical.name}: -${dmg} HP (+30% ${attackerEnergy.shortName})`;

          if (wasGuarding) {
            const counter = Math.round(defender.baseAtk * 0.42);
            attacker.hp = Math.max(0, attacker.hp - counter);
            match.damageDealt[defender.username] =
              (match.damageDealt[defender.username] || 0) + counter;
            defender.guarding = false;
            logLine = `🛡️ ${defender.username} bloqueó ${attackerMoveset.physical.name} (-${dmg} HP) y contraatacó por -${counter} HP.`;
            evLabel = `🛡️ Bloqueo (-${dmg} HP) · Contraataque -${counter} HP`;
          }
          attacker.guarding = false;
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'strike',
            damage: dmg,
            auraGain: 30,
            crit: isCrit,
            blocked: wasGuarding,
            skillName: attackerMoveset.physical.name,
            auraColor: accentColor,
            label: evLabel,
          };
          match.lastEvent = ev;
          match.log = [logLine, ...match.log.slice(0, 7)];

          if (defender.hp <= 0) {
            finishMatch(
              match,
              attacker.username,
              `🏆 ¡REMATE FINAL! ${attacker.username} derriba a ${defender.username} con ${attackerMoveset.physical.name} (-${dmg} HP).`,
              ev
            );
            return;
          }
          if (attacker.hp <= 0) {
            finishMatch(
              match,
              defender.username,
              `🏆 ¡CONTRAATAQUE LETAL! ${defender.username} frena la ofensiva y gana el duelo!`,
              ev
            );
            return;
          }
          match.turn = opponentName;
          match.round += 1;
          scheduleTurnTimer(match);
          broadcastMatch(match);
          return;
        }

        if (action === 'special') {
          if (attacker.aura < 40) return;
          attacker.aura = Math.max(0, attacker.aura - 40);
          const isCrit = Math.random() < Math.min(0.55, attacker.critChance + 0.08);
          const rawDmg = Math.round(
            attacker.baseAtk * (1.3 + Math.random() * 0.22) * (isCrit ? 1.45 : 1)
          );
          const wasGuarding = defender.guarding;
          const dmg = Math.max(6, Math.round(rawDmg * (wasGuarding ? 0.65 : 1)));
          defender.hp = Math.max(0, defender.hp - dmg);
          defender.guarding = false;
          attacker.guarding = false;
          match.damageDealt[attacker.username] =
            (match.damageDealt[attacker.username] || 0) + dmg;

          const skillName = attackerMoveset.special.name;
          const evLabel = isCrit
            ? `✨ ¡CRÍTICO · ${skillName}! -${dmg} HP (-40% ${attackerEnergy.shortName})`
            : wasGuarding
            ? `✨ ¡${skillName} atravesó la guardia! -${dmg} HP`
            : `✨ ${skillName}: -${dmg} HP (-40% ${attackerEnergy.shortName})`;
          const logLine = `✨ ¡${attacker.username} desata ${skillName}${
            isCrit ? ' con IMPACTO CRÍTICO' : ''
          }! ${wasGuarding ? 'Rompe la guardia de' : 'Alcanza de lleno a'} ${defender.username} (-${dmg} HP, -40% ${attackerEnergy.shortName}).`;

          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'special',
            damage: dmg,
            crit: isCrit,
            blocked: wasGuarding,
            skillName,
            auraColor: accentColor,
            label: evLabel,
          };
          match.lastEvent = ev;
          match.log = [logLine, ...match.log.slice(0, 7)];

          if (defender.hp <= 0) {
            finishMatch(
              match,
              attacker.username,
              `🏆 ¡REMATE DEFINITIVO! ${attacker.username} sella la victoria sobre ${defender.username} con ${skillName} (-${dmg} HP).`,
              ev
            );
            return;
          }
          match.turn = opponentName;
          match.round += 1;
          scheduleTurnTimer(match);
          broadcastMatch(match);
          return;
        }

        if (action === 'guard') {
          const heal = Math.round(attacker.maxHp * 0.08);
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.aura = Math.min(100, attacker.aura + 20);
          attacker.guarding = true;
          const guardName = attackerMoveset.guard.name;
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'guard',
            heal,
            auraGain: 20,
            skillName: guardName,
            auraColor: accentColor,
            label: `🛡️ ${guardName}: ${attackerEnergy.chargeLabel} (+${heal} HP · +20% ${attackerEnergy.shortName})`,
          };
          match.lastEvent = ev;
          match.log = [
            `🛡️ ¡${attacker.username} alza ${guardName}! ${attackerEnergy.chargeLabel}: +${heal} HP y +20% ${attackerEnergy.shortName}.`,
            ...match.log.slice(0, 7),
          ];
          match.turn = opponentName;
          match.round += 1;
          scheduleTurnTimer(match);
          broadcastMatch(match);
          return;
        }

        if (action === 'ultimate') {
          if (attacker.aura < 100) return;
          clearTurnTimer(match.id);
          match.turnEndsAt = undefined;
          attacker.aura = 0;
          attacker.guarding = false;
          const ultName = attackerMoveset.ultimate.name;
          match.lastEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'ultimate',
            skillName: ultName,
            auraColor: accentColor,
            label: `🔥 ¡${attacker.username} lanzó ${ultName}!`,
          };
          match.clash = {
            initiator: attacker.username,
            endsAt: Date.now() + 3500,
            taps: {
              [attacker.username]: 1,
              [defender.username]: 0,
            },
          };
          match.log = [
            `🔥 ¡MOMENTO DECISIVO! ${attacker.username} libera ${ultName} (${attacker.stageName}). ¡Toquen rápido para dominar el ${attackerEnergy.clashLabel}!`,
            ...match.log.slice(0, 7),
          ];
          broadcastMatch(match);
          const timer = setTimeout(() => resolveClash(match), 3550);
          clashTimers.set(match.id, timer);
          return;
        }
      }

      if (type === 'pvp:rt_mode') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active') return;
        if (!match.playerOrder.includes(currentUsername)) return;
        const nextRealtime = Boolean(msg.realtime);
        if (match.realtime !== nextRealtime) {
          match.realtime = nextRealtime;
          if (nextRealtime) {
            clearTurnTimer(match.id);
            match.turnEndsAt = undefined;
          } else {
            scheduleTurnTimer(match);
          }
          broadcastMatch(match);
        }
        return;
      }

      if (type === 'pvp:rt_pose') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active') return;
        if (!match.playerOrder.includes(currentUsername)) return;
        const opponentName = match.playerOrder.find((n) => n !== currentUsername);
        if (!opponentName) return;

        const rawX = Number(msg.x);
        const rawZ = Number(msg.z);
        const rawYaw = Number(msg.yaw);
        const rawFallY = Number(msg.fallY);
        const clampX = Number.isFinite(rawX) ? Math.max(-6.8, Math.min(6.8, rawX)) : 0;
        const clampZ = Number.isFinite(rawZ) ? Math.max(-7.2, Math.min(7.2, rawZ)) : 0;
        const safeYaw = Number.isFinite(rawYaw) ? rawYaw : 0;
        const safeFallY = Number.isFinite(rawFallY)
          ? Math.max(-16, Math.min(4, rawFallY))
          : 0;

        sendToUser(opponentName, {
          type: 'pvp:rt_pose',
          matchId: match.id,
          pose: {
            username: currentUsername,
            x: clampX,
            z: clampZ,
            yaw: safeYaw,
            moving: Boolean(msg.moving),
            dashing: Boolean(msg.dashing),
            chargingKi: Boolean(msg.chargingKi),
            guarding: Boolean(match.players[currentUsername]?.guarding),
            falling: Boolean(msg.falling),
            fallY: safeFallY,
            ts: Date.now(),
          },
        });
        return;
      }

      if (type === 'pvp:rt_action') {
        const matchId = String(msg.matchId || '');
        const action = String(msg.action || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active' || match.clash) return;
        if (!match.playerOrder.includes(currentUsername)) return;

        const attacker = match.players[currentUsername];
        const opponentName = match.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        const defender = match.players[opponentName];
        if (!attacker || !defender) return;

        if (!match.realtime) {
          match.realtime = true;
          clearTurnTimer(match.id);
          match.turnEndsAt = undefined;
        }

        const cooldownByAction: Record<string, number> = {
          charge_ki: 220,
          dash: 800,
          strike: 400,
          special: 900,
          guard: 1050,
          ultimate: 1300,
        };
        const minCooldown = cooldownByAction[action];
        if (!minCooldown) return;

        const nowTs = Date.now();
        const cdKey = `${match.id}:${currentUsername}:${action}`;
        const prevTs = rtActionCooldowns.get(cdKey) || 0;
        if (nowTs - prevTs < minCooldown) return;
        rtActionCooldowns.set(cdKey, nowTs);

        match.damageDealt = match.damageDealt || {
          [attacker.username]: 0,
          [defender.username]: 0,
        };
        const attackerMoveset = getCharacterPhaseMoveset(
          attacker.charId,
          attacker.level,
          attacker.stageName
        );
        const accentColor = attacker.auraColor || attackerMoveset.accentColor;
        const attackerEnergy = attackerMoveset.energy;

        if (action === 'charge_ki') {
          clearGuardExpireTimer(match.id, attacker.username);
          attacker.guarding = false;
          const prevAura = attacker.aura;
          attacker.aura = Math.min(100, attacker.aura + 9);
          const gained = attacker.aura - prevAura;
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'charge_ki',
            auraGain: gained,
            skillName: `Cargar ${attackerEnergy.shortName}`,
            auraColor: accentColor,
            label: `⚡ ${attacker.username} carga ${attackerEnergy.shortName} (${attacker.aura}%)`,
          };
          match.lastEvent = ev;
          if (prevAura < 100 && attacker.aura >= 100) {
            match.log = [
              `🔥 ¡${attacker.username} cargó su ${attackerEnergy.shortName} al 100%! Definitiva lista.`,
              ...match.log.slice(0, 7),
            ];
          }
          broadcastMatch(match);
          return;
        }

        if (action === 'dash') {
          clearGuardExpireTimer(match.id, attacker.username);
          attacker.guarding = false;
          attacker.aura = Math.min(100, attacker.aura + 5);
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'dash',
            auraGain: 5,
            skillName: 'Dash Táctico',
            auraColor: accentColor,
            label: `💨 ${attacker.username} ejecuta Dash (+5% ${attackerEnergy.shortName})`,
          };
          match.lastEvent = ev;
          broadcastMatch(match);
          return;
        }

        if (action === 'strike') {
          clearGuardExpireTimer(match.id, attacker.username);
          attacker.guarding = false;
          const isCrit = Math.random() < attacker.critChance;
          const rawDmg = Math.round(
            attacker.baseAtk * (0.46 + Math.random() * 0.14) * (isCrit ? 1.38 : 1)
          );
          const wasGuarding = defender.guarding;
          const dmg = Math.max(3, Math.round(rawDmg * (wasGuarding ? 0.36 : 1)));
          defender.hp = Math.max(0, defender.hp - dmg);
          attacker.aura = Math.min(100, attacker.aura + 16);
          match.damageDealt[attacker.username] =
            (match.damageDealt[attacker.username] || 0) + dmg;
          match.round += 1;

          let logLine = isCrit
            ? `⚡ ¡CRÍTICO con ${attackerMoveset.physical.name} de ${attacker.username}! -${dmg} HP.`
            : `👊 ${attacker.username} impacta ${attackerMoveset.physical.name} (-${dmg} HP).`;
          let evLabel = isCrit
            ? `⚡ ¡CRÍTICO · ${attackerMoveset.physical.name}! -${dmg} HP`
            : `👊 ${attackerMoveset.physical.name}: -${dmg} HP (+16% ${attackerEnergy.shortName})`;

          if (wasGuarding) {
            const counter = Math.max(2, Math.round(defender.baseAtk * 0.24));
            attacker.hp = Math.max(0, attacker.hp - counter);
            match.damageDealt[defender.username] =
              (match.damageDealt[defender.username] || 0) + counter;
            clearGuardExpireTimer(match.id, defender.username);
            defender.guarding = false;
            logLine = `🛡️ ${defender.username} bloqueó ${attackerMoveset.physical.name} (-${dmg} HP) y contraatacó (-${counter} HP).`;
            evLabel = `🛡️ Bloqueo (-${dmg} HP) · Contra -${counter} HP`;
          }

          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'strike',
            damage: dmg,
            auraGain: 16,
            crit: isCrit,
            blocked: wasGuarding,
            skillName: attackerMoveset.physical.name,
            auraColor: accentColor,
            label: evLabel,
          };
          match.lastEvent = ev;
          match.log = [logLine, ...match.log.slice(0, 7)];

          if (defender.hp <= 0) {
            finishMatch(
              match,
              attacker.username,
              `🏆 ¡REMATE EN TIEMPO REAL! ${attacker.username} derriba a ${defender.username} con ${attackerMoveset.physical.name}!`,
              ev
            );
            return;
          }
          if (attacker.hp <= 0) {
            finishMatch(
              match,
              defender.username,
              `🏆 ¡CONTRAATAQUE LETAL! ${defender.username} frena la ofensiva y gana el choque!`,
              ev
            );
            return;
          }
          broadcastMatch(match);
          return;
        }

        if (action === 'special') {
          if (attacker.aura < 40) return;
          clearGuardExpireTimer(match.id, attacker.username);
          attacker.guarding = false;
          attacker.aura = Math.max(0, attacker.aura - 40);
          const skillName = attackerMoveset.special.name;

          // If opponent also fired a special/beam within the collision window, collide in a live Dimensional Clash!
          const recentSpec = recentSpecialByMatch.get(match.id);
          if (
            recentSpec &&
            recentSpec.actor !== attacker.username &&
            nowTs - recentSpec.ts <= 1100 &&
            attacker.hp > 0 &&
            defender.hp > 0
          ) {
            recentSpecialByMatch.delete(match.id);
            clearTurnTimer(match.id);
            clearGuardExpireTimer(match.id);
            match.turnEndsAt = undefined;
            defender.guarding = false;
            match.lastEvent = {
              id: makeEventId(),
              actor: attacker.username,
              target: defender.username,
              action: 'special',
              skillName,
              auraColor: accentColor,
              label: `⚡ ¡CHOQUE DIMENSIONAL! ${skillName} vs ${recentSpec.skillName}`,
            };
            match.clash = {
              initiator: attacker.username,
              endsAt: Date.now() + 3400,
              taps: {
                [attacker.username]: 1,
                [defender.username]: 1,
              },
              initiatorSkill: skillName,
              defenderSkill: recentSpec.skillName,
              clashKind: 'beam_clash',
            };
            match.log = [
              `⚡ ¡CHOQUE DIMENSIONAL! ${skillName} de ${attacker.username} colisiona contra ${recentSpec.skillName} de ${defender.username}! ¡Toca la pantalla para empujar!`,
              ...match.log.slice(0, 7),
            ];
            broadcastMatch(match);
            const timer = setTimeout(() => resolveClash(match), 3450);
            clashTimers.set(match.id, timer);
            return;
          }

          recentSpecialByMatch.set(match.id, {
            actor: attacker.username,
            skillName,
            ts: nowTs,
          });

          const isCrit = Math.random() < Math.min(0.55, attacker.critChance + 0.08);
          const rawDmg = Math.round(
            attacker.baseAtk * (0.95 + Math.random() * 0.2) * (isCrit ? 1.42 : 1)
          );
          const wasGuarding = defender.guarding;
          const dmg = Math.max(5, Math.round(rawDmg * (wasGuarding ? 0.65 : 1)));
          defender.hp = Math.max(0, defender.hp - dmg);
          clearGuardExpireTimer(match.id, defender.username);
          defender.guarding = false;
          match.damageDealt[attacker.username] =
            (match.damageDealt[attacker.username] || 0) + dmg;
          match.round += 1;

          const evLabel = isCrit
            ? `✨ ¡CRÍTICO · ${skillName}! -${dmg} HP (-40% ${attackerEnergy.shortName})`
            : wasGuarding
            ? `✨ ¡${skillName} atravesó la guardia! -${dmg} HP`
            : `✨ ${skillName}: -${dmg} HP (-40% ${attackerEnergy.shortName})`;
          const logLine = `✨ ¡${attacker.username} lanza ${skillName}! Alcanza a ${defender.username} (-${dmg} HP).`;

          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'special',
            damage: dmg,
            crit: isCrit,
            blocked: wasGuarding,
            skillName,
            auraColor: accentColor,
            label: evLabel,
          };
          match.lastEvent = ev;
          match.log = [logLine, ...match.log.slice(0, 7)];

          if (defender.hp <= 0) {
            finishMatch(
              match,
              attacker.username,
              `🏆 ¡REMATE DEFINITIVO! ${attacker.username} vence a ${defender.username} con ${skillName}!`,
              ev
            );
            return;
          }
          broadcastMatch(match);
          return;
        }

        if (action === 'guard') {
          const heal = Math.max(2, Math.round(attacker.maxHp * 0.05));
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.aura = Math.min(100, attacker.aura + 12);
          attacker.guarding = true;
          clearGuardExpireTimer(match.id, attacker.username);
          const guardKey = `${match.id}:${attacker.username}`;
          guardExpireTimers.set(
            guardKey,
            setTimeout(() => {
              guardExpireTimers.delete(guardKey);
              const cur = matches.get(match.id);
              const f = cur?.players?.[attacker.username];
              if (cur && cur.status === 'active' && f && f.guarding) {
                f.guarding = false;
                broadcastMatch(cur);
              }
            }, 1700)
          );

          const guardName = attackerMoveset.guard.name;
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'guard',
            heal,
            auraGain: 12,
            skillName: guardName,
            auraColor: accentColor,
            label: `🛡️ ${guardName}: +${heal} HP · +12% ${attackerEnergy.shortName}`,
          };
          match.lastEvent = ev;
          match.log = [
            `🛡️ ¡${attacker.username} activa ${guardName}! (+${heal} HP, +12% ${attackerEnergy.shortName}).`,
            ...match.log.slice(0, 7),
          ];
          broadcastMatch(match);
          return;
        }

        if (action === 'ultimate') {
          if (attacker.aura < 100) return;
          recentSpecialByMatch.delete(match.id);
          clearTurnTimer(match.id);
          clearGuardExpireTimer(match.id, attacker.username);
          match.turnEndsAt = undefined;
          attacker.aura = 0;
          attacker.guarding = false;
          const ultName = attackerMoveset.ultimate.name;
          const defenderMoveset = getCharacterPhaseMoveset(
            defender.charId,
            defender.level,
            defender.stageName
          );
          match.lastEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'ultimate',
            skillName: ultName,
            auraColor: accentColor,
            label: `🔥 ¡${attacker.username} desata ${ultName}!`,
          };
          match.clash = {
            initiator: attacker.username,
            endsAt: Date.now() + 3500,
            taps: {
              [attacker.username]: 1,
              [defender.username]: 0,
            },
            initiatorSkill: ultName,
            defenderSkill: defenderMoveset.special.name,
            clashKind: 'ultimate',
          };
          match.log = [
            `🔥 ¡CHOQUE DE PODER! ${attacker.username} libera ${ultName}. ¡Toquen rápido para dominar el ${attackerEnergy.clashLabel}!`,
            ...match.log.slice(0, 7),
          ];
          broadcastMatch(match);
          const timer = setTimeout(() => resolveClash(match), 3550);
          clashTimers.set(match.id, timer);
          return;
        }
      }

      if (type === 'pvp:rt_hazard') {
        const matchId = String(msg.matchId || '');
        const hazard = String(msg.hazard || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active') return;
        if (!match.playerOrder.includes(currentUsername)) return;

        const victim = match.players[currentUsername];
        const opponentName =
          match.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        const opponent = match.players[opponentName];
        if (!victim || !opponent) return;

        if (hazard === 'meteor_normal' || hazard === 'meteor_critical') {
          if (match.clash) return;
          const nowTs = Date.now();
          const cdKey = `${match.id}:${currentUsername}:hazard_meteor`;
          const prevTs = rtActionCooldowns.get(cdKey) || 0;
          if (nowTs - prevTs < 1100) return;
          rtActionCooldowns.set(cdKey, nowTs);

          const isCritical = hazard === 'meteor_critical';
          const basePct = isCritical ? 0.16 : 0.095;
          const rawDmg = Math.max(isCritical ? 14 : 8, Math.round(victim.maxHp * basePct));
          const wasGuarding = victim.guarding;
          const dmg = Math.max(4, Math.round(rawDmg * (wasGuarding ? 0.6 : 1)));
          victim.hp = Math.max(0, victim.hp - dmg);
          clearGuardExpireTimer(match.id, victim.username);
          victim.guarding = false;
          match.damageDealt = match.damageDealt || {
            [victim.username]: 0,
            [opponent.username]: 0,
          };
          match.damageDealt[opponent.username] =
            (match.damageDealt[opponent.username] || 0) + dmg;

          const skillName = isCritical ? 'Meteorito Crítico de Fase' : 'Meteorito Normal';
          const accentColor = isCritical ? '#E62129' : '#F59E0B';
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: opponent.username,
            target: victim.username,
            action: 'meteor_hit',
            damage: dmg,
            crit: isCritical,
            blocked: wasGuarding,
            skillName,
            auraColor: accentColor,
            label: isCritical
              ? `☄️ ¡${skillName} impactó a ${victim.username}! -${dmg} HP`
              : `☄️ ${skillName} golpeó a ${victim.username} (-${dmg} HP)`,
          };
          match.lastEvent = ev;
          match.log = [ev.label, ...match.log.slice(0, 7)];

          if (victim.hp <= 0) {
            match.defeatReason = 'ko';
            finishMatch(
              match,
              opponent.username,
              `☄️ ¡IMPACTO LETAL! ${victim.username} cayó ante un ${skillName}. ¡Victoria para ${opponent.username}!`,
              ev
            );
            return;
          }
          broadcastMatch(match);
          return;
        }

        if (hazard === 'void_fall') {
          const startedAt = match.startedAt || 0;
          const elapsedMs = Date.now() - startedAt;
          if (startedAt > 0 && elapsedMs < 58_000) {
            return;
          }
          victim.hp = 0;
          victim.guarding = false;
          clearGuardExpireTimer(match.id, victim.username);
          match.defeatReason = 'void_fall';
          const ev: PvpCombatEvent = {
            id: makeEventId(),
            actor: victim.username,
            target: victim.username,
            action: 'void_fall',
            skillName: 'Caída al Vacío',
            auraColor: '#E62129',
            label: `🕳️ ¡${victim.username} pisó un hueco y cayó al vacío!`,
          };
          finishMatch(
            match,
            opponent.username,
            `🕳️ ¡${victim.username} cayó por un hueco del piso! Victoria para ${opponent.username}.`,
            ev
          );
          return;
        }
      }

      if (type === 'pvp:clash_tap') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active' || !match.clash) return;
        if (!match.playerOrder.includes(currentUsername)) return;
        if (Date.now() >= match.clash.endsAt + 120) {
          resolveClash(match);
          return;
        }
        match.clash.taps[currentUsername] = (match.clash.taps[currentUsername] || 0) + 1;
        broadcastMatch(match);
        return;
      }

      if (type === 'pvp:clash_sync') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || !match.playerOrder.includes(currentUsername)) return;
        if (match.status === 'active' && match.clash && Date.now() >= match.clash.endsAt + 100) {
          resolveClash(match);
          return;
        }
        sendToUser(currentUsername, { type: 'pvp:match_state', match });
        return;
      }

      if (type === 'pvp:forfeit') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'active') return;
        if (!match.playerOrder.includes(currentUsername)) return;
        const opponentName = match.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        finishMatch(
          match,
          opponentName,
          `🏳️ ${currentUsername} se retiró. ¡Victoria para ${opponentName}!`,
          {
            id: makeEventId(),
            actor: currentUsername,
            target: opponentName,
            action: 'forfeit',
            label: `🏳️ ${currentUsername} se retiró`,
          }
        );
        return;
      }

      if (type === 'pvp:rematch') {
        const matchId = String(msg.matchId || '');
        const match = matches.get(matchId);
        if (!match || match.status !== 'finished') return;
        if (!match.playerOrder.includes(currentUsername)) return;

        const requested = new Set(match.rematchRequestedBy || []);
        if (!requested.has(currentUsername)) {
          requested.add(currentUsername);
        }
        match.rematchRequestedBy = Array.from(requested);

        const opponentName =
          match.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        const p1Entry = onlineUsers.get(match.playerOrder[0]);
        const p2Entry = onlineUsers.get(match.playerOrder[1]);

        if (match.playerOrder.every((n) => requested.has(n))) {
          if (p1Entry && p2Entry) {
            startMatch(p1Entry.seed, p2Entry.seed, 'friend_duel');
            return;
          }
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `${opponentName} ya salió de la arena PvP.`,
          });
          broadcastMatch(match);
          return;
        }

        if (!onlineUsers.has(opponentName)) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `${opponentName} está desconectado o salió del lobby.`,
          });
        } else {
          sendToUser(opponentName, {
            type: 'pvp:rematch_notice',
            fromUsername: currentUsername,
            matchId: match.id,
          });
        }
        broadcastMatch(match);
        return;
      }

      // === Rey de la Sala (King of the Room) WS handlers ===
      if (type === 'pvp:koth_sync') {
        const rt = getOrCreateKothRoom(msg.roomId);
        sendToUser(currentUsername, { type: 'pvp:koth_state', state: rt.state });
        return;
      }

      if (type === 'pvp:koth_join') {
        const rt = getOrCreateKothRoom(msg.roomId);
        const memberCount = Object.keys(rt.state.members).length;
        if (!rt.state.members[currentUsername] && memberCount >= rt.state.capacity) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: `La sala Rey de la Sala está llena (${memberCount}/${rt.state.capacity}).`,
          });
          sendToUser(currentUsername, { type: 'pvp:koth_state', state: rt.state });
          return;
        }
        clearKothDisconnectTimer(rt.state.roomId, currentUsername);
        if (!rt.state.members[currentUsername]) {
          rt.state.members[currentUsername] = buildKothMember(meEntry.seed);
          if (!rt.state.king) {
            rt.state.king = currentUsername;
            rt.state.kingStreak = 0;
            rt.state.lastNotice = `👑 ${currentUsername} tomó el trono.`;
          } else if (!rt.state.queue.includes(currentUsername)) {
            rt.state.queue.push(currentUsername);
            rt.state.lastNotice = `${currentUsername} entró a la cola (#${rt.state.queue.length}).`;
          }
        } else {
          rt.state.members[currentUsername].connected = true;
          rt.state.members[currentUsername].reconnectingUntil = null;
          rt.state.members[currentUsername].charId = meEntry.seed.charId;
          rt.state.members[currentUsername].stageName = meEntry.seed.stageName;
          rt.state.members[currentUsername].level = meEntry.seed.level;
        }
        maybeStartKothIntro(rt);
        broadcastKothState(rt);
        sendToUser(currentUsername, { type: 'pvp:koth_state', state: rt.state });
        return;
      }

      if (type === 'pvp:koth_leave') {
        const rt = getOrCreateKothRoom(msg.roomId);
        removeUserFromKothRoom(rt, currentUsername);
        return;
      }

      if (type === 'pvp:koth_ready') {
        const rt = getOrCreateKothRoom(msg.roomId);
        const lowerUser = currentUsername.toLowerCase();
        const isKingUser = Boolean(
          rt.state.king && rt.state.king.toLowerCase() === lowerUser
        );
        const isQueuedUser = rt.state.queue.some(
          (u) => u.toLowerCase() === lowerUser
        );
        const existingMemberKey = Object.keys(rt.state.members).find(
          (k) => k.toLowerCase() === lowerUser
        );
        let member = existingMemberKey
          ? rt.state.members[existingMemberKey]
          : undefined;
        if (!member && (isKingUser || isQueuedUser)) {
          member = buildKothMember(meEntry.seed);
          rt.state.members[currentUsername] = member;
          if (isKingUser) rt.state.king = currentUsername;
        }
        if (!member) {
          sendToUser(currentUsername, {
            type: 'pvp:koth_notice',
            roomId: rt.state.roomId,
            message: 'Entra primero a la cola para marcar Listo.',
          });
          sendToUser(currentUsername, { type: 'pvp:koth_state', state: rt.state });
          return;
        }
        clearKothDisconnectTimer(rt.state.roomId, existingMemberKey || currentUsername);
        member.connected = true;
        member.reconnectingUntil = null;
        member.ready = Boolean(msg.ready);
        if (rt.state.phase === 'waiting') {
          maybeStartKothIntro(rt);
        }
        broadcastKothState(rt);
        return;
      }

      if (type === 'pvp:koth_forfeit') {
        const rt = getOrCreateKothRoom(msg.roomId);
        const round = rt.state.round;
        if (!round || (rt.state.phase !== 'active' && rt.state.phase !== 'intro')) return;
        if (round.roundId !== String(msg.roundId || '')) return;
        if (round.king !== currentUsername && round.challenger !== currentUsername) return;
        const winner = round.king === currentUsername ? round.challenger : round.king;
        concludeKothRound(
          rt,
          winner,
          currentUsername,
          `🏳️ ${currentUsername} se retiró de la ronda. ¡Gana ${winner}!`,
          {
            id: makeEventId(),
            actor: currentUsername,
            target: winner,
            action: 'forfeit',
            label: `🏳️ ${currentUsername} se retiró`,
          }
        );
        return;
      }

      if (type === 'pvp:koth_action') {
        const rt = getOrCreateKothRoom(msg.roomId);
        const round = rt.state.round;
        const roundId = String(msg.roundId || '');
        const action = String(msg.action || '') as KothActionType;
        if (rt.state.phase !== 'active' || !round || round.roundId !== roundId) return;
        if (!(action in KOTH_ACTION_COOLDOWNS_MS)) return;
        const attacker = round.fighters[currentUsername];
        const defenderName =
          round.king === currentUsername
            ? round.challenger
            : round.challenger === currentUsername
            ? round.king
            : '';
        const defender = defenderName ? round.fighters[defenderName] : undefined;
        if (!attacker || !defender) return;

        const now = Date.now();
        if (now < attacker.hitstunUntil) return;
        const cdKey = `${currentUsername}:${action}`;
        if (now - (rt.cooldowns.get(cdKey) || 0) < KOTH_ACTION_COOLDOWNS_MS[action]) return;

        const stamCost = KOTH_STAMINA_COSTS[action];
        if (attacker.stamina < stamCost) return;
        if (action === 'special' && attacker.ki < 40) return;

        rt.cooldowns.set(cdKey, now);
        attacker.stamina = Math.max(0, attacker.stamina - stamCost);

        const moveset = getCharacterPhaseMoveset(
          attacker.charId,
          attacker.level,
          attacker.stageName
        );

        if (action === 'charge_ki') {
          attacker.guarding = false;
          const prevKi = attacker.ki;
          attacker.ki = Math.min(attacker.maxKi, attacker.ki + 18);
          attacker.stamina = Math.min(attacker.maxStamina, attacker.stamina + 6);
          round.lastEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'charge_ki',
            kiDelta: attacker.ki - prevKi,
            staminaDelta: 6,
            skillName: `Cargar ${moveset.energy.shortName}`,
            label: `⚡ ${attacker.username} carga KI (${attacker.ki}%)`,
          };
          broadcastKothState(rt);
          return;
        }

        if (action === 'guard') {
          attacker.guarding = true;
          const heal = Math.round(attacker.maxHp * 0.04);
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.ki = Math.min(attacker.maxKi, attacker.ki + 10);
          round.lastEvent = {
            id: makeEventId(),
            actor: attacker.username,
            action: 'guard',
            heal,
            kiDelta: 10,
            skillName: moveset.guard.name,
            label: `🛡️ ${attacker.username} en guardia (+${heal} HP)`,
          };
          broadcastKothState(rt);
          return;
        }

        attacker.guarding = false;
        if (action === 'strike') {
          const raw = Math.round(attacker.baseAtk * (0.48 + Math.random() * 0.16));
          const blocked = defender.guarding;
          const dmg = Math.max(4, Math.round(raw * (blocked ? 0.35 : 1)));
          defender.hp = Math.max(0, defender.hp - dmg);
          defender.guarding = false;
          attacker.ki = Math.min(attacker.maxKi, attacker.ki + 14);
          if (!blocked) {
            defender.hitstunUntil = now + 280;
          }
          const ev: KothRoundEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'strike',
            damage: dmg,
            kiDelta: 14,
            blocked,
            skillName: moveset.physical.name,
            label: blocked
              ? `🛡️ ${defender.username} frenó ${moveset.physical.name} (-${dmg})`
              : `👊 ${attacker.username}: -${dmg} HP`,
          };
          round.lastEvent = ev;
          if (defender.hp <= 0) {
            concludeKothRound(
              rt,
              attacker.username,
              defender.username,
              `🏆 KO · ${attacker.username} vence con ${moveset.physical.name}`,
              ev
            );
            return;
          }
          broadcastKothState(rt);
          return;
        }

        if (action === 'special') {
          attacker.ki = Math.max(0, attacker.ki - 40);
          const raw = Math.round(attacker.baseAtk * (1.05 + Math.random() * 0.22));
          const blocked = defender.guarding;
          const dmg = Math.max(8, Math.round(raw * (blocked ? 0.55 : 1)));
          defender.hp = Math.max(0, defender.hp - dmg);
          defender.guarding = false;
          defender.hitstunUntil = now + (blocked ? 240 : 480);
          const ev: KothRoundEvent = {
            id: makeEventId(),
            actor: attacker.username,
            target: defender.username,
            action: 'special',
            damage: dmg,
            kiDelta: -40,
            blocked,
            skillName: moveset.special.name,
            label: `✨ ${moveset.special.name} de ${attacker.username}: -${dmg} HP`,
          };
          round.lastEvent = ev;
          if (defender.hp <= 0) {
            concludeKothRound(
              rt,
              attacker.username,
              defender.username,
              `🏆 ¡KO con ${moveset.special.name}! Gana ${attacker.username}`,
              ev
            );
            return;
          }
          broadcastKothState(rt);
          return;
        }
      }

      // === Duelo 3D 1vs1 WebSocket Handlers ===
      if (type === 'pvp:d3d_join_queue') {
        const arenaId = pickD3DArenaId(msg.arenaId);
        const petId = typeof msg.petId === 'string' && msg.petId ? msg.petId : null;
        leaveD3DForUser(currentUsername);
        d3dPublicQueue.push({
          username: currentUsername,
          arenaId,
          petId,
          joinedAt: Date.now(),
        });
        if (d3dPublicQueue.length >= 2) {
          const pA = d3dPublicQueue.shift()!;
          const pB = d3dPublicQueue.shift()!;
          broadcastD3DQueueSize();
          sendToUser(pA.username, { type: 'pvp:d3d_queue', queued: false, queueSize: d3dPublicQueue.length });
          sendToUser(pB.username, { type: 'pvp:d3d_queue', queued: false, queueSize: d3dPublicQueue.length });
          createD3DMatch(
            { username: pA.username, petId: pA.petId },
            { username: pB.username, petId: pB.petId },
            pA.arenaId,
            true,
            null
          );
        } else {
          broadcastD3DQueueSize();
        }
        return;
      }

      if (type === 'pvp:d3d_create_room') {
        const arenaId = pickD3DArenaId(msg.arenaId);
        const petId = typeof msg.petId === 'string' && msg.petId ? msg.petId : null;
        const fairMode = Boolean(msg.fairMode);
        leaveD3DForUser(currentUsername);
        const code = generateD3DRoomCode();
        d3dPrivateRooms.set(code, {
          code,
          host: currentUsername,
          arenaId,
          hostPetId: petId,
          fairMode,
          createdAt: Date.now(),
        });
        sendToUser(currentUsername, {
          type: 'pvp:d3d_room',
          roomCode: code,
          arenaId,
        });
        return;
      }

      if (type === 'pvp:d3d_join_room') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const petId = typeof msg.petId === 'string' && msg.petId ? msg.petId : null;
        const room = d3dPrivateRooms.get(code);
        if (!room || room.host === currentUsername) {
          sendToUser(currentUsername, {
            type: 'pvp:error',
            message: 'Sala de Duelo 3D no encontrada o inválida.',
          });
          return;
        }
        d3dPrivateRooms.delete(code);
        leaveD3DForUser(currentUsername);
        sendToUser(room.host, { type: 'pvp:d3d_room', roomCode: null });
        createD3DMatch(
          { username: room.host, petId: room.hostPetId },
          { username: currentUsername, petId },
          room.arenaId,
          false,
          code,
          Boolean(room.fairMode)
        );
        return;
      }

      if (type === 'pvp:d3d_leave') {
        leaveD3DForUser(currentUsername, `🏳️ ${currentUsername} salió del Duelo 3D.`);
        sendToUser(currentUsername, { type: 'pvp:d3d_queue', queued: false, queueSize: d3dPublicQueue.length });
        sendToUser(currentUsername, { type: 'pvp:d3d_room', roomCode: null });
        sendToUser(currentUsername, { type: 'pvp:d3d_cleared' });
        return;
      }

      if (type === 'pvp:d3d_pose') {
        const matchId = String(msg.matchId || '');
        const rt = d3dMatches.get(matchId);
        if (!rt || (rt.state.status !== 'fighting' && rt.state.status !== 'countdown')) return;
        const f = rt.state.fighters[currentUsername];
        if (!f) return;
        const nx = Number(msg.x);
        const ny = Number(msg.y);
        f.x = Number.isFinite(nx)
          ? Math.max(D3D_WALL_PAD + 14, Math.min(D3D_ARENA_W - D3D_WALL_PAD - 14, nx))
          : f.x;
        f.y = Number.isFinite(ny)
          ? Math.max(D3D_WALL_TOP + 14, Math.min(D3D_ARENA_H - D3D_WALL_PAD - 14, ny))
          : f.y;
        f.facingAngle = Number.isFinite(Number(msg.facingAngle))
          ? Number(msg.facingAngle)
          : f.facingAngle;
        f.isMoving = Boolean(msg.isMoving);
        f.dashing = Boolean(msg.dashing);
        if (Number.isFinite(Number(msg.petX))) f.petX = Number(msg.petX);
        if (Number.isFinite(Number(msg.petY))) f.petY = Number(msg.petY);

        const opp = rt.state.playerOrder.find((n) => n !== currentUsername);
        if (opp) {
          sendToUser(opp, {
            type: 'pvp:d3d_pose',
            matchId,
            pose: {
              username: currentUsername,
              x: f.x,
              y: f.y,
              facingAngle: f.facingAngle,
              isMoving: f.isMoving,
              dashing: f.dashing,
              petX: f.petX,
              petY: f.petY,
              ts: Date.now(),
            },
          });
        }
        return;
      }

      if (type === 'pvp:d3d_action') {
        const matchId = String(msg.matchId || '');
        const action = String(msg.action || '') as Duel3DActionKind;
        const rt = d3dMatches.get(matchId);
        if (!rt || rt.state.status !== 'fighting') return;
        const attacker = rt.state.fighters[currentUsername];
        const oppName = rt.state.playerOrder.find((n) => n !== currentUsername);
        const defender = oppName ? rt.state.fighters[oppName] : undefined;
        if (!attacker || !defender || !oppName) return;

        const now = Date.now();
        const cdMap = rt.cooldowns.get(currentUsername) || {};
        const hasteMult = attacker.hasteUntil > now ? 0.62 : 1;
        const baseCds: Record<Duel3DActionKind, number> = {
          shot: 280,
          special: 1600,
          ultimate: 2500,
          dash: 950,
          pet: 2600,
          charge_ki: 180,
        };
        const minCd = baseCds[action];
        if (!minCd) return;
        if ((cdMap[action] || 0) + minCd * (action === 'charge_ki' ? 1 : hasteMult) > now) return;

        if (action === 'special' && attacker.ki < 35) return;
        if (action === 'ultimate' && attacker.ki < 100) return;

        cdMap[action] = now;
        rt.cooldowns.set(currentUsername, cdMap);
        attacker.lastAtkAt = now;

        if (action === 'charge_ki') {
          const kiGain = rt.state.suddenDeath ? 9 : 7;
          attacker.ki = Math.min(100, Math.round(attacker.ki + kiGain));
          broadcastD3DState(rt);
          broadcastD3D(rt, {
            type: 'pvp:d3d_projectile',
            event: {
              id: `ki_${now.toString(36)}`,
              matchId,
              from: currentUsername,
              action: 'charge_ki',
              x: attacker.x,
              y: attacker.y,
              angle: 0,
              color: '#38BDF8',
              ts: now,
            },
          });
          return;
        }

        if (action === 'shot') attacker.ki = Math.min(100, attacker.ki + 6);
        if (action === 'special') attacker.ki = Math.max(0, attacker.ki - 35);
        if (action === 'ultimate') attacker.ki = 0;
        if (action === 'dash') {
          rt.dashUntil.set(currentUsername, now + 260);
        }

        const angle = Number.isFinite(Number(msg.angle))
          ? Number(msg.angle)
          : Math.atan2(defender.y - attacker.y, defender.x - attacker.x);
        const color =
          action === 'ultimate'
            ? '#FACC15'
            : action === 'special'
              ? attacker.auraColor || '#FB7185'
              : '#38BDF8';

        const projectileId = `prj_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        if (action !== 'dash') {
          rt.activeProjectiles.set(projectileId, {
            from: currentUsername,
            action,
            createdAt: now,
          });
          // Prune expired tracked projectiles
          if (rt.activeProjectiles.size > 40) {
            for (const [pid, meta] of rt.activeProjectiles.entries()) {
              if (now - meta.createdAt > 4_000) rt.activeProjectiles.delete(pid);
            }
          }
        }

        broadcastD3D(rt, {
          type: 'pvp:d3d_projectile',
          event: {
            id: projectileId,
            matchId,
            from: currentUsername,
            action,
            x: attacker.x,
            y: attacker.y,
            angle,
            color,
            ts: now,
          },
        });
        return;
      }

      if (type === 'pvp:d3d_hit') {
        const matchId = String(msg.matchId || '');
        const action = String(msg.action || 'shot') as Duel3DActionKind;
        const projectileId = typeof msg.projectileId === 'string' ? msg.projectileId : '';
        if (action !== 'shot' && action !== 'special' && action !== 'ultimate' && action !== 'pet') {
          return;
        }
        const rt = d3dMatches.get(matchId);
        if (!rt || rt.state.status !== 'fighting') return;
        const attacker = rt.state.fighters[currentUsername];
        const oppName = rt.state.playerOrder.find((n) => n !== currentUsername);
        const defender = oppName ? rt.state.fighters[oppName] : undefined;
        if (!attacker || !defender || !oppName) return;

        const now = Date.now();
        // Validate against server-issued projectile ID (prevents spoofed/duplicate hits)
        if (projectileId) {
          const tracked = rt.activeProjectiles.get(projectileId);
          if (
            !tracked ||
            tracked.from !== currentUsername ||
            tracked.action !== action ||
            now - tracked.createdAt > 4_000
          ) {
            return;
          }
          rt.activeProjectiles.delete(projectileId);
        } else {
          // Fallback minimum per-action cooldown for older clients without projectileId
          const minHitCd: Record<string, number> = {
            shot: 240,
            special: 1_200,
            ultimate: 2_000,
            pet: 2_000,
          };
          const hMap = rt.hitCooldowns.get(currentUsername) || {};
          if ((hMap[action] || 0) + (minHitCd[action] || 240) > now) return;
          hMap[action] = now;
          rt.hitCooldowns.set(currentUsername, hMap);
        }

        // Real Esquiva (dash) invulnerability frames + Esquiva Justa (+15% Ki!)
        if ((rt.dashUntil.get(oppName) || 0) > now) {
          defender.ki = Math.min(100, defender.ki + 15);
          broadcastD3DState(rt);
          broadcastD3D(rt, {
            type: 'pvp:d3d_hit',
            event: {
              matchId,
              attacker: currentUsername,
              target: oppName,
              damage: 0,
              blocked: true,
              suddenDeath: rt.state.suddenDeath,
              action,
              x: defender.x,
              y: defender.y,
              ts: now,
            },
          });
          return;
        }

        // Server-authoritative damage calculation
        const baseMult =
          action === 'ultimate'
            ? 2.85
            : action === 'special'
              ? 1.65
              : action === 'pet'
                ? 0.65
                : 0.58;
        const furyMult = attacker.furyUntil > now ? 1.45 : 1;
        const sdMult = rt.state.suddenDeath ? 1.75 : 1;
        let dmg = Math.max(6, Math.round(attacker.baseAtk * baseMult * furyMult * sdMult));
        let blocked = false;
        if (defender.shieldCharges > 0) {
          defender.shieldCharges -= 1;
          dmg = Math.round(dmg * 0.25);
          blocked = true;
        }
        if (rt.oneHitSuddenDeath && !blocked) {
          dmg = Math.max(dmg, defender.hp);
          defender.hp = 0;
        } else {
          defender.hp = Math.max(0, defender.hp - dmg);
        }
        defender.lastHitAt = now;

        broadcastD3D(rt, {
          type: 'pvp:d3d_hit',
          event: {
            matchId,
            attacker: currentUsername,
            target: oppName,
            damage: dmg,
            blocked,
            suddenDeath: rt.state.suddenDeath,
            action,
            x: defender.x,
            y: defender.y,
            ts: now,
          },
        });

        if (defender.hp <= 0) {
          concludeD3DRound(
            rt,
            currentUsername,
            rt.oneHitSuddenDeath
              ? `⚔️ ¡Golpe decisivo de ${currentUsername}!`
              : action === 'ultimate'
                ? `👑 ¡KO definitivo de ${currentUsername}!`
                : `💥 ¡${currentUsername} derribó a ${oppName}!`
          );
          return;
        }
        broadcastD3DState(rt);
        return;
      }

      if (type === 'pvp:d3d_claim_drop') {
        const matchId = String(msg.matchId || '');
        const dropId = String(msg.dropId || '');
        const rt = d3dMatches.get(matchId);
        if (!rt || rt.state.status !== 'fighting') return;
        const f = rt.state.fighters[currentUsername];
        const oppName = rt.state.playerOrder.find((n) => n !== currentUsername);
        const opp = oppName ? rt.state.fighters[oppName] : undefined;
        if (!f) return;

        const now = Date.now();
        const drop = rt.state.skyDrops.find((d) => d.id === dropId);
        if (!drop || drop.claimedBy || now < drop.landsAt || now > drop.expiresAt) {
          return;
        }
        const dist = Math.hypot(f.x - drop.x, f.y - drop.y);
        if (dist > 56) return;

        drop.claimedBy = currentUsername;
        const meta = D3D_BOOST_META[drop.kind];
        let meteorTarget: { x: number; y: number } | null = null;

        let dropLabel = meta.label;
        if (drop.kind === 'heal') {
          if (rt.state.suddenDeath) {
            f.ki = Math.min(100, f.ki + 35);
            dropLabel = '⚡ Sin curación → +35% Ki';
          } else {
            f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.28));
          }
        } else if (drop.kind === 'fury') {
          f.furyUntil = Math.max(f.furyUntil, now) + 7_000;
        } else if (drop.kind === 'ki') {
          f.ki = Math.min(100, f.ki + 55);
        } else if (drop.kind === 'shield') {
          f.shieldCharges = Math.min(4, f.shieldCharges + 2);
        } else if (drop.kind === 'haste') {
          f.hasteUntil = Math.max(f.hasteUntil, now) + 6_000;
        } else if (drop.kind === 'meteor' && opp) {
          meteorTarget = { x: opp.x, y: opp.y };
          const sdMult = rt.state.suddenDeath ? 1.5 : 1;
          const mDmg = Math.round(Math.max(36, opp.maxHp * 0.16) * sdMult);
          opp.hp = Math.max(0, opp.hp - mDmg);
          opp.lastHitAt = now;
          broadcastD3D(rt, {
            type: 'pvp:d3d_hit',
            event: {
              matchId,
              attacker: currentUsername,
              target: opp.username,
              damage: mDmg,
              blocked: false,
              suddenDeath: rt.state.suddenDeath,
              action: 'meteor',
              x: opp.x,
              y: opp.y,
              ts: now,
            },
          });
        }

        f.lastBoostText = dropLabel;
        f.lastBoostAt = now;
        rt.state.lastBanner = `${currentUsername} tomó ${dropLabel}!`;
        rt.state.skyDrops = rt.state.skyDrops.filter((d) => d.id !== drop.id);

        broadcastD3D(rt, {
          type: 'pvp:d3d_drop_claimed',
          event: {
            matchId,
            dropId: drop.id,
            kind: drop.kind,
            username: currentUsername,
            label: dropLabel,
            color: meta.color,
            meteorTarget,
            ts: now,
          },
        });

        if (opp && opp.hp <= 0) {
          concludeD3DRound(
            rt,
            currentUsername,
            `☄️ ¡Meteorito orbital de ${currentUsername}!`
          );
          return;
        }
        broadcastD3DState(rt);
        return;
      }

      if (type === 'pvp:d3d_forfeit') {
        const matchId = String(msg.matchId || '');
        const rt = d3dMatches.get(matchId);
        if (!rt || rt.state.status === 'finished') return;
        const opp = rt.state.playerOrder.find((n) => n !== currentUsername) || currentUsername;
        finishD3DMatch(rt, opp, `🏳️ ${currentUsername} se rindió en Duelo 3D.`);
        return;
      }

      if (type === 'pvp:d3d_rematch') {
        const matchId = String(msg.matchId || '');
        const rt = d3dMatches.get(matchId);
        if (!rt || rt.state.status !== 'finished') return;
        const reqs = new Set(rt.state.rematchRequestedBy || []);
        reqs.add(currentUsername);
        rt.state.rematchRequestedBy = Array.from(reqs);
        if (rt.state.playerOrder.every((n) => reqs.has(n))) {
          const [pA, pB] = rt.state.playerOrder;
          const fA = rt.state.fighters[pA];
          const fB = rt.state.fighters[pB];
          const arena = rt.state.arenaId;
          clearD3DTimers(rt);
          d3dMatches.delete(matchId);
          createD3DMatch(
            { username: pA, petId: fA?.petId || null },
            { username: pB, petId: fB?.petId || null },
            arena,
            false,
            rt.state.roomCode
          );
        } else {
          broadcastD3DState(rt);
        }
        return;
      }
    });

    ws.on('close', () => {
      aliveSockets.delete(ws);
      const uname = socketToUser.get(ws);
      socketToUser.delete(ws);
      socketVerifiedUser.delete(ws);
      if (uname) {
        const current = onlineUsers.get(uname);
        if (current && current.ws === ws) {
          onlineUsers.delete(uname);
        } else {
          // Newer socket already replaced this one
          return;
        }

        if (removeFromPublicQueue(uname)) {
          broadcastQueueSize();
        }

        // Keep private room alive during 30s reconnect grace window
        for (const [c, r] of rooms.entries()) {
          if (r.hostUsername === uname) {
            r.hostDisconnectedAt = Date.now();
            const existingRt = roomGraceTimers.get(c);
            if (existingRt) clearTimeout(existingRt);
            const rt = setTimeout(() => {
              roomGraceTimers.delete(c);
              const latestRoom = rooms.get(c);
              if (latestRoom && latestRoom.hostUsername === uname && !onlineUsers.has(uname)) {
                rooms.delete(c);
              }
            }, PVP_DISCONNECT_GRACE_MS);
            roomGraceTimers.set(c, rt);
          }
        }

        // Put active matches into 30s reconnect grace state
        for (const m of matches.values()) {
          if (m.status === 'active' && m.playerOrder.includes(uname)) {
            const deadline = Date.now() + PVP_DISCONNECT_GRACE_MS;
            m.playerStatus = {
              ...(m.playerStatus || {}),
              [uname]: { connected: false, reconnectingUntil: deadline },
            };
            m.log = [
              `📡 ${uname} perdió la conexión. Esperando reconexión (30s)...`,
              ...m.log.slice(0, 7),
            ];
            broadcastMatch(m);

            const dKey = `${m.id}:${uname}`;
            const oldTimer = disconnectTimers.get(dKey);
            if (oldTimer) clearTimeout(oldTimer);
            const timer = setTimeout(() => {
              disconnectTimers.delete(dKey);
              const latestMatch = matches.get(m.id);
              if (!latestMatch || latestMatch.status !== 'active') return;
              if (onlineUsers.has(uname)) return;
              const opponentName =
                latestMatch.playerOrder.find((n) => n !== uname) || uname;
              finishMatch(
                latestMatch,
                opponentName,
                `📡 ${uname} no pudo reconectarse en 30s. ¡Victoria por abandono para ${opponentName}!`,
                {
                  id: makeEventId(),
                  actor: uname,
                  target: opponentName,
                  action: 'disconnect',
                  label: `📡 ${uname} abandonó por desconexión`,
                }
              );
            }, PVP_DISCONNECT_GRACE_MS);
            disconnectTimers.set(dKey, timer);
          }
        }

        // Keep Rey de la Sala membership alive during a 12s reconnect grace window
        for (const rt of kothRooms.values()) {
          const member = rt.state.members[uname];
          if (member) {
            const roomId = rt.state.roomId;
            member.connected = false;
            member.reconnectingUntil = Date.now() + KOTH_DISCONNECT_GRACE_MS;
            broadcastKothState(rt);
            clearKothDisconnectTimer(roomId, uname);
            const timer = setTimeout(() => {
              kothDisconnectTimers.delete(`${roomId}:${uname}`);
              const latestRt = kothRooms.get(roomId);
              if (!latestRt || !latestRt.state.members[uname]) return;
              if (onlineUsers.has(uname)) {
                latestRt.state.members[uname].connected = true;
                latestRt.state.members[uname].reconnectingUntil = null;
                broadcastKothState(latestRt);
                return;
              }
              removeUserFromKothRoom(latestRt, uname);
            }, KOTH_DISCONNECT_GRACE_MS);
            kothDisconnectTimers.set(`${roomId}:${uname}`, timer);
          }
        }

        // Clean up Duelo 3D queue / rooms / match on disconnect
        leaveD3DForUser(uname, `📡 ${uname} se desconectó del Duelo 3D.`);

        broadcastPresence();
      }
    });
  });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    if (reqUrl.startsWith('/ws/pvp')) {
      const db = readPersistedState();
      let tokenParam: string | null = null;
      try {
        const parsed = new URL(reqUrl, 'http://localhost');
        tokenParam = parsed.searchParams.get('token');
      } catch {
        tokenParam = null;
      }
      const verified =
        getAuthenticatedUsername(request.headers, db) ||
        verifyWsToken(tokenParam, db);
      wss.handleUpgrade(request, socket, head, (ws) => {
        if (verified) {
          socketVerifiedUser.set(ws, verified);
        }
        wss.emit('connection', ws, request);
      });
    }
  });

  server.listen(PORT, HOST, () => {
    console.log(`AnimeFit server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AnimeFit server:', err);
  process.exit(1);
});
