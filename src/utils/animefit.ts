import { apiUrl } from '../config/api';
import { CHARACTERS } from '../data/characters';
import { BASE_EXERCISES, SEED_GROUPS } from '../data/exercises';
import {
  AccessorySlot,
  ActiveWorkout,
  AnimeAccessoryDef,
  AppDB,
  AthleteProfileSetup,
  AthleteSex,
  BodegaChestItem,
  CharacterDef,
  CommunityGroup,
  EquippedAccessories,
  EvolutionStage,
  ExerciseDef,
  FuryModeState,
  PlayerCombatScaling,
  Routine,
  SagaRoomProgressEntry,
  UserProfile,
} from '../types/animefit';
import {
  getNormalizedChestRulesProgress,
  mergeChestRulesProgress,
} from './chestRewards';
import {
  ANIME_SAGAS,
  getSagaById,
  SAGA_CHECKPOINTS,
  TOTAL_WAVES_PER_SAGA,
} from '../data/sagasCatalog';
import { TOWER_CHECKPOINTS } from '../data/towerAscentCatalog';
import {
  getMiniPetById,
  getOwnedPetIds,
  getPetMasteryLevel,
  getPetPackDefinition,
  MINI_PETS_CATALOG,
  type MiniPetDef,
  type PetPackId,
} from '../data/petsCatalog';
import {
  DAILY_SURVIVAL_COIN_CAP,
  getCharacterEffectiveXp,
  getCharacterShopPrice,
  getDailyShopRotation,
  getResaleValue,
  getShopItemById,
  getUnlockedCharacterIds,
  getUserDailyShopPurchasesCount,
  isSingleOwnershipCosmetic,
  toShopLocalDateKey,
} from '../data/shopCatalog';
import {
  ACCESSORY_MAX_MASTERY,
  ACCESSORY_SLOT_LABELS,
  ACCESSORY_SLOT_SHORT_LABELS,
  ACCESSORY_SUPPLY_CRATE_COST,
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
  computeBestAccessoryLoadout,
  findBestAccessoryForSlot,
  getAccessoryById,
  getAccessoryReinforceCost,
  getAccessorySlotKey,
  getDailyAccessoryShopRotation,
  getOwnedAccessoryIds,
  getUserAccessoryDailyPurchasesCount,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import {
  BATTLE_PASS_EXCLUSIVE_CHAR_IDS,
  getActiveBattlePassSeason,
  normalizeBattlePassState,
} from '../data/battlePassCatalog';
import { getCombatAudioContext } from './combatAudio';

export {
  getCombatSoundEnabled,
  installGlobalAudioUnlockOnce,
  playConsumeItemSound,
  playPvpEffectSound,
  playPvpEmoteSound,
  playPvpMeteorImpactSound,
  playRoomTowerSound,
  playShopCoinSound,
  playTechniqueCombatSound,
  setCombatSoundEnabled,
  speakVictoryVoice,
  stopAllCombatAudio,
  stopCombatVoice,
  subscribeCombatSound,
  triggerCombatHaptic,
  unlockCombatAudio,
  unlockPvpAudio,
  unlockRestAudio,
} from './combatAudio';
export type {
  CombatSoundActor,
  CombatSoundKind,
  CombatSoundPayload,
  RoomTowerSoundKind,
  SpeakVictoryVoiceOptions,
  TechniqueSlot,
} from './combatAudio';

export const DB_KEY = 'animefit_device_v3';
export const LOGGED_OUT_KEY = 'animefit_logged_out_v3';
export const EXCLUSIVE_GOKU_EMAIL = 'cesarcorreaa349@gmail.com';
const LEGACY_DB_KEY = 'animefit_db_v2';
const LEGACY_SESSION_KEY = 'animefit_session_user_v2';
const LEGACY_LOGGED_OUT_KEY = 'animefit_logged_out_v2';
const IDB_NAME = 'animefit_persist_v3';
const IDB_STORE = 'state';

function clearLegacySharedSession(): void {
  try {
    localStorage.removeItem(LEGACY_DB_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem(LEGACY_LOGGED_OUT_KEY);
    document.cookie = `${LEGACY_SESSION_KEY}=; max-age=0; path=/; SameSite=Lax`;
    document.cookie = `${LEGACY_LOGGED_OUT_KEY}=; max-age=0; path=/; SameSite=Lax`;
  } catch {
    // ignore
  }
}

export function resolveUsername(
  users: Record<string, UserProfile>,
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

export function markExplicitLogout(loggedOut: boolean): void {
  try {
    if (loggedOut) {
      localStorage.setItem(LOGGED_OUT_KEY, '1');
    } else {
      localStorage.removeItem(LOGGED_OUT_KEY);
    }
  } catch {
    // ignore
  }
}

function isExplicitlyLoggedOut(): boolean {
  try {
    return localStorage.getItem(LOGGED_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

function openIDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(IDB_STORE)) {
          idb.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIDB(): Promise<AppDB | null> {
  const idb = await openIDB();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('db');
      req.onsuccess = () => resolve((req.result as AppDB) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIDB(db: AppDB): Promise<void> {
  const idb = await openIDB();
  if (!idb) return;
  try {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(db, 'db');
  } catch {
    // ignore
  }
}

export async function clearLocalDeviceCache(): Promise<void> {
  try {
    localStorage.removeItem(DB_KEY);
  } catch {
    // ignore
  }
  const idb = await openIDB();
  if (!idb) return;
  try {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete('db');
  } catch {
    // ignore
  }
}

export function removeUserFromDB(db: AppDB, targetUsername: string): AppDB {
  const targetLower = targetUsername.toLowerCase();
  const nextUsers: Record<string, UserProfile> = {};

  Object.entries(db.users).forEach(([key, u]) => {
    if (key.toLowerCase() === targetLower || u.username.toLowerCase() === targetLower) {
      return;
    }
    nextUsers[key] = {
      ...u,
      friends: (u.friends || []).filter((f) => f.toLowerCase() !== targetLower),
    };
  });

  const nextActive = { ...db.activeWorkouts };
  Object.keys(nextActive).forEach((k) => {
    if (k.toLowerCase() === targetLower) delete nextActive[k];
  });

  const nextGroups = (db.groups || []).map((g) => ({
    ...g,
    members: g.members.filter((m) => m.toLowerCase() !== targetLower),
  }));

  const nextSession =
    db.sessionUser && db.sessionUser.toLowerCase() === targetLower
      ? null
      : db.sessionUser;

  return {
    ...db,
    users: nextUsers,
    activeWorkouts: nextActive,
    groups: nextGroups,
    sessionUser: nextSession,
  };
}

export function sanitizeDB(rawDb: AppDB): AppDB {
  const db: AppDB = {
    users: rawDb.users || {},
    groups: rawDb.groups || JSON.parse(JSON.stringify(SEED_GROUPS)),
    sessionUser: rawDb.sessionUser || null,
    activeWorkouts: rawDb.activeWorkouts || {},
  };

  const nonGokuMalePool = CHARACTERS.filter(
    (c) => c.id !== 'goku' && c.gender === 'M'
  );
  const femalePool = CHARACTERS.filter((c) => c.gender === 'F');

  Object.values(db.users).forEach((u) => {
    if ('pass' in u) {
      delete u.pass;
    }
    const email = (u.email || '').trim().toLowerCase();
    const desiredGender =
      u.profileSetup?.sex === 'femenino'
        ? 'F'
        : u.profileSetup?.sex === 'masculino'
        ? 'M'
        : null;

    if (email === EXCLUSIVE_GOKU_EMAIL && desiredGender !== 'F') {
      if (u.charId !== 'goku') {
        u.charId = 'goku';
      }
    } else if (u.charId === 'goku' && desiredGender) {
      const pool = desiredGender === 'F' ? femalePool : nonGokuMalePool;
      u.charId =
        desiredGender !== 'F' &&
        (u.username === 'kakaroto_gym' || u.username === 'vegeta_gym')
          ? 'vegeta'
          : pool[Math.floor(Math.random() * pool.length)].id;
    } else if (desiredGender) {
      const curr = getCharacterById(u.charId);
      if (curr.gender !== desiredGender) {
        const pool = desiredGender === 'F' ? femalePool : nonGokuMalePool;
        u.charId = pool[Math.floor(Math.random() * pool.length)].id;
      }
    }
    if (!Array.isArray(u.bodegaChests)) {
      u.bodegaChests = [];
    }
    u.chestRulesProgress = getNormalizedChestRulesProgress(u);
    if (
      u.furyMode &&
      (typeof u.furyMode.expiresAt !== 'number' || !Number.isFinite(u.furyMode.expiresAt))
    ) {
      u.furyMode = null;
    }
  });

  if (isExplicitlyLoggedOut()) {
    db.sessionUser = null;
  } else {
    db.sessionUser = resolveUsername(db.users, db.sessionUser);
  }

  return db;
}

export function loadDB(): AppDB {
  clearLegacySharedSession();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDB;
      if (parsed && parsed.users) return sanitizeDB(parsed);
    }
  } catch {
    // fallback to clean unauthenticated local state
  }
  return {
    users: {},
    groups: JSON.parse(JSON.stringify(SEED_GROUPS)),
    sessionUser: null,
    activeWorkouts: {},
  };
}

let serverSyncTimer: number | null = null;
let inMemorySessionToken: string | null = null;
let inMemoryWsToken: { token: string; expiresAt: number } | null = null;
let serverSessionStatus: 'unknown' | 'authenticated' | 'unauthenticated' =
  'unknown';

export function getServerSessionStatus():
  | 'unknown'
  | 'authenticated'
  | 'unauthenticated' {
  return serverSessionStatus;
}

export function setInMemoryAuthTokens(
  sessionToken?: string | null,
  wsToken?: string | null
): void {
  if (typeof sessionToken === 'string' && sessionToken.trim()) {
    inMemorySessionToken = sessionToken.trim();
  }
  if (typeof wsToken === 'string' && wsToken.trim()) {
    inMemoryWsToken = {
      token: wsToken.trim(),
      expiresAt: Date.now() + 8 * 60 * 1000,
    };
  }
}

export function getInMemoryWsToken(): string | null {
  if (inMemoryWsToken && inMemoryWsToken.expiresAt > Date.now() + 15000) {
    return inMemoryWsToken.token;
  }
  return null;
}

export function clearInMemoryAuthTokens(): void {
  inMemorySessionToken = null;
  inMemoryWsToken = null;
  serverSessionStatus = 'unauthenticated';
}

function authHeaders(
  extra: Record<string, string> = {}
): Record<string, string> {
  if (inMemorySessionToken) {
    return { ...extra, Authorization: `Bearer ${inMemorySessionToken}` };
  }
  return extra;
}

let inFlightAutoSync: {
  usernameLower: string;
  promise: Promise<
    | { ok: true; data: AuthSessionPayload }
    | { ok: false; rejected: boolean }
  >;
} | null = null;

export function pushDBToServer(db: AppDB, keepalive = false): void {
  try {
    const uname = resolveUsername(db.users, db.sessionUser);
    if (!uname) return;
    const selfUser = db.users[uname];
    if (!selfUser) return;
    const sanitizedProfile: UserProfile = { ...selfUser };
    delete sanitizedProfile.pass;
    const activeWorkout = db.activeWorkouts[uname] || null;
    const payload = JSON.stringify({
      profile: sanitizedProfile,
      activeWorkout,
    });
    fetch(apiUrl('/api/user/sync'), {
      method: 'PUT',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      }),
      body: payload,
      keepalive,
    })
      .then((res) => {
        if (!keepalive && res.status === 401 && !isExplicitlyLoggedOut()) {
          serverSessionStatus = 'unauthenticated';
          inMemoryWsToken = null;
          void apiResumePvpSession(sanitizedProfile, activeWorkout);
        }
      })
      .catch(() => {
        // offline fallback: local device storage stays up to date
      });
  } catch {
    // ignore
  }
}

export function persistDB(db: AppDB, immediateServer = false): void {
  const cleanDb: AppDB = {
    users: db.users,
    groups: db.groups,
    sessionUser: db.sessionUser,
    activeWorkouts: db.activeWorkouts,
  };
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cleanDb));
  } catch {
    // ignore storage quota errors gracefully
  }

  void writeToIDB(cleanDb);

  if (typeof window !== 'undefined' && cleanDb.sessionUser) {
    if (immediateServer) {
      if (serverSyncTimer !== null) {
        window.clearTimeout(serverSyncTimer);
        serverSyncTimer = null;
      }
      pushDBToServer(cleanDb, false);
    } else {
      if (serverSyncTimer !== null) window.clearTimeout(serverSyncTimer);
      serverSyncTimer = window.setTimeout(() => {
        serverSyncTimer = null;
        pushDBToServer(cleanDb, false);
      }, 250);
    }
  }
}

export interface AuthSessionPayload {
  user: UserProfile | null;
  activeWorkout: ActiveWorkout | null;
  groups: CommunityGroup[];
  publicUsers: Record<string, UserProfile>;
  sessionToken?: string;
  wsToken?: string | null;
}

export function buildAppDBFromServerAuth(payload: AuthSessionPayload): AppDB {
  const mergedUsers: Record<string, UserProfile> = {
    ...(payload.publicUsers || {}),
  };
  const activeWorkouts: Record<string, ActiveWorkout> = {};
  let sessionUser: string | null = null;

  if (payload.user) {
    mergedUsers[payload.user.username] = payload.user;
    sessionUser = payload.user.username;
    if (payload.activeWorkout) {
      activeWorkouts[payload.user.username] = payload.activeWorkout;
    }
  }

  return sanitizeDB({
    users: mergedUsers,
    groups: payload.groups || JSON.parse(JSON.stringify(SEED_GROUPS)),
    sessionUser,
    activeWorkouts,
  });
}

function mergeNumberRecordMax(
  serverMap: Record<string, number> | undefined,
  localMap: Record<string, number> | undefined
): { merged: Record<string, number>; localHadHigher: boolean } {
  const merged: Record<string, number> = { ...(serverMap || {}) };
  let localHadHigher = false;
  if (localMap) {
    for (const [key, rawVal] of Object.entries(localMap)) {
      const val = Number(rawVal || 0);
      const prev = Number(merged[key] || 0);
      if (val > prev) {
        merged[key] = val;
        localHadHigher = true;
      }
    }
  }
  return { merged, localHadHigher };
}

export function mergeRichUserProfiles(
  localUser: UserProfile | undefined,
  serverUser: UserProfile
): { merged: UserProfile; localHadExtraData: boolean } {
  if (!localUser) {
    return { merged: serverUser, localHadExtraData: false };
  }

  let localHadExtraData = false;
  const localXp = Math.max(0, Number(localUser.xp || 0));
  const serverXp = Math.max(0, Number(serverUser.xp || 0));
  if (localXp > serverXp) localHadExtraData = true;

  const localWorkouts = Math.max(0, Number(localUser.workoutsDone || 0));
  const serverWorkouts = Math.max(0, Number(serverUser.workoutsDone || 0));
  if (localWorkouts > serverWorkouts) localHadExtraData = true;

  const prsResult = mergeNumberRecordMax(serverUser.prs, localUser.prs);
  if (prsResult.localHadHigher) localHadExtraData = true;

  const oneRmResult = mergeNumberRecordMax(
    serverUser.oneRmRecords,
    localUser.oneRmRecords
  );
  if (oneRmResult.localHadHigher) localHadExtraData = true;

  const serverHistory = Array.isArray(serverUser.history) ? serverUser.history : [];
  const localHistory = Array.isArray(localUser.history) ? localUser.history : [];
  const historyMap = new Map<string, (typeof serverHistory)[number]>();
  for (const h of serverHistory) {
    if (!h) continue;
    historyMap.set(`${h.date || ''}::${h.name || ''}::${h.sets || 0}`, h);
  }
  for (const h of localHistory) {
    if (!h) continue;
    const key = `${h.date || ''}::${h.name || ''}::${h.sets || 0}`;
    if (!historyMap.has(key)) {
      localHadExtraData = true;
    }
    historyMap.set(key, h);
  }
  const mergedHistory = Array.from(historyMap.values()).slice(-80);

  const localRoutines = Array.isArray(localUser.routines) ? localUser.routines : [];
  const serverRoutines = Array.isArray(serverUser.routines)
    ? serverUser.routines
    : [];
  let mergedRoutines = serverRoutines;
  if (localRoutines.length > 0) {
    const localRoutineIds = new Set(localRoutines.map((r) => r.id));
    const localIsAhead =
      localXp >= serverXp ||
      localWorkouts >= serverWorkouts ||
      localRoutines.length >= serverRoutines.length;
    if (localIsAhead) {
      mergedRoutines = localRoutines;
      if (
        localRoutines.length !== serverRoutines.length ||
        serverRoutines.some((sr) => !localRoutineIds.has(sr.id))
      ) {
        localHadExtraData = true;
      }
    } else {
      const mergedMap = new Map<string, Routine>();
      for (const r of serverRoutines) mergedMap.set(r.id, r);
      for (const r of localRoutines) {
        const existing = mergedMap.get(r.id);
        if (!existing) {
          mergedMap.set(r.id, r);
          localHadExtraData = true;
        } else if (
          (!existing.assignedDays || existing.assignedDays.length === 0) &&
          Array.isArray(r.assignedDays) &&
          r.assignedDays.length > 0
        ) {
          mergedMap.set(r.id, { ...existing, assignedDays: r.assignedDays });
          localHadExtraData = true;
        }
      }
      mergedRoutines = Array.from(mergedMap.values());
    }
  }

  const localFolders = Array.isArray(localUser.routineFolders)
    ? localUser.routineFolders
    : [];
  const serverFolders = Array.isArray(serverUser.routineFolders)
    ? serverUser.routineFolders
    : [];
  if (localFolders.length > serverFolders.length) localHadExtraData = true;
  const mergedFolders =
    localFolders.length >= serverFolders.length ? localFolders : serverFolders;

  const customExMap = new Map<string, ExerciseDef>();
  for (const ex of serverUser.customExercises || []) {
    if (ex?.id) customExMap.set(ex.id, ex);
  }
  for (const ex of localUser.customExercises || []) {
    if (ex?.id) {
      if (!customExMap.has(ex.id)) localHadExtraData = true;
      customExMap.set(ex.id, ex);
    }
  }
  const mergedCustomExercises = Array.from(customExMap.values());

  const mergedFriendsSet = new Set<string>([
    ...(serverUser.friends || []),
    ...(localUser.friends || []),
  ]);
  const mergedFriends = Array.from(mergedFriendsSet);
  if (mergedFriends.length > (serverUser.friends || []).length) {
    localHadExtraData = true;
  }

  const mergedGroups = Array.from(
    new Set<string>([...(serverUser.groups || []), ...(localUser.groups || [])])
  );

  const localStory = localUser.story;
  const serverStory = serverUser.story;
  let mergedStory = serverStory || localStory;
  if (localStory && serverStory) {
    const localCount =
      (localStory.completedChapters?.length || 0) * 10 +
      (localStory.claimedRewards?.length || 0) +
      (localStory.currentNodeIndex || 0);
    const serverCount =
      (serverStory.completedChapters?.length || 0) * 10 +
      (serverStory.claimedRewards?.length || 0) +
      (serverStory.currentNodeIndex || 0);
    if (localCount > serverCount) {
      mergedStory = localStory;
      localHadExtraData = true;
    }
  } else if (localStory && !serverStory) {
    mergedStory = localStory;
    localHadExtraData = true;
  }

  let mergedWellness = serverUser.wellness || localUser.wellness;
  if (localUser.wellness?.logs) {
    const baseLogs = { ...(serverUser.wellness?.logs || {}) };
    const stepGoal = Math.max(
      3000,
      Math.round(
        localUser.wellness.stepGoal || serverUser.wellness?.stepGoal || 8000
      )
    );
    const sleepGoal = Math.max(
      4,
      Math.min(
        12,
        Number(
          localUser.wellness.sleepGoal || serverUser.wellness?.sleepGoal || 8
        )
      )
    );
    for (const [dateKey, localLog] of Object.entries(localUser.wellness.logs)) {
      const serverLog = baseLogs[dateKey];
      if (!serverLog) {
        baseLogs[dateKey] = localLog;
        localHadExtraData = true;
      } else {
        const bestSteps = Math.max(
          Number(serverLog.steps || 0),
          Number(localLog.steps || 0)
        );
        const bestSleep = Math.max(
          Number(serverLog.sleepHours || 0),
          Number(localLog.sleepHours || 0)
        );
        if (
          bestSteps > Number(serverLog.steps || 0) ||
          bestSleep > Number(serverLog.sleepHours || 0)
        ) {
          localHadExtraData = true;
        }
        baseLogs[dateKey] = {
          ...serverLog,
          ...localLog,
          date: dateKey,
          steps: bestSteps,
          stepGoal: Math.max(3000, Number(localLog.stepGoal || stepGoal)),
          sleepHours: bestSleep,
          sleepGoal: Number(localLog.sleepGoal || sleepGoal),
          stepsXpAwarded:
            Boolean(serverLog.stepsXpAwarded) || Boolean(localLog.stepsXpAwarded),
          sleepXpAwarded:
            Boolean(serverLog.sleepXpAwarded) || Boolean(localLog.sleepXpAwarded),
        };
      }
    }
    mergedWellness = {
      stepGoal,
      sleepGoal,
      logs: baseLogs,
    };
  }

  if (localUser.profileSetup && !serverUser.profileSetup) {
    localHadExtraData = true;
  }

  const localUnlocked = getUnlockedCharacterIds(localUser);
  const serverUnlocked = getUnlockedCharacterIds(serverUser);
  const mergedUnlocked = Array.from(new Set([...serverUnlocked, ...localUnlocked]));
  if (mergedUnlocked.length > serverUnlocked.length) localHadExtraData = true;

  const mergedOffsets: Record<string, number> = {
    ...(serverUser.charXpOffsets || {}),
  };
  for (const [cid, off] of Object.entries(localUser.charXpOffsets || {})) {
    if (typeof off === 'number' && Number.isFinite(off)) {
      if (mergedOffsets[cid] === undefined) {
        mergedOffsets[cid] = off;
        localHadExtraData = true;
      } else {
        mergedOffsets[cid] = Math.min(mergedOffsets[cid], off);
      }
    }
  }

  const localDailyShop = localUser.shopDailyPurchases;
  const serverDailyShop = serverUser.shopDailyPurchases;
  let mergedShopDaily = serverDailyShop || localDailyShop;
  if (localDailyShop && serverDailyShop) {
    if (localDailyShop.dateKey > serverDailyShop.dateKey) {
      mergedShopDaily = localDailyShop;
      localHadExtraData = true;
    } else if (
      localDailyShop.dateKey === serverDailyShop.dateKey &&
      localDailyShop.itemsBought > serverDailyShop.itemsBought
    ) {
      mergedShopDaily = localDailyShop;
      localHadExtraData = true;
    }
  } else if (localDailyShop && !serverDailyShop) {
    mergedShopDaily = localDailyShop;
    localHadExtraData = true;
  }

  const localPvpDaily = localUser.pvpDailyXp;
  const serverPvpDaily = serverUser.pvpDailyXp;
  let mergedPvpDaily = serverPvpDaily || localPvpDaily;
  if (localPvpDaily && serverPvpDaily) {
    if (localPvpDaily.dateKey > serverPvpDaily.dateKey) {
      mergedPvpDaily = localPvpDaily;
      localHadExtraData = true;
    } else if (localPvpDaily.dateKey === serverPvpDaily.dateKey) {
      mergedPvpDaily = {
        dateKey: localPvpDaily.dateKey,
        xpEarned: Math.max(localPvpDaily.xpEarned || 0, serverPvpDaily.xpEarned || 0),
        coinsEarned: Math.max(
          localPvpDaily.coinsEarned || 0,
          serverPvpDaily.coinsEarned || 0
        ),
      };
    }
  } else if (localPvpDaily && !serverPvpDaily) {
    mergedPvpDaily = localPvpDaily;
    localHadExtraData = true;
  }

  const localSurvDaily = localUser.survivalDailyCoins;
  const serverSurvDaily = serverUser.survivalDailyCoins;
  let mergedSurvDaily = serverSurvDaily || localSurvDaily;
  if (localSurvDaily && serverSurvDaily) {
    if (localSurvDaily.dateKey > serverSurvDaily.dateKey) {
      mergedSurvDaily = localSurvDaily;
      localHadExtraData = true;
    } else if (localSurvDaily.dateKey === serverSurvDaily.dateKey) {
      mergedSurvDaily = {
        dateKey: localSurvDaily.dateKey,
        coinsEarned: Math.max(
          localSurvDaily.coinsEarned || 0,
          serverSurvDaily.coinsEarned || 0
        ),
      };
    }
  } else if (localSurvDaily && !serverSurvDaily) {
    mergedSurvDaily = localSurvDaily;
    localHadExtraData = true;
  }

  const localInv = Array.isArray(localUser.inventory) ? localUser.inventory : [];
  const serverInv = Array.isArray(serverUser.inventory) ? serverUser.inventory : [];
  const localInvCount = localInv.reduce((sum, e) => sum + (e?.quantity || 0), 0);
  const serverInvCount = serverInv.reduce((sum, e) => sum + (e?.quantity || 0), 0);
  const localOwnedPets = getOwnedPetIds(localUser);
  const serverOwnedPets = getOwnedPetIds(serverUser);
  const mergedOwnedPets = Array.from(new Set([...serverOwnedPets, ...localOwnedPets]));
  if (mergedOwnedPets.length > serverOwnedPets.length) localHadExtraData = true;

  const localSpentAhead =
    mergedUnlocked.length > serverUnlocked.length ||
    (mergedShopDaily === localDailyShop &&
      (localDailyShop?.itemsBought || 0) > (serverDailyShop?.itemsBought || 0)) ||
    localInvCount !== serverInvCount ||
    mergedOwnedPets.length > serverOwnedPets.length;

  const mergedCoins = localSpentAhead
    ? Math.max(0, Number(localUser.coins ?? serverUser.coins ?? 0))
    : Math.max(
        Math.max(0, Number(serverUser.coins || 0)),
        Math.max(0, Number(localUser.coins || 0))
      );
  if (
    typeof localUser.coins === 'number' &&
    localUser.coins !== serverUser.coins
  ) {
    localHadExtraData = true;
  }

  const mergedInventory =
    localInv.length > 0 && (localSpentAhead || localInvCount >= serverInvCount)
      ? localInv
      : serverInv;
  if (localInvCount > serverInvCount) localHadExtraData = true;

  const mergedEquippedCosmetics = localUser.equippedCosmetics || serverUser.equippedCosmetics;

  const localEmail = (localUser.email || '').trim();
  const serverEmail = (serverUser.email || '').trim();
  const mergedEmail =
    localEmail && !localEmail.endsWith('@animefit.local')
      ? localEmail
      : serverEmail || localEmail;

  const localOwnedAcc = getOwnedAccessoryIds(localUser);
  const serverOwnedAcc = getOwnedAccessoryIds(serverUser);
  const mergedOwnedAcc = Array.from(new Set([...serverOwnedAcc, ...localOwnedAcc]));
  if (mergedOwnedAcc.length > serverOwnedAcc.length) localHadExtraData = true;

  const localDailyAcc = localUser.accessoryShopDailyPurchases;
  const serverDailyAcc = serverUser.accessoryShopDailyPurchases;
  let mergedAccDaily = serverDailyAcc || localDailyAcc;
  if (localDailyAcc && serverDailyAcc) {
    if (localDailyAcc.dateKey > serverDailyAcc.dateKey) {
      mergedAccDaily = localDailyAcc;
      localHadExtraData = true;
    } else if (
      localDailyAcc.dateKey === serverDailyAcc.dateKey &&
      localDailyAcc.itemsBought > serverDailyAcc.itemsBought
    ) {
      mergedAccDaily = localDailyAcc;
      localHadExtraData = true;
    }
  } else if (localDailyAcc && !serverDailyAcc) {
    mergedAccDaily = localDailyAcc;
    localHadExtraData = true;
  }

  const localAccSpentAhead =
    mergedOwnedAcc.length > serverOwnedAcc.length ||
    mergedOwnedPets.length > serverOwnedPets.length ||
    (mergedAccDaily === localDailyAcc &&
      (localDailyAcc?.itemsBought || 0) > (serverDailyAcc?.itemsBought || 0));

  const mergedSecondaryCoins = localAccSpentAhead
    ? Math.max(0, Math.floor(Number(localUser.secondaryCoins ?? serverUser.secondaryCoins ?? 0)))
    : Math.max(
        Math.max(0, Math.floor(Number(serverUser.secondaryCoins || 0))),
        Math.max(0, Math.floor(Number(localUser.secondaryCoins || 0)))
      );
  if (
    typeof localUser.secondaryCoins === 'number' &&
    localUser.secondaryCoins !== serverUser.secondaryCoins
  ) {
    localHadExtraData = true;
  }

  const mergedEquippedAccessories: EquippedAccessories = {
    ...(serverUser.equippedAccessories || {}),
    ...(localUser.equippedAccessories || {}),
  };

  const mergedAccDuplicates: Record<string, number> = {
    ...(serverUser.accessoryDuplicates || {}),
  };
  for (const [accId, rawLv] of Object.entries(localUser.accessoryDuplicates || {})) {
    const lv = Math.max(0, Math.floor(Number(rawLv || 0)));
    if (lv > (mergedAccDuplicates[accId] || 0)) {
      mergedAccDuplicates[accId] = lv;
      localHadExtraData = true;
    }
  }

  const mergedEquippedPetId =
    localUser.equippedPetId !== undefined
      ? localUser.equippedPetId
      : serverUser.equippedPetId ?? null;
  if (localUser.equippedPetId !== serverUser.equippedPetId) {
    localHadExtraData = true;
  }

  const mergedFavoritePets = Array.from(
    new Set([
      ...(Array.isArray(serverUser.favoritePets) ? serverUser.favoritePets : []),
      ...(Array.isArray(localUser.favoritePets) ? localUser.favoritePets : []),
    ])
  )
    .map(String)
    .filter(Boolean);
  if (
    mergedFavoritePets.length >
    (Array.isArray(serverUser.favoritePets) ? serverUser.favoritePets.length : 0)
  ) {
    localHadExtraData = true;
  }

  const mergedPetDuplicates: Record<string, number> = {
    ...(serverUser.petDuplicates || {}),
  };
  for (const [petId, rawCount] of Object.entries(localUser.petDuplicates || {})) {
    const cnt = Math.max(0, Math.floor(Number(rawCount || 0)));
    if (cnt > (mergedPetDuplicates[petId] || 0)) {
      mergedPetDuplicates[petId] = cnt;
      localHadExtraData = true;
    }
  }

  const mergedPetShards = Math.max(
    Math.max(0, Math.floor(Number(serverUser.petShards || 0))),
    Math.max(0, Math.floor(Number(localUser.petShards || 0)))
  );
  if (mergedPetShards > Math.max(0, Math.floor(Number(serverUser.petShards || 0)))) {
    localHadExtraData = true;
  }

  const mergedRoomMilestones = Array.from(
    new Set([
      ...(Array.isArray(serverUser.roomBossMilestonesDefeated)
        ? serverUser.roomBossMilestonesDefeated
        : []),
      ...(Array.isArray(localUser.roomBossMilestonesDefeated)
        ? localUser.roomBossMilestonesDefeated
        : []),
    ])
  )
    .map((n) => Math.floor(Number(n)))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  if (
    mergedRoomMilestones.length >
    (Array.isArray(serverUser.roomBossMilestonesDefeated)
      ? serverUser.roomBossMilestonesDefeated.length
      : 0)
  ) {
    localHadExtraData = true;
  }

  const mergedRoomBestFloor = Math.max(
    Math.floor(Number(serverUser.roomBestFloor || 0)),
    Math.floor(Number(localUser.roomBestFloor || 0))
  );
  if (mergedRoomBestFloor > Math.floor(Number(serverUser.roomBestFloor || 0))) {
    localHadExtraData = true;
  }

  const mergedSagaProgress = mergeSagaProgressMaps(
    getNormalizedSagaProgress(serverUser),
    getNormalizedSagaProgress(localUser)
  );
  if (
    JSON.stringify(mergedSagaProgress) !==
    JSON.stringify(getNormalizedSagaProgress(serverUser))
  ) {
    localHadExtraData = true;
  }

  const mergedTowerBestFloor = Math.max(
    Math.floor(Number(serverUser.towerBestFloor || serverUser.survivalBestWave || 0)),
    Math.floor(Number(localUser.towerBestFloor || localUser.survivalBestWave || 0))
  );
  if (
    mergedTowerBestFloor >
    Math.floor(Number(serverUser.towerBestFloor || serverUser.survivalBestWave || 0))
  ) {
    localHadExtraData = true;
  }

  const mergedTowerProgress = mergeTowerProgressMaps(
    getNormalizedTowerProgress(serverUser),
    getNormalizedTowerProgress(localUser)
  );
  if (
    JSON.stringify(mergedTowerProgress) !==
    JSON.stringify(getNormalizedTowerProgress(serverUser))
  ) {
    localHadExtraData = true;
  }

  const mergedClaimedStorySagaChests = Array.from(
    new Set([
      ...(Array.isArray(serverUser.claimedStorySagaChests)
        ? serverUser.claimedStorySagaChests
        : []),
      ...(Array.isArray(localUser.claimedStorySagaChests)
        ? localUser.claimedStorySagaChests
        : []),
    ])
  )
    .map(String)
    .filter(Boolean);
  if (
    mergedClaimedStorySagaChests.length >
    (Array.isArray(serverUser.claimedStorySagaChests)
      ? serverUser.claimedStorySagaChests.length
      : 0)
  ) {
    localHadExtraData = true;
  }

  const mergedDiscoveredUpgrades = Array.from(
    new Set([
      ...(Array.isArray(serverUser.discoveredRoomUpgrades)
        ? serverUser.discoveredRoomUpgrades
        : []),
      ...(Array.isArray(localUser.discoveredRoomUpgrades)
        ? localUser.discoveredRoomUpgrades
        : []),
    ])
  )
    .map(String)
    .filter(Boolean);
  if (
    mergedDiscoveredUpgrades.length >
    (Array.isArray(serverUser.discoveredRoomUpgrades)
      ? serverUser.discoveredRoomUpgrades.length
      : 0)
  ) {
    localHadExtraData = true;
  }

  const mergedDiscoveredSynergies = Array.from(
    new Set([
      ...(Array.isArray(serverUser.discoveredRoomSynergies)
        ? serverUser.discoveredRoomSynergies
        : []),
      ...(Array.isArray(localUser.discoveredRoomSynergies)
        ? localUser.discoveredRoomSynergies
        : []),
    ])
  )
    .map(String)
    .filter(Boolean);
  if (
    mergedDiscoveredSynergies.length >
    (Array.isArray(serverUser.discoveredRoomSynergies)
      ? serverUser.discoveredRoomSynergies.length
      : 0)
  ) {
    localHadExtraData = true;
  }

  const mergedExerciseNotes: Record<string, string> = {
    ...(serverUser.exerciseNotes || {}),
  };
  for (const [exId, note] of Object.entries(localUser.exerciseNotes || {})) {
    const trimmed = typeof note === 'string' ? note.trim() : '';
    if (trimmed && trimmed !== mergedExerciseNotes[exId]) {
      mergedExerciseNotes[exId] = trimmed;
      localHadExtraData = true;
    }
  }

  const mergedIndicators =
    localUser.newContentIndicators || serverUser.newContentIndicators;

  const mergedSalasBoost = (() => {
    const a = localUser.salasWorkoutBoost;
    const b = serverUser.salasWorkoutBoost;
    if (!a && !b) return undefined;
    if (!a) return b;
    if (!b) return a;
    const useLocal = (a.lastWorkoutDate || '') >= (b.lastWorkoutDate || '');
    return {
      charges: Math.max(a.charges || 0, b.charges || 0),
      lastWorkoutDate: useLocal ? a.lastWorkoutDate : b.lastWorkoutDate,
      lastWorkoutName: useLocal ? a.lastWorkoutName : b.lastWorkoutName,
    };
  })();

  const mergedBodegaOpenedCount = Math.max(
    Math.floor(Number(serverUser.bodegaOpenedCount || 0)),
    Math.floor(Number(localUser.bodegaOpenedCount || 0))
  );
  const localOpenedMore =
    Math.floor(Number(localUser.bodegaOpenedCount || 0)) >
    Math.floor(Number(serverUser.bodegaOpenedCount || 0));
  const localChests = Array.isArray(localUser.bodegaChests)
    ? localUser.bodegaChests
    : undefined;
  const serverChests = Array.isArray(serverUser.bodegaChests)
    ? serverUser.bodegaChests
    : undefined;
  let mergedBodegaChests: BodegaChestItem[] | undefined =
    localOpenedMore && localChests
      ? localChests
      : serverChests && localChests
      ? (() => {
          const map = new Map<string, BodegaChestItem>();
          for (const c of serverChests) {
            if (c?.uid) map.set(c.uid, c);
          }
          for (const c of localChests) {
            if (c?.uid && !map.has(c.uid)) {
              map.set(c.uid, c);
              localHadExtraData = true;
            }
          }
          return Array.from(map.values()).slice(0, 120);
        })()
      : localChests || serverChests;
  if (!Array.isArray(mergedBodegaChests)) {
    mergedBodegaChests = [];
  }
  if (localOpenedMore) localHadExtraData = true;

  const mergedFuryMode: FuryModeState | null = (() => {
    const lf = localUser.furyMode;
    const sf = serverUser.furyMode;
    if (!lf && !sf) return null;
    if (lf && !sf) {
      localHadExtraData = true;
      return lf;
    }
    if (!lf && sf) return sf;
    if (lf && sf) {
      if ((lf.expiresAt || 0) >= (sf.expiresAt || 0)) {
        if (lf.expiresAt > sf.expiresAt) localHadExtraData = true;
        return lf;
      }
      return sf;
    }
    return null;
  })();

  const merged: UserProfile = {
    ...serverUser,
    email: mergedEmail,
    charId: localUser.charId || serverUser.charId || 'goku',
    xp: Math.max(serverXp, localXp),
    coins: mergedCoins,
    secondaryCoins: mergedSecondaryCoins,
    unlockedChars: mergedUnlocked,
    charXpOffsets: mergedOffsets,
    inventory: mergedInventory,
    equippedCosmetics: mergedEquippedCosmetics,
    ownedAccessories: mergedOwnedAcc,
    equippedAccessories: mergedEquippedAccessories,
    accessoryDuplicates: mergedAccDuplicates,
    ownedPets: mergedOwnedPets,
    equippedPetId: mergedEquippedPetId,
    favoritePets: mergedFavoritePets,
    petDuplicates: mergedPetDuplicates,
    petShards: mergedPetShards,
    shopDailyPurchases: mergedShopDaily,
    accessoryShopDailyPurchases: mergedAccDaily,
    pvpDailyXp: mergedPvpDaily,
    survivalDailyCoins: mergedSurvDaily,
    workoutsDone: Math.max(serverWorkouts, localWorkouts),
    pvpWins: Math.max(serverUser.pvpWins || 0, localUser.pvpWins || 0),
    pvpLosses: Math.max(serverUser.pvpLosses || 0, localUser.pvpLosses || 0),
    survivalBestWave: Math.max(
      serverUser.survivalBestWave || 0,
      localUser.survivalBestWave || 0
    ),
    towerBestFloor: mergedTowerBestFloor,
    towerSagaProgress: mergedTowerProgress,
    roomBestFloor: mergedRoomBestFloor,
    roomBossMilestonesDefeated: mergedRoomMilestones,
    roomSagaProgress: mergedSagaProgress,
    discoveredRoomUpgrades: mergedDiscoveredUpgrades,
    discoveredRoomSynergies: mergedDiscoveredSynergies,
    claimedStorySagaChests: mergedClaimedStorySagaChests,
    newContentIndicators: mergedIndicators,
    salasWorkoutBoost: mergedSalasBoost,
    bodegaChests: mergedBodegaChests,
    bodegaOpenedCount: mergedBodegaOpenedCount,
    chestRulesProgress: mergeChestRulesProgress(localUser, serverUser),
    battlePass: (() => {
      const a = normalizeBattlePassState(localUser.battlePass);
      const b = normalizeBattlePassState(serverUser.battlePass);
      const claimedTiers = Array.from(
        new Set([...a.claimedTiers, ...b.claimedTiers])
      ).sort((x, y) => x - y);
      const zeniXp = Math.max(a.zeniXp, b.zeniXp);
      return {
        seasonId: a.seasonId,
        zeniXp,
        zeniTotalEarned: Math.max(a.zeniTotalEarned || 0, b.zeniTotalEarned || 0, zeniXp),
        claimedTiers,
        lastUpdatedAt: a.lastUpdatedAt || b.lastUpdatedAt,
      };
    })(),
    furyMode: mergedFuryMode,
    prs: prsResult.merged,
    oneRmRecords: oneRmResult.merged,
    history: mergedHistory,
    friends: mergedFriends,
    friendNotifications:
      serverUser.friendNotifications || localUser.friendNotifications,
    groups: mergedGroups,
    customExercises: mergedCustomExercises,
    routines: mergedRoutines,
    routineFolders: mergedFolders,
    exerciseNotes: mergedExerciseNotes,
    storyRoutineId: localUser.storyRoutineId || serverUser.storyRoutineId,
    story: mergedStory,
    profileSetup: localUser.profileSetup || serverUser.profileSetup,
    wellness: mergedWellness,
  };

  return { merged, localHadExtraData };
}

export async function syncDBFromBackups(localDb: AppDB): Promise<AppDB | null> {
  let effectiveLocal = localDb;
  if (!effectiveLocal.sessionUser && !isExplicitlyLoggedOut()) {
    const idbDb = await readFromIDB();
    if (idbDb && idbDb.sessionUser && idbDb.users?.[idbDb.sessionUser]) {
      effectiveLocal = sanitizeDB(idbDb);
    }
  }

  let serverPublicUsers: Record<string, UserProfile> = {};
  let serverGroups: CommunityGroup[] = [];

  try {
    const res = await fetch(apiUrl('/api/auth/me'), {
      credentials: 'include',
      cache: 'no-store',
      headers: authHeaders(),
    });
    if (res.ok) {
      const data = (await res.json()) as AuthSessionPayload;
      serverPublicUsers = data.publicUsers || {};
      serverGroups = data.groups || [];

      if (data.user) {
        serverSessionStatus = 'authenticated';
        setInMemoryAuthTokens(data.sessionToken, data.wsToken);
        const nextDb = buildAppDBFromServerAuth(data);
        const localKey = resolveUsername(effectiveLocal.users, data.user.username);
        const localUser = localKey ? effectiveLocal.users?.[localKey] : undefined;
        const serverUser = nextDb.users[data.user.username];
        const { merged, localHadExtraData } = mergeRichUserProfiles(
          localUser,
          serverUser
        );
        nextDb.users[data.user.username] = merged;

        let restoredLocalActive = false;
        const localActive = localKey
          ? effectiveLocal.activeWorkouts?.[localKey]
          : undefined;
        if (!nextDb.activeWorkouts[data.user.username] && localActive) {
          nextDb.activeWorkouts[data.user.username] = localActive;
          restoredLocalActive = true;
        }

        if (localHadExtraData || restoredLocalActive) {
          pushDBToServer(nextDb, false);
        }

        try {
          localStorage.setItem(DB_KEY, JSON.stringify(nextDb));
        } catch {
          // ignore
        }
        void writeToIDB(nextDb);
        return nextDb;
      }

      serverSessionStatus = 'unauthenticated';
      inMemoryWsToken = null;
    } else if (res.status === 401) {
      serverSessionStatus = 'unauthenticated';
      inMemoryWsToken = null;
    }
  } catch {
    // Offline or cold start: fall through to silent hydration / local cache
  }

  // Preserve saved local/IDB session unless user explicitly logged out,
  // and silently recreate/rehydrate the account in the background for PvP/sync
  if (
    !isExplicitlyLoggedOut() &&
    effectiveLocal.sessionUser &&
    effectiveLocal.users?.[effectiveLocal.sessionUser]
  ) {
    const preservedUser = effectiveLocal.users[effectiveLocal.sessionUser];
    const preservedActive =
      effectiveLocal.activeWorkouts?.[preservedUser.username] || null;

    const resumed = await apiResumePvpSession(preservedUser, preservedActive);
    const resumedData = resumed.ok ? resumed.data : null;
    const serverHydratedUser = resumedData?.user || undefined;
    const finalUser = serverHydratedUser
      ? mergeRichUserProfiles(preservedUser, serverHydratedUser).merged
      : preservedUser;

    const mergedDb = sanitizeDB({
      users: {
        ...serverPublicUsers,
        ...(resumedData?.publicUsers || {}),
        ...effectiveLocal.users,
        [finalUser.username]: finalUser,
      },
      groups:
        resumedData?.groups && resumedData.groups.length > 0
          ? resumedData.groups
          : serverGroups.length > 0
          ? serverGroups
          : effectiveLocal.groups,
      sessionUser: finalUser.username,
      activeWorkouts: {
        ...(effectiveLocal.activeWorkouts || {}),
        ...(resumedData?.activeWorkout && !preservedActive
          ? { [finalUser.username]: resumedData.activeWorkout }
          : {}),
      },
    });
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(mergedDb));
    } catch {
      // ignore
    }
    void writeToIDB(mergedDb);
    return mergedDb;
  }

  return null;
}

export async function apiFetchWsToken(): Promise<
  | { ok: true; wsToken: string }
  | { ok: false; unauthenticated: boolean }
> {
  try {
    const res = await fetch(apiUrl('/api/auth/ws-token'), {
      credentials: 'include',
      cache: 'no-store',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      inMemoryWsToken = null;
      serverSessionStatus = 'unauthenticated';
      return { ok: false, unauthenticated: true };
    }
    if (!res.ok) {
      return { ok: false, unauthenticated: false };
    }
    const json = (await res.json()) as { wsToken?: string };
    if (typeof json.wsToken === 'string' && json.wsToken.trim()) {
      setInMemoryAuthTokens(undefined, json.wsToken);
      serverSessionStatus = 'authenticated';
      return { ok: true, wsToken: json.wsToken.trim() };
    }
    return { ok: false, unauthenticated: false };
  } catch {
    return { ok: false, unauthenticated: false };
  }
}

export async function apiResumePvpSession(
  profile: UserProfile,
  activeWorkout?: ActiveWorkout | null
): Promise<
  | { ok: true; data: AuthSessionPayload }
  | { ok: false; rejected: boolean }
> {
  const usernameLower = (profile.username || '').trim().toLowerCase();
  if (inFlightAutoSync && inFlightAutoSync.usernameLower === usernameLower) {
    return inFlightAutoSync.promise;
  }

  const runPromise = (async (): Promise<
    | { ok: true; data: AuthSessionPayload }
    | { ok: false; rejected: boolean }
  > => {
    try {
      const cleanProfile: UserProfile = { ...profile };
      delete cleanProfile.pass;
      const res = await fetch(apiUrl('/api/auth/auto-sync'), {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'animefit',
        },
        body: JSON.stringify({
          profile: cleanProfile,
          ...(activeWorkout !== undefined ? { activeWorkout } : {}),
        }),
      });
      if (!res.ok) {
        return { ok: false, rejected: res.status === 400 || res.status === 403 };
      }
      const json = (await res.json()) as AuthSessionPayload;
      if (json.sessionToken || json.wsToken) {
        serverSessionStatus = 'authenticated';
        setInMemoryAuthTokens(json.sessionToken, json.wsToken);
      }
      return { ok: true, data: json };
    } catch {
      return { ok: false, rejected: false };
    }
  })();

  inFlightAutoSync = { usernameLower, promise: runPromise };
  try {
    return await runPromise;
  } finally {
    if (inFlightAutoSync?.promise === runPromise) {
      inFlightAutoSync = null;
    }
  }
}

export async function apiLogin(
  identifier: string,
  password: string
): Promise<{ ok: true; data: AuthSessionPayload } | { ok: false; error: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      },
      body: JSON.stringify({ identifier, password }),
    });
    const json = (await res.json()) as AuthSessionPayload & { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error || 'Error al iniciar sesión.' };
    }
    serverSessionStatus = 'authenticated';
    setInMemoryAuthTokens(json.sessionToken, json.wsToken);
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}

export async function apiRegister(
  username: string,
  email: string,
  password: string
): Promise<{ ok: true; data: AuthSessionPayload } | { ok: false; error: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth/register'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      },
      body: JSON.stringify({ username, email, password }),
    });
    const json = (await res.json()) as AuthSessionPayload & { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error || 'Error al crear cuenta.' };
    }
    serverSessionStatus = 'authenticated';
    setInMemoryAuthTokens(json.sessionToken, json.wsToken);
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}

export async function apiLogout(): Promise<void> {
  const headers = authHeaders({ 'X-Requested-With': 'animefit' });
  clearInMemoryAuthTokens();
  try {
    await fetch(apiUrl('/api/auth/logout'), {
      method: 'POST',
      credentials: 'include',
      headers,
    });
  } catch {
    // ignore
  }
}

export async function apiChangePassword(
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth/change-password'), {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      }),
      body: JSON.stringify({ newPassword }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      sessionToken?: string;
      wsToken?: string | null;
    };
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        error: json.error || 'No se pudo cambiar la contraseña.',
      };
    }
    setInMemoryAuthTokens(json.sessionToken, json.wsToken);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}

export async function apiDeleteAccount(): Promise<boolean> {
  const headers = authHeaders({ 'X-Requested-With': 'animefit' });
  try {
    const res = await fetch(apiUrl('/api/auth/account'), {
      method: 'DELETE',
      credentials: 'include',
      headers,
    });
    if (res.ok) {
      clearInMemoryAuthTokens();
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function apiCreateGroup(
  name: string,
  desc: string
): Promise<CommunityGroup[] | null> {
  try {
    const res = await fetch(apiUrl('/api/groups'), {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      }),
      body: JSON.stringify({ name, desc }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { groups?: CommunityGroup[] };
    return json.groups || null;
  } catch {
    return null;
  }
}

export async function apiToggleGroup(
  groupId: string
): Promise<CommunityGroup[] | null> {
  try {
    const res = await fetch(
      apiUrl(`/api/groups/${encodeURIComponent(groupId)}/toggle`),
      {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'X-Requested-With': 'animefit' }),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { groups?: CommunityGroup[] };
    return json.groups || null;
  } catch {
    return null;
  }
}

export async function apiMarkFriendNotificationsRead(
  ids?: string[]
): Promise<void> {
  try {
    await fetch(apiUrl('/api/notifications/friend-read'), {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      }),
      body: JSON.stringify(ids ? { ids } : {}),
    });
  } catch {
    // offline fallback: local state already marks notifications read
  }
}


export function getLevelInfo(xp: number) {
  let level = 1;
  let remaining = Math.max(0, xp || 0);
  let needed = 120;
  while (remaining >= needed && level < 150) {
    remaining -= needed;
    level++;
    needed = Math.floor(120 * Math.pow(1.12, level - 1));
  }
  return {
    level,
    currentXp: remaining,
    neededXp: needed,
    totalXp: xp || 0,
    pct: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function getCharacterStage(charId: string, level: number): {
  char: CharacterDef;
  stageName: string;
  stageLevel: number;
  stageIndex: number;
  nextStage: EvolutionStage | null;
} {
  const char = getCharacterById(charId);
  let current = char.stages[0];
  let currentIdx = 0;
  let next: EvolutionStage | null = null;
  for (let i = 0; i < char.stages.length; i++) {
    if (level >= char.stages[i].levelReq) {
      current = char.stages[i];
      currentIdx = i;
      next = char.stages[i + 1] || null;
    }
  }
  return {
    char,
    stageName: current.phase,
    stageLevel: current.levelReq,
    stageIndex: currentIdx,
    nextStage: next,
  };
}

export function getActiveCharacterStage(
  user: Pick<UserProfile, 'charId' | 'xp' | 'charXpOffsets'>,
  overrideCharId?: string
): {
  char: CharacterDef;
  stageName: string;
  stageLevel: number;
  stageIndex: number;
  nextStage: EvolutionStage | null;
  effectiveLevel: number;
  effectiveXpInfo: ReturnType<typeof getLevelInfo>;
} {
  const targetCharId = overrideCharId || user.charId || 'goku';
  const effectiveXp = getCharacterEffectiveXp(user, targetCharId);
  const effectiveXpInfo = getLevelInfo(effectiveXp);
  const stage = getCharacterStage(targetCharId, effectiveXpInfo.level);
  return {
    ...stage,
    effectiveLevel: effectiveXpInfo.level,
    effectiveXpInfo,
  };
}

export function normalizeExerciseMuscle(
  muscle: string,
  name = ''
): ExerciseDef['muscle'] {
  if (muscle === 'Brazos') {
    if (
      /tr[íi]cep|copa|franc[ée]s|rompecr[áa]neo|patada|kickback|fondo|diamante|jm\s*press|agarre\s*cerrado/i.test(
        name
      )
    ) {
      return 'Tríceps';
    }
    return 'Bíceps';
  }
  return muscle as ExerciseDef['muscle'];
}

export function getMuscleBadge(muscle: string): string {
  const normalized = normalizeExerciseMuscle(muscle);
  switch (normalized) {
    case 'Pecho':
      return 'PEC';
    case 'Espalda':
      return 'ESP';
    case 'Piernas':
      return 'PIE';
    case 'Glúteos':
      return 'GLU';
    case 'Hombros':
      return 'HOM';
    case 'Bíceps':
      return 'BIC';
    case 'Tríceps':
      return 'TRI';
    case 'Abdomen':
      return 'ABD';
    case 'Cardio':
      return 'CAR';
    default:
      return String(normalized).slice(0, 3).toUpperCase() || 'EJ';
  }
}

export function reorderArrayItem<T>(
  items: T[],
  fromIdx: number,
  toIdx: number
): T[] {
  if (
    fromIdx === toIdx ||
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= items.length ||
    toIdx >= items.length
  ) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);
  return copy;
}

export function getAllExercisesForUser(user: UserProfile | null): ExerciseDef[] {
  const customs = (user?.customExercises || []).map((ex) => ({
    ...ex,
    muscle: normalizeExerciseMuscle(ex.muscle, ex.name),
  }));
  return [...BASE_EXERCISES, ...customs];
}

export function getExerciseById(
  id: string,
  user: UserProfile | null
): ExerciseDef | undefined {
  return getAllExercisesForUser(user).find((e) => e.id === id);
}

export function normalizeExerciseKey(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getExerciseNameByAnyId(
  user: UserProfile,
  exId: string,
  exNameHint?: string
): string {
  if (exNameHint && exNameHint.trim()) return exNameHint.trim();
  const def = getExerciseById(exId, user);
  if (def?.name) return def.name;
  const hist = user.history || [];
  for (let i = hist.length - 1; i >= 0; i--) {
    const found = hist[i].exercises?.find((e) => e.exId === exId && e.exName);
    if (found?.exName) return found.exName;
  }
  return '';
}

export function getMatchingExerciseIds(
  user: UserProfile,
  exId: string,
  exNameHint?: string
): { ids: Set<string>; normName: string; displayName: string } {
  const displayName = getExerciseNameByAnyId(user, exId, exNameHint);
  const normName = normalizeExerciseKey(displayName);
  const ids = new Set<string>();
  if (exId) ids.add(exId);

  if (normName) {
    for (const def of getAllExercisesForUser(user)) {
      if (normalizeExerciseKey(def.name) === normName) {
        ids.add(def.id);
      }
    }
    for (const r of user.routines || []) {
      for (const re of r.exercises || []) {
        const reDef = getExerciseById(re.exId, user);
        if (reDef && normalizeExerciseKey(reDef.name) === normName) {
          ids.add(re.exId);
        }
      }
    }
    for (const entry of user.history || []) {
      for (const ex of entry.exercises || []) {
        const name = ex.exName || getExerciseById(ex.exId, user)?.name || '';
        if (name && normalizeExerciseKey(name) === normName) {
          ids.add(ex.exId);
        }
      }
    }
  }

  return { ids, normName, displayName };
}

function computeSetPrScore(
  weight: number | '',
  reps: number | '',
  isCardio: boolean,
  isBodyweight: boolean
): number {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (isCardio) return w;
  if (isBodyweight && w === 0) return r;
  return w;
}

export function getLastStatsForExercise(
  user: UserProfile,
  exId: string,
  exNameHint?: string
): { weight: number | ''; reps: number | '' } | null {
  const { ids, normName } = getMatchingExerciseIds(user, exId, exNameHint);
  const hist = user.history || [];
  for (let i = hist.length - 1; i >= 0; i--) {
    const found = hist[i].exercises.find((e) => {
      if (ids.has(e.exId)) return true;
      if (!normName) return false;
      const n = e.exName || getExerciseById(e.exId, user)?.name || '';
      return n ? normalizeExerciseKey(n) === normName : false;
    });
    if (found && found.sets.length > 0) {
      const doneSet = found.sets.find((s) => s.done) || found.sets[0];
      return { weight: doneSet.weight, reps: doneSet.reps };
    }
  }
  return null;
}

export interface PreviousExerciseHistory {
  date: string;
  sets: { weight: number | ''; reps: number | ''; rir?: number | '' }[];
  bestWeight: number;
  bestReps: number;
}

export function getRecentExerciseSessionsHistory(
  user: UserProfile,
  exId: string,
  exNameHint?: string,
  limit = 3
): PreviousExerciseHistory[] {
  const { ids, normName } = getMatchingExerciseIds(user, exId, exNameHint);
  const hist = user.history || [];
  const results: PreviousExerciseHistory[] = [];
  for (let i = hist.length - 1; i >= 0 && results.length < limit; i--) {
    const entry = hist[i];
    const found = entry.exercises.find((e) => {
      if (ids.has(e.exId)) return true;
      if (!normName) return false;
      const n = e.exName || getExerciseById(e.exId, user)?.name || '';
      return n ? normalizeExerciseKey(n) === normName : false;
    });
    if (found && found.sets.length > 0) {
      const doneSets = found.sets.filter((s) => s.done && s.setType !== 'warmup');
      const source =
        doneSets.length > 0
          ? doneSets
          : found.sets.filter((s) => s.setType !== 'warmup');
      if (source.length === 0) continue;
      const mapped = source.map((s) => ({
        weight: s.weight,
        reps: s.reps,
        rir:
          s.rir !== undefined && s.rir !== '' && Number.isFinite(Number(s.rir))
            ? Number(s.rir)
            : ('' as const),
      }));
      let bestWeight = 0;
      let bestReps = 0;
      for (const s of mapped) {
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w > bestWeight) bestWeight = w;
        if (r > bestReps) bestReps = r;
      }
      results.push({
        date: entry.date,
        sets: mapped,
        bestWeight,
        bestReps,
      });
    }
  }
  return results;
}

export function getLastExerciseSetsHistory(
  user: UserProfile,
  exId: string,
  exNameHint?: string
): PreviousExerciseHistory | null {
  return getRecentExerciseSessionsHistory(user, exId, exNameHint, 1)[0] || null;
}

export function calculateEstimated1RM(weight: number, reps: number): number {
  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(reps) ||
    weight <= 0 ||
    reps <= 0
  ) {
    return 0;
  }
  if (reps <= 1) {
    return Math.round(weight * 10) / 10;
  }
  const estimated = weight * (1 + reps / 30);
  return Math.round(estimated * 10) / 10;
}

export function getGlobalExerciseBaseline(
  user: UserProfile,
  exId: string,
  options?: {
    exName?: string;
    isCardio?: boolean;
    isBodyweight?: boolean;
  }
): {
  bestPr: number;
  bestOneRm: number;
  hasPriorRecord: boolean;
} {
  const def = getExerciseById(exId, user);
  const isCardio = options?.isCardio ?? Boolean(def?.isCardio);
  const isBodyweight = options?.isBodyweight ?? Boolean(def?.isBodyweight);
  const { ids, normName } = getMatchingExerciseIds(
    user,
    exId,
    options?.exName || def?.name
  );

  let bestPr = 0;
  let bestOneRm = 0;
  let hasPriorRecord = false;

  for (const id of ids) {
    const prVal = Number(user.prs?.[id] || 0);
    if (Number.isFinite(prVal) && prVal > 0) {
      hasPriorRecord = true;
      if (prVal > bestPr) bestPr = prVal;
    }
    if (!isCardio) {
      const rmVal = Number(user.oneRmRecords?.[id] || 0);
      if (Number.isFinite(rmVal) && rmVal > 0) {
        hasPriorRecord = true;
        const rounded = Math.round(rmVal * 10) / 10;
        if (rounded > bestOneRm) bestOneRm = rounded;
      }
    }
  }

  for (const entry of user.history || []) {
    for (const ex of entry.exercises || []) {
      const exDef = getExerciseById(ex.exId, user);
      const entryName = ex.exName || exDef?.name || '';
      const matches =
        ids.has(ex.exId) ||
        (Boolean(normName) &&
          Boolean(entryName) &&
          normalizeExerciseKey(entryName) === normName);
      if (!matches) continue;

      const doneSets = (ex.sets || []).filter(
        (s) => s.done && s.setType !== 'warmup'
      );
      if (doneSets.length > 0) {
        hasPriorRecord = true;
      }
      for (const s of doneSets) {
        const score = computeSetPrScore(
          s.weight,
          s.reps,
          isCardio || Boolean(exDef?.isCardio),
          isBodyweight || Boolean(exDef?.isBodyweight)
        );
        if (score > bestPr) bestPr = score;
        if (!isCardio && !exDef?.isCardio) {
          const est = calculateEstimated1RM(
            Number(s.weight) || 0,
            Number(s.reps) || 0
          );
          if (est > bestOneRm) bestOneRm = est;
        }
      }
    }
  }

  return {
    bestPr,
    bestOneRm,
    hasPriorRecord,
  };
}

export function getBestOneRmFromHistory(
  user: UserProfile,
  exId: string,
  isCardio = false,
  exNameHint?: string
): number {
  if (isCardio) return 0;
  const { ids, normName } = getMatchingExerciseIds(user, exId, exNameHint);
  let best = 0;
  const hist = user.history || [];
  for (const entry of hist) {
    for (const ex of entry.exercises || []) {
      const exDef = getExerciseById(ex.exId, user);
      const entryName = ex.exName || exDef?.name || '';
      const matches =
        ids.has(ex.exId) ||
        (Boolean(normName) &&
          Boolean(entryName) &&
          normalizeExerciseKey(entryName) === normName);
      if (!matches) continue;
      for (const s of ex.sets || []) {
        if (!s.done) continue;
        const est = calculateEstimated1RM(
          Number(s.weight) || 0,
          Number(s.reps) || 0
        );
        if (est > best) best = est;
      }
    }
  }
  return best;
}

export function getBestOneRmForExercise(
  user: UserProfile,
  exId: string,
  isCardio = false,
  exNameHint?: string
): number {
  if (isCardio) return 0;
  const { ids } = getMatchingExerciseIds(user, exId, exNameHint);
  let stored = 0;
  for (const id of ids) {
    const val = Number(user.oneRmRecords?.[id] || 0);
    if (Number.isFinite(val) && val > stored) stored = val;
  }
  const fromHistory = getBestOneRmFromHistory(user, exId, isCardio, exNameHint);
  return Math.max(
    stored > 0 ? Math.round(stored * 10) / 10 : 0,
    fromHistory
  );
}

export function getAllOneRmRecordEntries(
  user: UserProfile
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [exId, val] of Object.entries(user.oneRmRecords || {})) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) {
      out[exId] = Math.round(num * 10) / 10;
    }
  }
  for (const entry of user.history || []) {
    for (const ex of entry.exercises || []) {
      const exDef = getExerciseById(ex.exId, user);
      if (exDef?.isCardio) continue;
      for (const s of ex.sets || []) {
        if (!s.done) continue;
        const est = calculateEstimated1RM(
          Number(s.weight) || 0,
          Number(s.reps) || 0
        );
        if (est > (out[ex.exId] || 0)) {
          out[ex.exId] = est;
        }
      }
    }
  }
  return out;
}

export interface GlobalRecordDisplayEntry {
  key: string;
  exId: string;
  name: string;
  pr: number;
  oneRm: number;
  isCardio: boolean;
  isBodyweight: boolean;
}

export function getGlobalDisplayRecords(
  user: UserProfile
): GlobalRecordDisplayEntry[] {
  const oneRmMap = getAllOneRmRecordEntries(user);
  const allIds = Array.from(
    new Set([...Object.keys(user.prs || {}), ...Object.keys(oneRmMap)])
  );
  const byNormKey = new Map<string, GlobalRecordDisplayEntry>();

  for (const exId of allIds) {
    const ex = getExerciseById(exId, user);
    const fallbackName =
      ex?.name || getExerciseNameByAnyId(user, exId) || '';
    if (!fallbackName) continue;
    const normKey = normalizeExerciseKey(fallbackName) || exId;
    const prVal = Number(user.prs?.[exId] || 0);
    const oneRmVal = ex?.isCardio ? 0 : Number(oneRmMap[exId] || 0);
    if (prVal <= 0 && oneRmVal <= 0) continue;

    const existing = byNormKey.get(normKey);
    if (!existing) {
      byNormKey.set(normKey, {
        key: normKey,
        exId,
        name: fallbackName,
        pr: prVal,
        oneRm: oneRmVal,
        isCardio: Boolean(ex?.isCardio),
        isBodyweight: Boolean(ex?.isBodyweight),
      });
    } else {
      existing.pr = Math.max(existing.pr, prVal);
      existing.oneRm = Math.max(existing.oneRm, oneRmVal);
    }
  }

  return Array.from(byNormKey.values());
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function playAnimeRestSequence(ctx: AudioContext): void {
  const now = ctx.currentTime;

  // Energetic ascending anime aura sweep
  const sweep = ctx.createOscillator();
  const sweepGain = ctx.createGain();
  sweep.type = 'triangle';
  sweep.frequency.setValueAtTime(330, now);
  sweep.frequency.exponentialRampToValueAtTime(660, now + 0.11);
  sweep.frequency.exponentialRampToValueAtTime(990, now + 0.22);
  sweepGain.gain.setValueAtTime(0.001, now);
  sweepGain.gain.linearRampToValueAtTime(0.075, now + 0.025);
  sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  sweep.connect(sweepGain);
  sweepGain.connect(ctx.destination);
  sweep.start(now);
  sweep.stop(now + 0.25);

  // Crisp rising two-chime anime ready signal (E5 -> B5 -> E6)
  const notes = [
    { freq: 659.25, start: 0.08, dur: 0.14, peak: 0.07 },
    { freq: 987.77, start: 0.16, dur: 0.16, peak: 0.075 },
    { freq: 1318.51, start: 0.24, dur: 0.22, peak: 0.085 },
  ];
  for (const n of notes) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);
    g.gain.setValueAtTime(0.001, now + n.start);
    g.gain.linearRampToValueAtTime(n.peak, now + n.start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.01);
  }
}

export function beepRestDone(): void {
  try {
    const ctx = getCombatAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          playAnimeRestSequence(ctx);
        })
        .catch(() => {
          // ignore mobile WebAudio restrictions
        });
      return;
    }
    playAnimeRestSequence(ctx);
  } catch {
    // ignore audio restrictions
  }
}

export function playStreakCelebrationSound(): void {
  try {
    const ctx = getCombatAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 587.33, start: 0, dur: 0.12, peak: 0.055 },
      { freq: 783.99, start: 0.09, dur: 0.14, peak: 0.065 },
      { freq: 1174.66, start: 0.18, dur: 0.24, peak: 0.07 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.linearRampToValueAtTime(n.peak, now + n.start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }
  } catch {
    // ignore mobile WebAudio restrictions cleanly
  }
}

export function buildSmartRoutines(params: {
  goal: string;
  place: 'gym' | 'home' | 'calistenia';
  days: number;
  level: string;
  publish: boolean;
  username: string;
}): Routine[] {
  const { goal, place, days, level, publish, username } = params;
  const extraSets = level === 'avanzado' ? 4 : 3;
  const compSets = goal === 'powerlifting' || goal === 'fuerza' ? 5 : 4;

  type PoolTuple = [string, number, string];

  const pools: Record<'gym' | 'home' | 'calistenia', Record<string, PoolTuple[]>> = {
    gym: {
      push:
        goal === 'powerlifting'
          ? [
              ['f_bench_flat', compSets, '3-5'],
              ['f_close_bench', 4, '5-6'],
              ['f_ohp_bar', 4, '5-8'],
              ['m_incline_hs', 3, '8-10'],
              ['m_tricep_bar', 3, '10-12'],
            ]
          : goal === 'powerbuilding'
          ? [
              ['f_bench_flat', 4, '5-6'],
              ['m_incline_hs', 3, '8-10'],
              ['f_db_ohp', 3, '8-10'],
              ['m_peck_deck', 3, '12-15'],
              ['m_cable_lat_raise', 4, '12-15'],
              ['m_tricep_rope', 3, '12'],
            ]
          : [
              ['m_incline_hs', extraSets, '8-10'],
              ['m_chest_press', 3, '10-12'],
              ['m_cable_cross_high', 3, '12-15'],
              ['m_shoulder_press', 3, '10'],
              ['m_lat_raise_mach', 4, '12-15'],
              ['m_tricep_oh_mach', 3, '12'],
            ],
      pull:
        goal === 'powerlifting'
          ? [
              ['f_deadlift', compSets, '3-5'],
              ['f_bar_row', 4, '6-8'],
              ['m_lat_pulldown_wide', 3, '8-10'],
              ['m_face_pull', 3, '15'],
              ['f_bar_curl', 3, '10'],
            ]
          : [
              ['m_lat_pulldown_wide', extraSets, '8-10'],
              ['m_chest_supp_row', extraSets, '10-12'],
              ['m_gironda_row', 3, '10-12'],
              ['m_rev_peck', 3, '15'],
              ['m_bicep_mach', 3, '10-12'],
              ['f_hammer_curl', 3, '12'],
            ],
      legs:
        goal === 'powerlifting'
          ? [
              ['f_back_squat', compSets, '3-5'],
              ['f_rdl', 4, '6-8'],
              ['m_leg_press_45', 3, '8-10'],
              ['m_seated_curl', 3, '10'],
              ['m_ab_crunch', 3, '12-15'],
            ]
          : [
              ['m_hack_squat', extraSets, '8-10'],
              ['f_rdl', 3, '8-10'],
              ['m_leg_press_45', 3, '12'],
              ['m_leg_ext', 3, '12-15'],
              ['m_lying_curl', 3, '12'],
              ['m_calf_stand', 4, '15'],
            ],
      upper: [
        ['f_bench_flat', 4, goal === 'fuerza' ? '4-6' : '8-10'],
        ['m_lat_pulldown_wide', 4, '8-10'],
        ['m_low_row_iso', 3, '10'],
        ['m_shoulder_press', 3, '10'],
        ['m_cable_curl', 3, '12'],
        ['m_tricep_rope', 3, '12'],
      ],
      lower: [
        ['f_back_squat', 4, goal === 'fuerza' ? '4-6' : '8-10'],
        ['f_hip_thrust_bar', 4, '8-10'],
        ['m_seated_curl', 3, '12'],
        ['m_leg_ext', 3, '12-15'],
        ['m_calf_seat', 4, '15'],
        ['m_cable_crunch', 3, '15'],
      ],
      full: [
        ['m_leg_press_45', 3, '10-12'],
        ['m_chest_press', 3, '10-12'],
        ['m_gironda_row', 3, '10-12'],
        ['m_lat_raise_mach', 3, '12-15'],
        ['m_seated_curl', 3, '12'],
        ['c_stairmaster', 1, '15m'],
      ],
    },
    home: {
      push: [
        ['h_pushup', 4, '12-20'],
        ['h_pushup_dec', 3, '10-15'],
        ['h_pike_pushup', 3, '8-12'],
        ['h_pushup_diam', 3, '10-15'],
        ['h_kickback_home', 3, '12-15'],
      ],
      pull: [
        ['h_home_row', 4, '12'],
        ['h_sl_rdl', 3, '10-12'],
        ['h_plank', 3, '45s'],
        ['h_crunch', 3, '20'],
        ['h_mountain_climb', 3, '40s'],
      ],
      legs: [
        ['h_goblet_squat', 4, '12-15'],
        ['h_lunges_home', 4, '12'],
        ['h_sl_rdl', 3, '10'],
        ['h_air_squat', 3, '20'],
        ['h_burpees', 3, '12'],
      ],
      upper: [
        ['h_pushup', 4, '12-15'],
        ['h_home_row', 4, '12'],
        ['h_pike_pushup', 3, '10'],
        ['h_pushup_diam', 3, '10'],
        ['h_plank', 3, '45s'],
      ],
      lower: [
        ['h_goblet_squat', 4, '15'],
        ['h_lunges_home', 3, '12'],
        ['h_sl_rdl', 3, '12'],
        ['h_burpees', 3, '10'],
        ['h_side_plank', 3, '35s'],
      ],
      full: [
        ['h_air_squat', 3, '20'],
        ['h_pushup', 3, '12-15'],
        ['h_home_row', 3, '12'],
        ['h_lunges_home', 3, '12'],
        ['h_burpees', 3, '10'],
        ['h_plank', 3, '45s'],
      ],
    },
    calistenia: {
      push: [
        ['cal_dips', 4, '8-12'],
        ['cal_hspu', 3, '5-8'],
        ['cal_planche', 4, '15s'],
        ['h_pushup_diam', 3, '12-15'],
        ['cal_lsit', 3, '20s'],
      ],
      pull: [
        ['cal_muscleup', 3, '3-6'],
        ['cal_pullup', 4, '8-12'],
        ['cal_front_lever', 4, '15s'],
        ['cal_aust_row', 3, '12-15'],
        ['cal_toes_bar', 3, '10'],
      ],
      legs: [
        ['cal_pistol', 4, '6-8'],
        ['cal_bulg_bw', 4, '12'],
        ['h_air_squat', 3, '25'],
        ['cal_dragon_flag', 3, '6-8'],
      ],
      upper: [
        ['cal_weighted_pull', 4, '6-8'],
        ['cal_dips', 4, '10'],
        ['cal_aust_row', 3, '12'],
        ['cal_hspu', 3, '6'],
        ['cal_lsit', 3, '20s'],
      ],
      lower: [
        ['cal_pistol', 4, '8'],
        ['cal_bulg_bw', 4, '12'],
        ['cal_toes_bar', 3, '12'],
        ['cal_dragon_flag', 3, '6'],
      ],
      full: [
        ['cal_pullup', 4, '8'],
        ['cal_dips', 4, '10'],
        ['cal_pistol', 3, '6'],
        ['cal_aust_row', 3, '12'],
        ['cal_lsit', 3, '20s'],
      ],
    },
  };

  const p = pools[place];
  const goalLabels: Record<string, string> = {
    hipertrofia: 'Hipertrofia',
    powerbuilding: 'Powerbuilding',
    powerlifting: 'Powerlifting',
    fuerza: 'Fuerza',
    calistenia: 'Calistenia',
    definicion: 'Definición',
  };
  const tag = goalLabels[goal] || 'Pro';

  let plan: { title: string; list: PoolTuple[] }[] = [];
  if (days === 2) {
    plan = [
      { title: `Día A: Full Body (${tag})`, list: p.full },
      {
        title: `Día B: Torso/Pierna Mix (${tag})`,
        list: [...p.upper.slice(0, 3), ...p.lower.slice(0, 3)],
      },
    ];
  } else if (days === 3) {
    plan = [
      { title: `Día 1: Empuje / Push (${tag})`, list: p.push },
      { title: `Día 2: Tirón / Pull (${tag})`, list: p.pull },
      { title: `Día 3: Piernas (${tag})`, list: p.legs },
    ];
  } else if (days === 4) {
    plan = [
      { title: `Día 1: Torso A (${tag})`, list: p.upper },
      { title: `Día 2: Pierna A (${tag})`, list: p.lower },
      {
        title: `Día 3: Torso B (${tag})`,
        list: [...p.push.slice(0, 3), ...p.pull.slice(0, 3)],
      },
      { title: `Día 4: Pierna B (${tag})`, list: p.legs },
    ];
  } else if (days === 5) {
    plan = [
      { title: `Día 1: Empuje (${tag})`, list: p.push },
      { title: `Día 2: Tirón (${tag})`, list: p.pull },
      { title: `Día 3: Piernas (${tag})`, list: p.legs },
      { title: `Día 4: Torso Completo (${tag})`, list: p.upper },
      { title: `Día 5: Pierna & Core (${tag})`, list: p.lower },
    ];
  } else {
    plan = [
      { title: `Día 1: Push A (${tag})`, list: p.push },
      { title: `Día 2: Pull A (${tag})`, list: p.pull },
      { title: `Día 3: Legs A (${tag})`, list: p.legs },
      { title: `Día 4: Push B (${tag})`, list: p.push },
      { title: `Día 5: Pull B (${tag})`, list: p.pull },
      { title: `Día 6: Legs B (${tag})`, list: p.legs },
    ];
  }

  if (goal === 'definicion' && place === 'gym') {
    plan.forEach((d) => {
      d.list = [...d.list, ['c_airbike', 1, '12m']];
    });
  }

  const now = Date.now();
  return plan.map((d, i) => ({
    id: `ai_${now}_${i}`,
    name: d.title,
    published: publish,
    author: username,
    likes: 0,
    exercises: d.list.map(([exId, sets, targetReps]) => ({
      exId,
      sets,
      targetReps,
    })),
  }));
}

export interface TrainingStyleOption {
  id: string;
  label: string;
  desc: string;
  icon: string;
}

export const TRAINING_STYLE_OPTIONS: TrainingStyleOption[] = [
  {
    id: 'hipertrofia',
    label: 'Hipertrofia',
    desc: 'Estética, volumen y masa muscular',
    icon: '💪',
  },
  {
    id: 'powerlifting',
    label: 'Powerlifting',
    desc: 'Sentadilla, Press Banca y Peso Muerto',
    icon: '🏋️',
  },
  {
    id: 'calistenia',
    label: 'Calistenia',
    desc: 'Dominadas, fondos y peso corporal',
    icon: '🤸',
  },
  {
    id: 'powerbuilding',
    label: 'Powerbuilding',
    desc: 'Fuerza en básicos + estética muscular',
    icon: '⚡',
  },
  {
    id: 'fuerza',
    label: 'Fuerza Máxima',
    desc: 'Cargas altas y récords personales',
    icon: '🪨',
  },
  {
    id: 'definicion',
    label: 'Definición',
    desc: 'Quema de grasa y tono muscular',
    icon: '🔥',
  },
  {
    id: 'casa',
    label: 'Entrenar en Casa',
    desc: 'Sin máquinas ni gimnasio',
    icon: '🏠',
  },
  {
    id: 'crossfit',
    label: 'CrossTraining / HIIT',
    desc: 'Circuitos metabólicos intensos',
    icon: '⏱️',
  },
  {
    id: 'funcional',
    label: 'Funcional & Atlético',
    desc: 'Potencia, agilidad y rendimiento',
    icon: '🏃',
  },
  {
    id: 'cardio',
    label: 'Cardio & Resistencia',
    desc: 'Running, bici, remo y escaladora',
    icon: '🫀',
  },
  {
    id: 'artes_marciales',
    label: 'Artes Marciales / Boxeo',
    desc: 'Explosividad, core y aguante',
    icon: '🥊',
  },
  {
    id: 'movilidad',
    label: 'Movilidad & Core',
    desc: 'Abdomen fuerte, postura y salud',
    icon: '🧘',
  },
];

export function assignCharacterBySex(
  sex: AthleteSex,
  email: string,
  currentCharId?: string
): CharacterDef {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const desiredGender = sex === 'femenino' ? 'F' : 'M';

  if (normalizedEmail === EXCLUSIVE_GOKU_EMAIL && sex === 'masculino') {
    return getCharacterById('goku');
  }

  if (currentCharId) {
    const curr = getCharacterById(currentCharId);
    if (
      curr.gender === desiredGender &&
      (curr.id !== 'goku' || normalizedEmail === EXCLUSIVE_GOKU_EMAIL)
    ) {
      return curr;
    }
  }

  const pool =
    desiredGender === 'F'
      ? CHARACTERS.filter((c) => c.gender === 'F')
      : CHARACTERS.filter((c) => c.gender === 'M' && c.id !== 'goku');

  return pool[Math.floor(Math.random() * pool.length)] || CHARACTERS[0];
}

export function buildRoutinesFromOnboarding(
  setup: AthleteProfileSetup,
  username: string
): Routine[] {
  const months =
    setup.experienceUnit === 'años'
      ? setup.experienceValue * 12
      : setup.experienceValue;
  const level = months >= 24 ? 'avanzado' : months >= 6 ? 'intermedio' : 'principiante';

  const styles = setup.trainingStyles;
  const primaryGoal = styles.includes('powerlifting')
    ? 'powerlifting'
    : styles.includes('powerbuilding')
    ? 'powerbuilding'
    : styles.includes('fuerza')
    ? 'fuerza'
    : styles.includes('definicion')
    ? 'definicion'
    : 'hipertrofia';

  const place: 'gym' | 'home' | 'calistenia' =
    styles.includes('calistenia') && !styles.includes('hipertrofia') && !styles.includes('powerlifting')
      ? 'calistenia'
      : styles.includes('casa') && !styles.includes('hipertrofia') && !styles.includes('powerlifting')
      ? 'home'
      : 'gym';

  const baseRoutines = buildSmartRoutines({
    goal: primaryGoal,
    place,
    days: 3,
    level,
    publish: false,
    username,
  });

  const extraRoutines: Routine[] = [];
  const now = Date.now();

  if (styles.includes('calistenia') && place !== 'calistenia') {
    extraRoutines.push({
      id: `onb_cal_${now}`,
      name: 'Calistenia & Dominio Corporal',
      published: false,
      author: username,
      likes: 0,
      exercises: [
        { exId: 'cal_pullup', sets: 4, targetReps: '8-12' },
        { exId: 'cal_dips', sets: 4, targetReps: '10-12' },
        { exId: 'cal_pistol', sets: 3, targetReps: '6-8' },
        { exId: 'cal_lsit', sets: 3, targetReps: '20s' },
      ],
    });
  }

  if (
    styles.includes('cardio') ||
    styles.includes('crossfit') ||
    styles.includes('artes_marciales')
  ) {
    extraRoutines.push({
      id: `onb_cond_${now}`,
      name: 'Acondicionamiento, Cardio & Core',
      published: false,
      author: username,
      likes: 0,
      exercises: [
        { exId: 'h_burpees', sets: 4, targetReps: '12' },
        { exId: 'h_mountain_climb', sets: 3, targetReps: '40s' },
        { exId: 'm_ab_crunch', sets: 3, targetReps: '15' },
        { exId: 'c_airbike', sets: 1, targetReps: '15m' },
      ],
    });
  }

  return [...baseRoutines, ...extraRoutines];
}

export const STORY_DAY_MS = 24 * 60 * 60 * 1000;
export const STORY_WEEK_MS = STORY_DAY_MS;

export function getStoryDailyStatus(lastCompletedAt?: string | null): {
  canCompleteNewChapter: boolean;
  remainingMs: number;
  nextAvailableDate: Date | null;
  elapsedDays: number;
} {
  if (!lastCompletedAt) {
    return {
      canCompleteNewChapter: true,
      remainingMs: 0,
      nextAvailableDate: null,
      elapsedDays: 1,
    };
  }
  const ts = Date.parse(lastCompletedAt);
  if (!Number.isFinite(ts)) {
    return {
      canCompleteNewChapter: true,
      remainingMs: 0,
      nextAvailableDate: null,
      elapsedDays: 1,
    };
  }
  const nowDate = new Date();
  const lastDate = new Date(ts);
  const todayStart = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();
  const lastDayStart = new Date(
    lastDate.getFullYear(),
    lastDate.getMonth(),
    lastDate.getDate()
  ).getTime();
  const elapsedDays = Math.max(
    0,
    Math.floor((todayStart - lastDayStart) / STORY_DAY_MS)
  );
  const canCompleteNewChapter =
    elapsedDays >= 1 || nowDate.getTime() - ts >= STORY_DAY_MS;

  if (canCompleteNewChapter) {
    return {
      canCompleteNewChapter: true,
      remainingMs: 0,
      nextAvailableDate: null,
      elapsedDays: Math.max(1, elapsedDays),
    };
  }

  const nextMidnight = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate() + 1
  ).getTime();
  const remainingMs = Math.max(0, nextMidnight - nowDate.getTime());
  return {
    canCompleteNewChapter: false,
    remainingMs,
    nextAvailableDate: new Date(nextMidnight),
    elapsedDays: 0,
  };
}

export function formatDailyCountdown(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export const getStoryWeeklyStatus = getStoryDailyStatus;
export const formatWeeklyCountdown = formatDailyCountdown;

// =========================================================================
// Daily Streak Engine (Local Device Calendar Date — NO UTC, Sunday Paused)
// =========================================================================

export function toLocalDateKey(input: Date | string | number): string | null {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const dt = input instanceof Date ? input : new Date(input);
  const ms = dt.getTime();
  if (!Number.isFinite(ms)) return null;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalNoon(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function addLocalCalendarDays(dt: Date, delta: number): Date {
  const copy = new Date(dt.getTime());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

/**
 * Checks calendar days strictly between `earlierKey` and `laterKey`.
 * - Missing any Monday..Saturday (dayOfWeek !== 0) breaks the streak -> returns true.
 * - Gaps made purely of Sunday (dayOfWeek === 0) preserve the streak -> returns false.
 */
function readStreakShieldProtectedDates(username?: string | null): Set<string> {
  const out = new Set<string>();
  if (!username || typeof window === 'undefined') return out;
  try {
    const raw = window.localStorage.getItem(
      `animefit_streak_shield_v1_${username.toLowerCase()}`
    );
    if (!raw) return out;
    const parsed = JSON.parse(raw) as { protectedDates?: unknown };
    if (Array.isArray(parsed?.protectedDates)) {
      for (const d of parsed.protectedDates) {
        if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
          out.add(d);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return out;
}

export function didMissNonSundayWeekdayBetween(
  earlierKey: string,
  laterKey: string,
  protectedDates?: Set<string>
): boolean {
  if (earlierKey >= laterKey) return false;
  let cursor = addLocalCalendarDays(parseLocalNoon(earlierKey), 1);
  let guard = 0;
  while (guard < 4000) {
    guard++;
    const key = toLocalDateKey(cursor);
    if (!key || key >= laterKey) break;
    if (cursor.getDay() !== 0 && !protectedDates?.has(key)) {
      return true;
    }
    cursor = addLocalCalendarDays(cursor, 1);
  }
  return false;
}

function hasSundayStrictlyBetweenOrToday(
  earlierKey: string,
  laterKey: string
): boolean {
  if (earlierKey >= laterKey) return false;
  let cursor = addLocalCalendarDays(parseLocalNoon(earlierKey), 1);
  let guard = 0;
  while (guard < 4000) {
    guard++;
    const key = toLocalDateKey(cursor);
    if (!key || key > laterKey) break;
    if (cursor.getDay() === 0) {
      return true;
    }
    cursor = addLocalCalendarDays(cursor, 1);
  }
  return false;
}

export interface DailyStreakSummary {
  currentStreak: number;
  bestStreak: number;
  trainedToday: boolean;
  pausedOnSunday: boolean;
  pausedByShield?: boolean;
  lastWorkoutLocalDate: string | null;
}

export function computeDailyStreakSummary(
  userOrParams:
    | UserProfile
    | {
        username?: string;
        historyDates?: string[];
        dailyStreakCount?: number;
        dailyStreakBest?: number;
        dailyStreakLastDate?: string | null;
      },
  now: Date = new Date()
): DailyStreakSummary {
  const historyDates =
    'history' in userOrParams
      ? (userOrParams.history || []).map((h) => h.date)
      : userOrParams.historyDates || [];
  const storedCount = Math.max(0, Number(userOrParams.dailyStreakCount || 0) || 0);
  const storedBest = Math.max(0, Number(userOrParams.dailyStreakBest || 0) || 0);
  const storedLast = userOrParams.dailyStreakLastDate || null;

  const uniqueSet = new Set<string>();
  for (const raw of historyDates) {
    const k = toLocalDateKey(raw);
    if (k) uniqueSet.add(k);
  }
  if (storedLast) {
    const k = toLocalDateKey(storedLast);
    if (k) uniqueSet.add(k);
  }

  const dayKeys = Array.from(uniqueSet).sort((a, b) => (a > b ? -1 : 1));
  const todayKey = toLocalDateKey(now) || '';

  if (dayKeys.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: storedBest,
      trainedToday: false,
      pausedOnSunday: false,
      lastWorkoutLocalDate: null,
    };
  }

  const protectedDates = readStreakShieldProtectedDates(
    'username' in userOrParams ? userOrParams.username : undefined
  );

  // Compute run lengths across all recorded local workout days
  let runFromLatest = 1;
  for (let i = 1; i < dayKeys.length; i++) {
    if (!didMissNonSundayWeekdayBetween(dayKeys[i], dayKeys[i - 1], protectedDates)) {
      runFromLatest++;
    } else {
      break;
    }
  }

  // If history array was capped (e.g. latest 40-60 entries) and every entry connects,
  // honor persisted storedCount if it belongs to the same latest workout day.
  if (
    runFromLatest === dayKeys.length &&
    storedCount > runFromLatest &&
    storedLast === dayKeys[0]
  ) {
    runFromLatest = storedCount;
  }

  // Also compute historical max run for bestStreak
  let maxHistoricalRun = runFromLatest;
  let curRun = 1;
  for (let i = 1; i < dayKeys.length; i++) {
    if (!didMissNonSundayWeekdayBetween(dayKeys[i], dayKeys[i - 1], protectedDates)) {
      curRun++;
      if (curRun > maxHistoricalRun) maxHistoricalRun = curRun;
    } else {
      curRun = 1;
    }
  }

  const latestKey = dayKeys[0];
  const trainedToday = latestKey >= todayKey;
  const brokenBeforeToday =
    !trainedToday &&
    didMissNonSundayWeekdayBetween(latestKey, todayKey, protectedDates);

  const currentStreak = brokenBeforeToday ? 0 : runFromLatest;
  const pausedOnSunday =
    !brokenBeforeToday &&
    !trainedToday &&
    hasSundayStrictlyBetweenOrToday(latestKey, todayKey);
  const pausedByShield =
    !brokenBeforeToday &&
    !trainedToday &&
    (protectedDates.has(todayKey) ||
      Array.from(protectedDates).some((d) => d > latestKey && d <= todayKey));

  return {
    currentStreak,
    bestStreak: Math.max(storedBest, maxHistoricalRun, currentStreak),
    trainedToday,
    pausedOnSunday,
    pausedByShield,
    lastWorkoutLocalDate: latestKey,
  };
}

export function computeNextDailyStreakOnWorkout(
  user: UserProfile,
  now: Date = new Date()
): {
  prevStreak: number;
  nextStreak: number;
  bestStreak: number;
  localDateKey: string;
  pausedSundayToday: boolean;
} {
  const summary = computeDailyStreakSummary(user, now);
  const todayKey = toLocalDateKey(now) || '';
  const prevStreak = summary.currentStreak;

  if (summary.trainedToday) {
    const nextStreak = Math.max(1, prevStreak);
    return {
      prevStreak,
      nextStreak,
      bestStreak: Math.max(summary.bestStreak, nextStreak),
      localDateKey: todayKey,
      pausedSundayToday: false,
    };
  }

  if (prevStreak > 0) {
    const nextStreak = prevStreak + 1;
    return {
      prevStreak,
      nextStreak,
      bestStreak: Math.max(summary.bestStreak, nextStreak),
      localDateKey: todayKey,
      pausedSundayToday: summary.pausedOnSunday,
    };
  }

  return {
    prevStreak: 0,
    nextStreak: 1,
    bestStreak: Math.max(summary.bestStreak, 1),
    localDateKey: todayKey,
    pausedSundayToday: false,
  };
}

export function playEvolutionSound(evolved: boolean): void {
  try {
    const ctx = getCombatAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    if (evolved) {
      // Energetic power-up surge + ascending evolution chord
      const surge = ctx.createOscillator();
      const surgeGain = ctx.createGain();
      surge.type = 'sawtooth';
      surge.frequency.setValueAtTime(140, now);
      surge.frequency.exponentialRampToValueAtTime(520, now + 0.45);
      surgeGain.gain.setValueAtTime(0.001, now);
      surgeGain.gain.linearRampToValueAtTime(0.045, now + 0.08);
      surgeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      surge.connect(surgeGain);
      surgeGain.connect(ctx.destination);
      surge.start(now);
      surge.stop(now + 0.5);

      const notes = [
        { freq: 523.25, start: 0.25, dur: 0.16, peak: 0.06 },
        { freq: 659.25, start: 0.37, dur: 0.16, peak: 0.065 },
        { freq: 783.99, start: 0.49, dur: 0.18, peak: 0.07 },
        { freq: 1046.5, start: 0.62, dur: 0.36, peak: 0.08 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(n.peak, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      }
    } else {
      const notes = [
        { freq: 587.33, start: 0, dur: 0.14, peak: 0.05 },
        { freq: 880, start: 0.1, dur: 0.24, peak: 0.06 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(n.peak, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      }
    }
  } catch {
    // ignore WebAudio restrictions
  }
}

export function getSurvivalWaveXpReward(waveNumber: number): number {
  const w = Math.max(1, Math.floor(waveNumber));
  return Math.round(25 + w * 9 + Math.floor(w / 5) * 10);
}

export function computeSurvivalRecordXpReward(
  clearedWave: number,
  prevBestWave: number
): {
  xpEarned: number;
  isNewRecord: boolean;
  nextBestWave: number;
} {
  const wave = Math.max(1, Math.floor(clearedWave));
  const best = Math.max(0, Math.floor(prevBestWave || 0));
  if (wave <= best) {
    return {
      xpEarned: 0,
      isNewRecord: false,
      nextBestWave: best,
    };
  }
  let xpEarned = 0;
  for (let w = best + 1; w <= wave; w++) {
    xpEarned += getSurvivalWaveXpReward(w);
  }
  return {
    xpEarned,
    isNewRecord: true,
    nextBestWave: wave,
  };
}

export function computeWorkoutCoinReward(
  baseVolumeXp: number,
  surpassedExerciseCount: number
): number {
  return Math.max(
    8,
    8 +
      Math.min(14, Math.floor(Math.max(0, baseVolumeXp) / 14)) +
      Math.min(8, Math.max(0, surpassedExerciseCount) * 2)
  );
}

export function computeStoryCoinReward(chapterNumber: number): number {
  const num = Math.max(1, Math.floor(chapterNumber));
  return 14 + Math.min(16, Math.floor(num / 5));
}

export function computeSurvivalCoinReward(
  user: Pick<UserProfile, 'survivalDailyCoins'>,
  clearedWave: number,
  isNewRecord: boolean,
  dateKey: string = toShopLocalDateKey(new Date())
): {
  coinsEarned: number;
  nextTracker: { dateKey: string; coinsEarned: number };
} {
  const prevTracker = user.survivalDailyCoins;
  const usedToday =
    prevTracker && prevTracker.dateKey === dateKey
      ? Math.max(0, Number(prevTracker.coinsEarned || 0))
      : 0;
  const remainingCap = Math.max(0, DAILY_SURVIVAL_COIN_CAP - usedToday);
  const rawCoins = isNewRecord
    ? 5 + Math.min(11, clearedWave)
    : clearedWave >= 3
    ? 2
    : 1;
  const coinsEarned = Math.min(remainingCap, rawCoins);
  return {
    coinsEarned,
    nextTracker: {
      dateKey,
      coinsEarned: usedToday + coinsEarned,
    },
  };
}

export interface ShopTransactionResult {
  ok: boolean;
  error?: string;
  user?: UserProfile;
  balanceBefore: number;
  balanceAfter: number;
  deltaCoins: number;
  xpAdded?: number;
}

export function buyShopItemTransaction(
  user: UserProfile,
  itemId: string,
  dateKey: string = toShopLocalDateKey(new Date())
): ShopTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.coins || 0)));
  const rotation = getDailyShopRotation(dateKey);
  const item = rotation.items.find((i) => i.id === itemId);
  if (!item) {
    return {
      ok: false,
      error: 'Este objeto no está en la rotación diaria de hoy.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const boughtToday = getUserDailyShopPurchasesCount(user, dateKey);

  const currentInv = [...(user.inventory || [])];
  const existingIdx = currentInv.findIndex((e) => e.itemId === item.id);
  if (
    isSingleOwnershipCosmetic(item.category) &&
    existingIdx >= 0 &&
    currentInv[existingIdx].quantity > 0
  ) {
    return {
      ok: false,
      error: 'Ya posees este artículo estético en tu inventario.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  if (balanceBefore < item.price) {
    return {
      ok: false,
      error: `Necesitas ${item.price} monedas (tienes ${balanceBefore}).`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  if (existingIdx >= 0) {
    currentInv[existingIdx] = {
      ...currentInv[existingIdx],
      quantity: currentInv[existingIdx].quantity + 1,
      lastBuyPrice: item.price,
    };
  } else {
    currentInv.push({
      itemId: item.id,
      quantity: 1,
      lastBuyPrice: item.price,
    });
  }

  const balanceAfter = balanceBefore - item.price;
  const nextUser: UserProfile = {
    ...user,
    coins: balanceAfter,
    inventory: currentInv,
    shopDailyPurchases: {
      dateKey,
      itemsBought: boughtToday + 1,
    },
  };

  return {
    ok: true,
    user: nextUser,
    balanceBefore,
    balanceAfter,
    deltaCoins: -item.price,
  };
}

export function buyShopCharacterTransaction(
  user: UserProfile,
  charId: string,
  dateKey: string = toShopLocalDateKey(new Date())
): ShopTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.coins || 0)));
  const unlocked = getUnlockedCharacterIds(user);
  const rotation = getDailyShopRotation(dateKey, unlocked);
  const charDef =
    rotation.characters.find((c) => c.id === charId) ||
    CHARACTERS.find((c) => c.id === charId);
  if (!charDef) {
    return {
      ok: false,
      error: 'Guerrero no encontrado en el catálogo.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  if (unlocked.includes(charDef.id)) {
    return {
      ok: false,
      error: `Ya tienes desbloqueado a ${charDef.name}.`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  if (BATTLE_PASS_EXCLUSIVE_CHAR_IDS.has(charDef.id)) {
    const activeSeason = getActiveBattlePassSeason();
    const reqTier = activeSeason.charTierById[charDef.id];
    return {
      ok: false,
      error: reqTier
        ? `${charDef.name} es exclusivo del Pase de Batalla (${activeSeason.seasonName} · Nv.${reqTier}).`
        : `${charDef.name} es exclusivo del Pase de Batalla y rotará en una próxima temporada de 14 días.`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const isInDailyRotation = rotation.characters.some((c) => c.id === charDef.id);
  if (!isInDailyRotation) {
    return {
      ok: false,
      error: `Hoy solo se venden los 2 guerreros en rotación diaria. Vuelve mañana para ver nuevas ofertas.`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const price = getCharacterShopPrice(charDef);
  if (balanceBefore < price) {
    return {
      ok: false,
      error: `Necesitas ${price} monedas para reclutar a ${charDef.name}.`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const balanceAfter = balanceBefore - price;
  const nextUser: UserProfile = {
    ...user,
    coins: balanceAfter,
    unlockedChars: [...unlocked, charDef.id],
    // Always unlock newly bought characters in Phase 1 so they evolve with user progress
    charXpOffsets: {
      ...(user.charXpOffsets || {}),
      [charDef.id]: Math.max(0, Number(user.xp || 0)),
    },
  };

  return {
    ok: true,
    user: nextUser,
    balanceBefore,
    balanceAfter,
    deltaCoins: -price,
  };
}

export function sellInventoryItemTransaction(
  user: UserProfile,
  itemId: string
): ShopTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.coins || 0)));
  const currentInv = [...(user.inventory || [])];
  const idx = currentInv.findIndex((e) => e.itemId === itemId && e.quantity > 0);
  if (idx < 0) {
    return {
      ok: false,
      error: 'No tienes unidades disponibles para vender.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const def = getShopItemById(itemId);
  const buyPrice = currentInv[idx].lastBuyPrice ?? def?.price ?? 0;
  const refund = getResaleValue(buyPrice);

  const nextQty = currentInv[idx].quantity - 1;
  const nextInv =
    nextQty > 0
      ? currentInv.map((e, i) => (i === idx ? { ...e, quantity: nextQty } : e))
      : currentInv.filter((_, i) => i !== idx);

  // Unequip if no copies remain
  const eq = { ...(user.equippedCosmetics || {}) };
  if (nextQty <= 0) {
    if (eq.auraId === itemId) eq.auraId = null;
    if (eq.titleId === itemId) eq.titleId = null;
    if (eq.emblemId === itemId) eq.emblemId = null;
    if (eq.pvpIntroId === itemId) eq.pvpIntroId = null;
    if (eq.pvpFinisherId === itemId) eq.pvpFinisherId = null;
  }

  const balanceAfter = balanceBefore + refund;
  return {
    ok: true,
    user: {
      ...user,
      coins: balanceAfter,
      inventory: nextInv,
      equippedCosmetics: eq,
    },
    balanceBefore,
    balanceAfter,
    deltaCoins: refund,
  };
}

export function consumeInventoryItemTransaction(
  user: UserProfile,
  itemId: string
): ShopTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.coins || 0)));
  const currentInv = [...(user.inventory || [])];
  const idx = currentInv.findIndex((e) => e.itemId === itemId && e.quantity > 0);
  if (idx < 0) {
    return {
      ok: false,
      error: 'No te quedan unidades de este objeto.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaCoins: 0,
    };
  }

  const def = getShopItemById(itemId);
  const nextQty = currentInv[idx].quantity - 1;
  const nextInv =
    nextQty > 0
      ? currentInv.map((e, i) => (i === idx ? { ...e, quantity: nextQty } : e))
      : currentInv.filter((_, i) => i !== idx);

  let nextXp = Math.max(0, Number(user.xp || 0));
  let xpAdded = 0;
  if (def?.effectKind === 'xp' && (def.effectValue || 0) > 0) {
    xpAdded = Math.round(def.effectValue || 0);
    nextXp += xpAdded;
  }

  return {
    ok: true,
    user: {
      ...user,
      xp: nextXp,
      inventory: nextInv,
    },
    balanceBefore,
    balanceAfter: balanceBefore,
    deltaCoins: 0,
    xpAdded,
  };
}

export function equipCosmeticTransaction(
  user: UserProfile,
  itemId: string
): UserProfile {
  const def = getShopItemById(itemId);
  if (!def) return user;
  const owned = (user.inventory || []).some(
    (e) => e.itemId === itemId && e.quantity > 0
  );
  if (!owned) return user;

  const eq = { ...(user.equippedCosmetics || {}) };
  if (def.category === 'cosmetic_aura') {
    eq.auraId = eq.auraId === itemId ? null : itemId;
  } else if (def.category === 'cosmetic_title') {
    eq.titleId = eq.titleId === itemId ? null : itemId;
  } else if (def.category === 'cosmetic_emblem') {
    eq.emblemId = eq.emblemId === itemId ? null : itemId;
  } else if (def.category === 'pvp_intro') {
    eq.pvpIntroId = eq.pvpIntroId === itemId ? null : itemId;
  } else if (def.category === 'pvp_finisher') {
    eq.pvpFinisherId = eq.pvpFinisherId === itemId ? null : itemId;
  }
  return {
    ...user,
    equippedCosmetics: eq,
  };
}

export function computeStorySecondaryReward(chapterNumber: number): number {
  const num = Math.max(1, Math.floor(chapterNumber));
  return 18 + Math.min(22, Math.floor(num / 2));
}

function mapLegacyOrPostBossCheckpoint(n: number): number | null {
  const val = Math.floor(Number(n));
  if ((SAGA_CHECKPOINTS as readonly number[]).includes(val)) return val;
  if (val === 25) return 26;
  if (val === 50) return 51;
  if (val === 75) return 76;
  if (val === 100) return 76;
  return null;
}

export function getNormalizedSagaProgress(
  user: Pick<UserProfile, 'roomSagaProgress' | 'roomBestFloor' | 'roomBossMilestonesDefeated'>
): Record<string, SagaRoomProgressEntry> {
  const raw =
    user.roomSagaProgress && typeof user.roomSagaProgress === 'object'
      ? user.roomSagaProgress
      : {};
  const legacyBest = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const legacyMilestones = Array.isArray(user.roomBossMilestonesDefeated)
    ? user.roomBossMilestonesDefeated
        .map((n) => Math.floor(Number(n)))
        .filter((n) => Number.isFinite(n) && n > 0 && n <= TOTAL_WAVES_PER_SAGA)
    : [];

  const result: Record<string, SagaRoomProgressEntry> = {};
  for (let i = 0; i < ANIME_SAGAS.length; i += 1) {
    const saga = ANIME_SAGAS[i];
    const existing = raw[saga.id];
    const isSaga1 = saga.order === 1;
    const rawBest = Math.max(
      0,
      Math.min(
        TOTAL_WAVES_PER_SAGA,
        Math.floor(Number(existing?.bestWave || 0))
      )
    );
    const bestWave = isSaga1 ? Math.max(rawBest, Math.min(TOTAL_WAVES_PER_SAGA, legacyBest)) : rawBest;
    const completed = Boolean(existing?.completed) || bestWave >= TOTAL_WAVES_PER_SAGA;

    const bossSet = new Set<number>([
      ...(Array.isArray(existing?.bossMilestones)
        ? existing.bossMilestones
            .map((n) => Math.floor(Number(n)))
            .filter((n) => n >= 10 && n <= TOTAL_WAVES_PER_SAGA && isTowerBossWave(n))
        : []),
      ...(isSaga1 ? legacyMilestones : []),
    ]);

    const cpSet = new Set<number>();
    if (Array.isArray(existing?.checkpoints)) {
      for (const rawCp of existing.checkpoints) {
        const mapped = mapLegacyOrPostBossCheckpoint(rawCp);
        if (mapped !== null) cpSet.add(mapped);
      }
    }
    for (const cp of SAGA_CHECKPOINTS) {
      if (bestWave >= cp - 1 || bossSet.has(cp - 1)) {
        cpSet.add(cp);
      }
    }

    const prevSagaCompleted =
      saga.unlocksAfterSagaId ? Boolean(result[saga.unlocksAfterSagaId]?.completed) : true;
    const unlocked = isSaga1 || Boolean(existing?.unlocked) || prevSagaCompleted || bestWave > 0;

    result[saga.id] = {
      unlocked,
      bestWave,
      completed,
      checkpoints: Array.from(cpSet).sort((a, b) => a - b),
      bossMilestones: Array.from(bossSet).sort((a, b) => a - b),
    };
  }
  return result;
}

export function mergeSagaProgressMaps(
  a: Record<string, SagaRoomProgressEntry>,
  b: Record<string, SagaRoomProgressEntry>
): Record<string, SagaRoomProgressEntry> {
  const merged: Record<string, SagaRoomProgressEntry> = {};
  for (const saga of ANIME_SAGAS) {
    const ea = a[saga.id];
    const eb = b[saga.id];
    const bestWave = Math.max(
      Math.floor(Number(ea?.bestWave || 0)),
      Math.floor(Number(eb?.bestWave || 0))
    );
    const completed = Boolean(ea?.completed || eb?.completed || bestWave >= TOTAL_WAVES_PER_SAGA);
    const prevUnlocked = saga.unlocksAfterSagaId
      ? Boolean(merged[saga.unlocksAfterSagaId]?.completed)
      : true;
    const unlocked = Boolean(
      saga.order === 1 || ea?.unlocked || eb?.unlocked || prevUnlocked || bestWave > 0
    );
    const bossMilestones = Array.from(
      new Set([...(ea?.bossMilestones || []), ...(eb?.bossMilestones || [])])
    )
      .filter((n) => n >= 10 && n <= TOTAL_WAVES_PER_SAGA && isTowerBossWave(n))
      .sort((x, y) => x - y);
    const bossSet = new Set(bossMilestones);

    const cpSet = new Set<number>();
    for (const rawCp of [...(ea?.checkpoints || []), ...(eb?.checkpoints || [])]) {
      const mapped = mapLegacyOrPostBossCheckpoint(rawCp);
      if (mapped !== null) cpSet.add(mapped);
    }
    for (const cp of SAGA_CHECKPOINTS) {
      if (bestWave >= cp - 1 || bossSet.has(cp - 1)) cpSet.add(cp);
    }
    const checkpoints = Array.from(cpSet).sort((x, y) => x - y);

    merged[saga.id] = {
      unlocked,
      bestWave: Math.min(TOTAL_WAVES_PER_SAGA, bestWave),
      completed,
      checkpoints,
      bossMilestones,
    };
  }
  return merged;
}

export function computeCrossSagaCarryover(
  sagaProgress: Record<string, SagaRoomProgressEntry>,
  currentSagaId: string
): {
  completedSagas: number;
  unlockedSagas: number;
  otherCheckpoints: number;
  otherBossMilestones: number;
  carryoverKiPct: number;
  carryoverDmgBonusPct: number;
} {
  let completedSagas = 0;
  let unlockedSagas = 0;
  let otherCheckpoints = 0;
  let otherBossMilestones = 0;

  for (const saga of ANIME_SAGAS) {
    const entry = sagaProgress[saga.id];
    if (!entry) continue;
    if (entry.unlocked) unlockedSagas += 1;
    if (entry.completed) completedSagas += 1;
    if (saga.id !== currentSagaId) {
      otherCheckpoints += entry.checkpoints?.length || 0;
      otherBossMilestones += entry.bossMilestones?.length || 0;
    }
  }

  const currentBest = sagaProgress[currentSagaId]?.bestWave || 0;
  const carryoverKiPct = Math.min(
    75,
    completedSagas * 18 +
      otherCheckpoints * 6 +
      Math.min(18, otherBossMilestones * 2) +
      Math.min(15, Math.floor(currentBest / 20) * 5)
  );
  const carryoverDmgBonusPct = Math.min(
    24,
    completedSagas * 4 + Math.min(8, Math.floor(otherBossMilestones * 0.6))
  );

  return {
    completedSagas,
    unlockedSagas,
    otherCheckpoints,
    otherBossMilestones,
    carryoverKiPct,
    carryoverDmgBonusPct,
  };
}

export function getNormalizedTowerProgress(
  user: Pick<
    UserProfile,
    'towerSagaProgress' | 'towerBestFloor' | 'survivalBestWave' | 'roomSagaProgress'
  >
): Record<string, SagaRoomProgressEntry> {
  const raw =
    user.towerSagaProgress && typeof user.towerSagaProgress === 'object'
      ? user.towerSagaProgress
      : {};
  const legacyBest = Math.max(
    0,
    Math.floor(Number(user.towerBestFloor || user.survivalBestWave || 0))
  );
  const roomMap =
    user.roomSagaProgress && typeof user.roomSagaProgress === 'object'
      ? user.roomSagaProgress
      : {};

  const result: Record<string, SagaRoomProgressEntry> = {};
  for (let i = 0; i < ANIME_SAGAS.length; i += 1) {
    const saga = ANIME_SAGAS[i];
    const existing = raw[saga.id];
    const isSaga1 = saga.order === 1;
    const rawBest = Math.max(0, Math.floor(Number(existing?.bestWave || 0)));
    const bestWave = isSaga1 ? Math.max(rawBest, legacyBest) : rawBest;
    const completed = Boolean(existing?.completed) || bestWave >= TOTAL_WAVES_PER_SAGA;

    const bossSet = new Set<number>(
      Array.isArray(existing?.bossMilestones)
        ? existing.bossMilestones
            .map((n) => Math.floor(Number(n)))
            .filter((n) => n >= 5 && n % 5 === 0)
        : []
    );
    for (let f = 5; f <= bestWave; f += 5) {
      bossSet.add(f);
    }

    const cpSet = new Set<number>();
    if (Array.isArray(existing?.checkpoints)) {
      for (const rawCp of existing.checkpoints) {
        const val = Math.floor(Number(rawCp));
        if ((TOWER_CHECKPOINTS as readonly number[]).includes(val)) {
          cpSet.add(val);
        }
      }
    }
    for (const cp of TOWER_CHECKPOINTS) {
      if (bestWave >= cp - 1 || bossSet.has(cp - 1)) {
        cpSet.add(cp);
      }
    }

    const prevTowerProgress = saga.unlocksAfterSagaId
      ? result[saga.unlocksAfterSagaId]
      : null;
    const unlockedByPrevTower = Boolean(
      prevTowerProgress && (prevTowerProgress.completed || prevTowerProgress.bestWave >= 20)
    );
    const unlockedByRoomSaga = Boolean(roomMap[saga.id]?.unlocked);
    const unlocked =
      isSaga1 ||
      Boolean(existing?.unlocked) ||
      unlockedByPrevTower ||
      unlockedByRoomSaga ||
      bestWave > 0;

    result[saga.id] = {
      unlocked,
      bestWave,
      completed,
      checkpoints: Array.from(cpSet).sort((a, b) => a - b),
      bossMilestones: Array.from(bossSet).sort((a, b) => a - b),
    };
  }
  return result;
}

export function mergeTowerProgressMaps(
  a: Record<string, SagaRoomProgressEntry>,
  b: Record<string, SagaRoomProgressEntry>
): Record<string, SagaRoomProgressEntry> {
  const merged: Record<string, SagaRoomProgressEntry> = {};
  for (const saga of ANIME_SAGAS) {
    const ea = a[saga.id];
    const eb = b[saga.id];
    const bestWave = Math.max(
      Math.floor(Number(ea?.bestWave || 0)),
      Math.floor(Number(eb?.bestWave || 0))
    );
    const completed = Boolean(
      ea?.completed || eb?.completed || bestWave >= TOTAL_WAVES_PER_SAGA
    );
    const prevProgress = saga.unlocksAfterSagaId
      ? merged[saga.unlocksAfterSagaId]
      : null;
    const prevUnlocked = Boolean(
      prevProgress && (prevProgress.completed || prevProgress.bestWave >= 20)
    );
    const unlocked = Boolean(
      saga.order === 1 || ea?.unlocked || eb?.unlocked || prevUnlocked || bestWave > 0
    );
    const bossMilestones = Array.from(
      new Set([...(ea?.bossMilestones || []), ...(eb?.bossMilestones || [])])
    )
      .filter((n) => n >= 5 && n % 5 === 0)
      .sort((x, y) => x - y);

    const cpSet = new Set<number>();
    for (const rawCp of [...(ea?.checkpoints || []), ...(eb?.checkpoints || [])]) {
      const val = Math.floor(Number(rawCp));
      if ((TOWER_CHECKPOINTS as readonly number[]).includes(val)) cpSet.add(val);
    }
    for (const cp of TOWER_CHECKPOINTS) {
      if (bestWave >= cp - 1 || bossMilestones.includes(cp - 1)) cpSet.add(cp);
    }

    merged[saga.id] = {
      unlocked,
      bestWave,
      completed,
      checkpoints: Array.from(cpSet).sort((x, y) => x - y),
      bossMilestones,
    };
  }
  return merged;
}

export function computeTowerCrossSagaCarryover(
  towerProgress: Record<string, SagaRoomProgressEntry>,
  roomProgress: Record<string, SagaRoomProgressEntry>,
  currentSagaId: string
): {
  completedTowers: number;
  completedSagas: number;
  otherCheckpoints: number;
  inheritedMastery: number;
  inheritedStartStage: number;
  carryoverKiPct: number;
  carryoverDmgBonusPct: number;
} {
  let completedTowers = 0;
  let completedSagas = 0;
  let otherCheckpoints = 0;
  let roomBonusTowers = 0;

  for (const saga of ANIME_SAGAS) {
    const tEntry = towerProgress[saga.id];
    const rEntry = roomProgress[saga.id];
    if (tEntry) {
      completedTowers += Math.floor((tEntry.bestWave || 0) / 10);
      if (tEntry.completed) completedSagas += 1;
      if (saga.id !== currentSagaId) {
        otherCheckpoints += tEntry.checkpoints?.length || 0;
      }
    }
    if (rEntry && saga.id !== currentSagaId) {
      if (rEntry.completed) roomBonusTowers += 1;
      otherCheckpoints += Math.min(2, rEntry.checkpoints?.length || 0);
    }
  }

  const currentBest = towerProgress[currentSagaId]?.bestWave || 0;
  const inheritedMastery = Math.min(
    6,
    Math.floor(completedTowers / 2) + completedSagas + Math.floor(roomBonusTowers / 2)
  );
  // Al cambiar de saga o comenzar desde piso 1 siempre se vuelve a la forma Base (stage 0)
  const inheritedStartStage = 0;
  const carryoverKiPct = Math.min(
    80,
    completedSagas * 16 +
      otherCheckpoints * 6 +
      Math.min(20, completedTowers * 3) +
      Math.min(18, Math.floor(currentBest / 10) * 6)
  );
  const carryoverDmgBonusPct = Math.min(
    28,
    completedSagas * 4 + Math.min(12, completedTowers * 2)
  );

  return {
    completedTowers,
    completedSagas,
    otherCheckpoints,
    inheritedMastery,
    inheritedStartStage,
    carryoverKiPct,
    carryoverDmgBonusPct,
  };
}

export function computeTowerFloorClearReward(
  user: Pick<
    UserProfile,
    'towerBestFloor' | 'survivalBestWave' | 'towerSagaProgress' | 'roomSagaProgress'
  >,
  clearedFloor: number,
  sagaId = 'saga_01_konoha',
  rewardMultiplier = 1,
  clearedOnTime = false
): {
  baseSecondary: number;
  firstBossBonus: number;
  totalSecondaryEarned: number;
  isBossRoom: boolean;
  isFirstBossMilestone: boolean;
  isNewBestFloor: boolean;
  nextBestFloor: number;
  nextBossMilestones: number[];
  sagaId: string;
  sagaBestWave: number;
  unlockedCheckpoints: number[];
  newlyUnlockedCheckpoint: number | null;
  sagaCompletedNow: boolean;
  unlockedNextSagaId: string | null;
  unlockedNextSagaTitle: string | null;
  nextTowerProgress: Record<string, SagaRoomProgressEntry>;
  xpEarned: number;
  towerCompletedNow: boolean;
  blockCompletedNow: boolean;
} {
  const saga = getSagaById(sagaId);
  const floor = Math.max(1, Math.floor(clearedFloor));
  const blockCompletedNow = floor % 5 === 0;
  const towerCompletedNow = floor % 10 === 0;
  const isBossRoom = towerCompletedNow || blockCompletedNow;

  const towerProgress = getNormalizedTowerProgress(user);
  const prevEntry = towerProgress[saga.id] || {
    unlocked: saga.order === 1,
    bestWave: 0,
    completed: false,
    checkpoints: [],
    bossMilestones: [],
  };

  const prevSagaBest = prevEntry.bestWave;
  const isNewBestFloor = floor > prevSagaBest;
  const nextSagaBest = Math.max(prevSagaBest, floor);

  const isFirstBossMilestone = isBossRoom && !prevEntry.bossMilestones.includes(floor);
  const nextSagaMilestones = isFirstBossMilestone
    ? [...prevEntry.bossMilestones, floor].sort((a, b) => a - b)
    : [...prevEntry.bossMilestones];
  const milestoneSet = new Set(nextSagaMilestones);

  const cpSet = new Set(prevEntry.checkpoints);
  let newlyUnlockedCheckpoint: number | null = null;
  for (const cp of TOWER_CHECKPOINTS) {
    if (nextSagaBest >= cp - 1 || milestoneSet.has(cp - 1)) {
      if (!prevEntry.checkpoints.includes(cp) && newlyUnlockedCheckpoint === null) {
        newlyUnlockedCheckpoint = cp;
      }
      cpSet.add(cp);
    }
  }
  const nextCheckpoints = Array.from(cpSet).sort((a, b) => a - b);

  const wasCompleted = prevEntry.completed;
  const isCompletedNow = wasCompleted || floor >= TOTAL_WAVES_PER_SAGA;
  const sagaCompletedNow = !wasCompleted && isCompletedNow;

  const nextTowerProgress: Record<string, SagaRoomProgressEntry> = {
    ...towerProgress,
    [saga.id]: {
      unlocked: true,
      bestWave: nextSagaBest,
      completed: isCompletedNow,
      checkpoints: nextCheckpoints,
      bossMilestones: nextSagaMilestones,
    },
  };

  let unlockedNextSagaId: string | null = null;
  let unlockedNextSagaTitle: string | null = null;
  if (nextSagaBest >= 20 || isCompletedNow) {
    const nextSaga = ANIME_SAGAS.find((s) => s.unlocksAfterSagaId === saga.id);
    if (nextSaga) {
      const nextEntry = nextTowerProgress[nextSaga.id] || {
        unlocked: false,
        bestWave: 0,
        completed: false,
        checkpoints: [],
        bossMilestones: [],
      };
      if (!nextEntry.unlocked) {
        unlockedNextSagaId = nextSaga.id;
        unlockedNextSagaTitle = nextSaga.shortTitle;
      }
      nextTowerProgress[nextSaga.id] = {
        ...nextEntry,
        unlocked: true,
      };
    }
  }

  const prevBestOverall = Math.max(
    0,
    Math.floor(Number(user.towerBestFloor || user.survivalBestWave || 0))
  );
  const nextBestFloor = Math.max(prevBestOverall, nextSagaBest);

  const safeMult = Math.max(1, Math.min(3.5, Number(rewardMultiplier) || 1));
  const timedBonusMult = clearedOnTime ? 1.35 : 1;
  const sagaRewardMult = 1 + (saga.order - 1) * 0.06;
  const rawBaseSecondary = towerCompletedNow
    ? 5 + Math.min(8, Math.floor(floor / 14))
    : blockCompletedNow
    ? 3 + Math.min(4, Math.floor(floor / 20))
    : 1 + Math.min(3, Math.floor(floor / 22));
  const rawFirstBossBonus = isFirstBossMilestone
    ? (towerCompletedNow ? 7 : 3) + Math.min(10, Math.floor(floor * 0.1))
    : 0;
  const baseSecondary = Math.max(
    1,
    Math.round(rawBaseSecondary * sagaRewardMult * safeMult * timedBonusMult)
  );
  const firstBossBonus = Math.round(rawFirstBossBonus * sagaRewardMult);

  const xpEarned = isNewBestFloor
    ? getSurvivalWaveXpReward(floor)
    : Math.max(8, Math.round(getSurvivalWaveXpReward(floor) * 0.25 * safeMult));

  return {
    baseSecondary,
    firstBossBonus,
    totalSecondaryEarned: baseSecondary + firstBossBonus,
    isBossRoom,
    isFirstBossMilestone,
    isNewBestFloor,
    nextBestFloor,
    nextBossMilestones: nextSagaMilestones,
    sagaId: saga.id,
    sagaBestWave: nextSagaBest,
    unlockedCheckpoints: nextCheckpoints,
    newlyUnlockedCheckpoint,
    sagaCompletedNow,
    unlockedNextSagaId,
    unlockedNextSagaTitle,
    nextTowerProgress,
    xpEarned,
    towerCompletedNow,
    blockCompletedNow,
  };
}

export function isTowerBossWave(roomNum: number): boolean {
  const n = Math.floor(Number(roomNum) || 0);
  return n > 0 && (n % 10 === 0 || n % 25 === 0);
}

export function isTowerRespiteWave(roomNum: number): boolean {
  const n = Math.floor(Number(roomNum) || 0);
  return n > 0 && n % 5 === 0 && !isTowerBossWave(n);
}

export function getNextBossWaveAfter(roomNum: number): number {
  const start = Math.max(1, Math.floor(Number(roomNum) || 1) + 1);
  for (let w = start; w <= TOTAL_WAVES_PER_SAGA; w += 1) {
    if (isTowerBossWave(w)) return w;
  }
  return TOTAL_WAVES_PER_SAGA;
}

export function computeRoomClearSecondaryReward(
  user: Pick<UserProfile, 'roomBestFloor' | 'roomBossMilestonesDefeated' | 'roomSagaProgress'>,
  clearedRoom: number,
  sagaId = 'saga_01_konoha',
  rewardMultiplier = 1
): {
  baseSecondary: number;
  firstBossBonus: number;
  totalSecondaryEarned: number;
  isBossRoom: boolean;
  isFirstBossMilestone: boolean;
  isNewBestFloor: boolean;
  nextBestFloor: number;
  nextBossMilestones: number[];
  sagaId: string;
  sagaBestWave: number;
  unlockedCheckpoints: number[];
  newlyUnlockedCheckpoint: number | null;
  sagaCompletedNow: boolean;
  unlockedNextSagaId: string | null;
  unlockedNextSagaTitle: string | null;
  nextSagaProgress: Record<string, SagaRoomProgressEntry>;
} {
  const saga = getSagaById(sagaId);
  const room = Math.max(1, Math.min(TOTAL_WAVES_PER_SAGA, Math.floor(clearedRoom)));
  const isBossRoom = isTowerBossWave(room);
  const isRespiteRoom = isTowerRespiteWave(room);

  const sagaProgress = getNormalizedSagaProgress(user);
  const prevEntry = sagaProgress[saga.id] || {
    unlocked: saga.order === 1,
    bestWave: 0,
    completed: false,
    checkpoints: [],
    bossMilestones: [],
  };

  const prevSagaBest = prevEntry.bestWave;
  const isNewBestFloor = room > prevSagaBest;
  const nextSagaBest = Math.max(prevSagaBest, room);

  const isFirstBossMilestone = isBossRoom && !prevEntry.bossMilestones.includes(room);
  const nextSagaMilestones = isFirstBossMilestone
    ? [...prevEntry.bossMilestones, room].sort((a, b) => a - b)
    : [...prevEntry.bossMilestones];
  const milestoneSet = new Set(nextSagaMilestones);

  const cpSet = new Set(prevEntry.checkpoints);
  let newlyUnlockedCheckpoint: number | null = null;
  for (const cp of SAGA_CHECKPOINTS) {
    if (nextSagaBest >= cp - 1 || milestoneSet.has(cp - 1)) {
      if (!prevEntry.checkpoints.includes(cp) && newlyUnlockedCheckpoint === null) {
        newlyUnlockedCheckpoint = cp;
      }
      cpSet.add(cp);
    }
  }
  const nextCheckpoints = Array.from(cpSet).sort((a, b) => a - b);

  const wasCompleted = prevEntry.completed;
  const isCompletedNow = wasCompleted || room >= TOTAL_WAVES_PER_SAGA;
  const sagaCompletedNow = !wasCompleted && isCompletedNow;

  const nextSagaProgress: Record<string, SagaRoomProgressEntry> = {
    ...sagaProgress,
    [saga.id]: {
      unlocked: true,
      bestWave: nextSagaBest,
      completed: isCompletedNow,
      checkpoints: nextCheckpoints,
      bossMilestones: nextSagaMilestones,
    },
  };

  let unlockedNextSagaId: string | null = null;
  let unlockedNextSagaTitle: string | null = null;
  if (isCompletedNow) {
    const nextSaga = ANIME_SAGAS.find((s) => s.unlocksAfterSagaId === saga.id);
    if (nextSaga) {
      const nextEntry = nextSagaProgress[nextSaga.id] || {
        unlocked: false,
        bestWave: 0,
        completed: false,
        checkpoints: [],
        bossMilestones: [],
      };
      if (!nextEntry.unlocked) {
        unlockedNextSagaId = nextSaga.id;
        unlockedNextSagaTitle = nextSaga.shortTitle;
      }
      nextSagaProgress[nextSaga.id] = {
        ...nextEntry,
        unlocked: true,
      };
    }
  }

  const prevBestOverall = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const nextBestFloor = Math.max(prevBestOverall, nextSagaBest);
  const prevLegacyMilestones = Array.isArray(user.roomBossMilestonesDefeated)
    ? user.roomBossMilestonesDefeated
        .map((n) => Math.floor(Number(n)))
        .filter((n) => Number.isFinite(n) && n > 0)
    : [];
  const nextBossMilestones = Array.from(
    new Set([...prevLegacyMilestones, ...nextSagaMilestones])
  ).sort((a, b) => a - b);

  // Economically tight Berry rewards: farming requires multiple deliberate runs
  const safeMult = Math.max(1, Math.min(3, Number(rewardMultiplier) || 1));
  const sagaRewardMult = 1 + (saga.order - 1) * 0.05;
  const rawBaseSecondary = isBossRoom
    ? 4 + Math.min(6, Math.floor(room / 18))
    : isRespiteRoom
    ? 1
    : 1 + Math.min(2, Math.floor(room / 28));
  const rawFirstBossBonus = isFirstBossMilestone
    ? 6 + Math.min(12, Math.floor(room * 0.12)) + (room === 100 ? 10 : 0)
    : 0;
  const baseSecondary = Math.max(
    1,
    Math.round(rawBaseSecondary * sagaRewardMult * safeMult)
  );
  const firstBossBonus = Math.round(rawFirstBossBonus * sagaRewardMult);

  return {
    baseSecondary,
    firstBossBonus,
    totalSecondaryEarned: baseSecondary + firstBossBonus,
    isBossRoom,
    isFirstBossMilestone,
    isNewBestFloor,
    nextBestFloor,
    nextBossMilestones,
    sagaId: saga.id,
    sagaBestWave: nextSagaBest,
    unlockedCheckpoints: nextCheckpoints,
    newlyUnlockedCheckpoint,
    sagaCompletedNow,
    unlockedNextSagaId,
    unlockedNextSagaTitle,
    nextSagaProgress,
  };
}

export interface PetTransactionResult {
  ok: boolean;
  error?: string;
  user?: UserProfile;
  currency: 'coins' | 'secondary';
  balanceBefore: number;
  balanceAfter: number;
}

export function buyPetTransaction(
  user: UserProfile,
  petId: string,
  currency: 'coins' | 'secondary'
): PetTransactionResult {
  const pet = getMiniPetById(petId);
  const balanceBefore =
    currency === 'coins'
      ? Math.max(0, Math.floor(Number(user.coins || 0)))
      : Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));

  if (!pet) {
    return {
      ok: false,
      error: 'Mascota no encontrada en el catálogo.',
      currency,
      balanceBefore,
      balanceAfter: balanceBefore,
    };
  }

  const owned = getOwnedPetIds(user);
  if (owned.includes(pet.id)) {
    return {
      ok: false,
      error: `Ya desbloqueaste a ${pet.name}.`,
      currency,
      balanceBefore,
      balanceAfter: balanceBefore,
    };
  }

  const cost = currency === 'coins' ? pet.priceCoins : pet.priceSecondary;
  if (balanceBefore < cost) {
    const label = currency === 'coins' ? 'monedas' : SECONDARY_CURRENCY_NAME;
    return {
      ok: false,
      error: `Necesitas ${cost.toLocaleString('es-ES')} ${label} para ${pet.name} (tienes ${balanceBefore.toLocaleString('es-ES')}).`,
      currency,
      balanceBefore,
      balanceAfter: balanceBefore,
    };
  }

  const balanceAfter = balanceBefore - cost;
  const nextOwned = [...owned, pet.id];
  const nextUser: UserProfile = {
    ...user,
    ownedPets: nextOwned,
    equippedPetId: pet.id,
    ...(currency === 'coins'
      ? { coins: balanceAfter }
      : { secondaryCoins: balanceAfter }),
  };

  return {
    ok: true,
    user: nextUser,
    currency,
    balanceBefore,
    balanceAfter,
  };
}

export function equipPetTransaction(
  user: UserProfile,
  petId: string | null
): UserProfile {
  if (!petId) {
    return {
      ...user,
      equippedPetId: null,
    };
  }
  const pet = getMiniPetById(petId);
  if (!pet) return user;
  const owned = getOwnedPetIds(user);
  if (!owned.includes(pet.id)) return user;
  const nextId = user.equippedPetId === pet.id ? null : pet.id;
  return {
    ...user,
    equippedPetId: nextId,
  };
}

export function toggleFavoritePetTransaction(
  user: UserProfile,
  petId: string
): UserProfile {
  const pet = getMiniPetById(petId);
  if (!pet) return user;
  const owned = getOwnedPetIds(user);
  if (!owned.includes(pet.id)) return user;
  const currentFavs = Array.isArray(user.favoritePets)
    ? user.favoritePets.map(String)
    : [];
  const exists = currentFavs.includes(pet.id);
  const nextFavs = exists
    ? currentFavs.filter((id) => id !== pet.id)
    : Array.from(new Set([...currentFavs, pet.id]));
  return {
    ...user,
    favoritePets: nextFavs,
  };
}

export interface PetPackTransactionResult {
  ok: boolean;
  error?: string;
  user?: UserProfile;
  pet?: MiniPetDef;
  isDuplicate?: boolean;
  refundCoins?: number;
  refundSecondary?: number;
  shardsEarned?: number;
  masteryLevel?: number;
  maxedOut?: boolean;
  balanceBefore: number;
  balanceAfter: number;
}

export function openPetPackTransaction(
  user: UserProfile,
  packId: PetPackId,
  rng: () => number = Math.random
): PetPackTransactionResult {
  const packDef = getPetPackDefinition(packId);
  const costCoins = Math.max(0, Math.floor(Number(packDef.costCoins || 0)));
  const costSecondary = Math.max(0, Math.floor(Number(packDef.costSecondary || 0)));
  const useSecondaryCost = costSecondary > 0 && costCoins <= 0;

  const coinsBefore = Math.max(0, Math.floor(Number(user.coins || 0)));
  const secondaryBefore = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const balanceBefore = useSecondaryCost ? secondaryBefore : coinsBefore;

  if (useSecondaryCost) {
    if (secondaryBefore < costSecondary) {
      return {
        ok: false,
        error: `Necesitas ${costSecondary} ${SECONDARY_CURRENCY_ICON} ${SECONDARY_CURRENCY_NAME} para abrir ${packDef.title} (tienes ${secondaryBefore}).`,
        balanceBefore,
        balanceAfter: balanceBefore,
      };
    }
  } else if (coinsBefore < costCoins) {
    return {
      ok: false,
      error: `Necesitas ${costCoins} monedas para abrir ${packDef.title} (tienes ${coinsBefore}).`,
      balanceBefore,
      balanceAfter: balanceBefore,
    };
  }

  const eligibleSet = new Set(packDef.eligiblePetIds);
  const basePool = MINI_PETS_CATALOG.filter((p) => eligibleSet.has(p.id));
  const fullPool = basePool.length > 0 ? basePool : MINI_PETS_CATALOG;

  let scopedPool = fullPool;
  if (packDef.newWaveChancePct > 0 && packDef.newWaveChancePct < 100) {
    const wave2Pool = fullPool.filter((p) => p.wave === 2);
    const wave1Pool = fullPool.filter((p) => (p.wave ?? 1) === 1);
    const preferWave2 = rng() * 100 < packDef.newWaveChancePct;
    if (preferWave2 && wave2Pool.length > 0) {
      scopedPool = wave2Pool;
    } else if (!preferWave2 && wave1Pool.length > 0) {
      scopedPool = wave1Pool;
    }
  }

  // Roll explicit rarity from pack's rarityOdds table
  const rollPct = rng() * 100;
  let accPct = 0;
  let desiredRarity = packDef.rarityOdds[packDef.rarityOdds.length - 1]?.rarity || 'raro';
  for (const tier of packDef.rarityOdds) {
    accPct += tier.pct;
    if (rollPct <= accPct) {
      desiredRarity = tier.rarity;
      break;
    }
  }

  const owned = getOwnedPetIds(user);
  const ownedSet = new Set(owned);
  const rarityPool = scopedPool.filter((p) => p.rarity === desiredRarity);
  const fallbackRarityPool = fullPool.filter((p) => p.rarity === desiredRarity);
  const activeRarityPool = rarityPool.length > 0 ? rarityPool : fallbackRarityPool;
  const unownedInRarity = activeRarityPool.filter((p) => !ownedSet.has(p.id));
  const unownedInScoped = scopedPool.filter((p) => !ownedSet.has(p.id));

  const pool =
    unownedInRarity.length > 0 && rng() < 0.78
      ? unownedInRarity
      : unownedInScoped.length > 0 && rng() < 0.65
      ? unownedInScoped
      : activeRarityPool.length > 0
      ? activeRarityPool
      : scopedPool;

  const picked = pool[Math.floor(rng() * pool.length)] || fullPool[0];
  const coinsAfterCost = useSecondaryCost ? coinsBefore : coinsBefore - costCoins;
  const secondaryAfterCost = useSecondaryCost
    ? secondaryBefore - costSecondary
    : secondaryBefore;

  if (ownedSet.has(picked.id)) {
    const prevDups = Math.max(0, Math.floor(Number(user.petDuplicates?.[picked.id] || 0)));
    const prevLevel = getPetMasteryLevel(prevDups);
    const maxedOut = prevLevel >= 5;
    const nextDups = prevDups + 1;
    const masteryLevel = getPetMasteryLevel(nextDups);
    const baseShards =
      picked.rarity === 'mítico'
        ? 40
        : picked.rarity === 'legendario'
        ? 28
        : picked.rarity === 'épico'
        ? 20
        : picked.rarity === 'raro'
        ? 14
        : 10;
    const shardsEarned = maxedOut ? baseShards * 2 : baseShards;

    const baseRefundCoins =
      picked.rarity === 'mítico'
        ? 110
        : picked.rarity === 'legendario'
        ? 85
        : picked.rarity === 'épico'
        ? 65
        : picked.rarity === 'raro'
        ? 50
        : 40;
    const baseRefundSecondary =
      picked.rarity === 'mítico'
        ? 48
        : picked.rarity === 'legendario'
        ? 38
        : picked.rarity === 'épico'
        ? 28
        : picked.rarity === 'raro'
        ? 20
        : 16;

    const refundCoins = useSecondaryCost
      ? 0
      : maxedOut
      ? Math.round(baseRefundCoins * 1.25)
      : baseRefundCoins;
    const refundSecondary = useSecondaryCost
      ? maxedOut
        ? Math.round(baseRefundSecondary * 1.25)
        : baseRefundSecondary
      : 0;

    const nextCoins = coinsAfterCost + refundCoins;
    const nextSecondary = secondaryAfterCost + refundSecondary;
    const balanceAfter = useSecondaryCost ? nextSecondary : nextCoins;
    const prevShards = Math.max(0, Math.floor(Number(user.petShards || 0)));

    return {
      ok: true,
      user: {
        ...user,
        coins: nextCoins,
        secondaryCoins: nextSecondary,
        petDuplicates: {
          ...(user.petDuplicates || {}),
          [picked.id]: nextDups,
        },
        petShards: prevShards + shardsEarned,
      },
      pet: picked,
      isDuplicate: true,
      refundCoins,
      refundSecondary,
      shardsEarned,
      masteryLevel,
      maxedOut,
      balanceBefore,
      balanceAfter,
    };
  }

  const nextOwned = [...owned, picked.id];
  const nextIndicators = {
    ...(user.newContentIndicators || {}),
    pets: Array.from(new Set([...(user.newContentIndicators?.pets || []), picked.id])),
  };
  const balanceAfter = useSecondaryCost ? secondaryAfterCost : coinsAfterCost;

  return {
    ok: true,
    user: {
      ...user,
      coins: coinsAfterCost,
      secondaryCoins: secondaryAfterCost,
      ownedPets: nextOwned,
      equippedPetId: user.equippedPetId || picked.id,
      newContentIndicators: nextIndicators,
    },
    pet: picked,
    isDuplicate: false,
    refundCoins: 0,
    refundSecondary: 0,
    shardsEarned: 0,
    masteryLevel: 1,
    maxedOut: false,
    balanceBefore,
    balanceAfter,
  };
}

export interface AccessoryTransactionResult {
  ok: boolean;
  error?: string;
  user?: UserProfile;
  balanceBefore: number;
  balanceAfter: number;
  deltaSecondary: number;
  rolledItem?: AnimeAccessoryDef;
  isDuplicate?: boolean;
  duplicateBonusBerries?: number;
  newMasteryLevel?: number;
}

export function buyAccessoryShopItemTransaction(
  user: UserProfile,
  accessoryId: string,
  dateKey: string = toShopLocalDateKey(new Date()),
  opts?: { fromCatalog?: boolean }
): AccessoryTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const fromCatalog = Boolean(opts?.fromCatalog);
  const rotation = getDailyAccessoryShopRotation(dateKey);
  const item = fromCatalog
    ? getAccessoryById(accessoryId)
    : rotation.items.find((i) => i.id === accessoryId);

  if (!item) {
    return {
      ok: false,
      error: fromCatalog
        ? 'Accesorio no encontrado en el catálogo.'
        : 'Este accesorio no forma parte de la rotación diaria de hoy.',
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaSecondary: 0,
    };
  }

  const owned = getOwnedAccessoryIds(user);
  if (owned.includes(item.id)) {
    // Duplicate reinforcement: refund partial Berries & boost item mastery!
    const currentDupMap = { ...(user.accessoryDuplicates || {}) };
    const curLv = Math.max(0, Math.floor(Number(currentDupMap[item.id] || 0)));
    const boostCost = getAccessoryReinforceCost(item.price);
    if (curLv >= ACCESSORY_MAX_MASTERY) {
      return {
        ok: false,
        error: `${item.name} ya alcanzó Maestría máxima (Nv.${ACCESSORY_MAX_MASTERY}).`,
        balanceBefore,
        balanceAfter: balanceBefore,
        deltaSecondary: 0,
      };
    }
    if (balanceBefore < boostCost) {
      return {
        ok: false,
        error: `Necesitas ${boostCost} ${SECONDARY_CURRENCY_NAME} para reforzar este duplicado.`,
        balanceBefore,
        balanceAfter: balanceBefore,
        deltaSecondary: 0,
      };
    }
    const nextLv = curLv + 1;
    currentDupMap[item.id] = nextLv;
    const balanceAfter = balanceBefore - boostCost;
    return {
      ok: true,
      user: {
        ...user,
        secondaryCoins: balanceAfter,
        accessoryDuplicates: currentDupMap,
      },
      balanceBefore,
      balanceAfter,
      deltaSecondary: -boostCost,
      rolledItem: item,
      isDuplicate: true,
      newMasteryLevel: nextLv,
    };
  }

  const boughtToday = getUserAccessoryDailyPurchasesCount(user, dateKey);

  if (balanceBefore < item.price) {
    return {
      ok: false,
      error: `Necesitas ${item.price} ${SECONDARY_CURRENCY_NAME} (tienes ${balanceBefore}).`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaSecondary: 0,
    };
  }

  const balanceAfter = balanceBefore - item.price;
  const nextOwned = [...owned, item.id];
  const prevEq = { ...(user.equippedAccessories || {}) };
  const slotKey = getAccessorySlotKey(item.slot);
  const nextEq = prevEq[slotKey] ? prevEq : { ...prevEq, [slotKey]: item.id };

  return {
    ok: true,
    user: {
      ...user,
      secondaryCoins: balanceAfter,
      ownedAccessories: nextOwned,
      equippedAccessories: nextEq,
      accessoryShopDailyPurchases: fromCatalog
        ? user.accessoryShopDailyPurchases
        : {
            dateKey,
            itemsBought: boughtToday + 1,
          },
    },
    balanceBefore,
    balanceAfter,
    deltaSecondary: -item.price,
    rolledItem: item,
    isDuplicate: false,
  };
}

export function buyAccessorySupplyBoxTransaction(
  user: UserProfile,
  rng: () => number = Math.random
): AccessoryTransactionResult {
  const balanceBefore = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  if (balanceBefore < ACCESSORY_SUPPLY_CRATE_COST) {
    return {
      ok: false,
      error: `Necesitas ${ACCESSORY_SUPPLY_CRATE_COST} ${SECONDARY_CURRENCY_NAME} para invocar una pieza anime.`,
      balanceBefore,
      balanceAfter: balanceBefore,
      deltaSecondary: 0,
    };
  }

  const r = rng();
  const desiredRarity =
    r < 0.09
      ? 'legendario'
      : r < 0.30
      ? 'épico'
      : r < 0.65
      ? 'raro'
      : 'común';

  const owned = getOwnedAccessoryIds(user);
  const ownedSet = new Set(owned);
  const rarityPool = ANIME_ACCESSORIES.filter((a) => a.rarity === desiredRarity);
  const unownedPool = rarityPool.filter((a) => !ownedSet.has(a.id));
  const pool =
    unownedPool.length > 0 && rng() < 0.68
      ? unownedPool
      : rarityPool.length > 0
      ? rarityPool
      : ANIME_ACCESSORIES;

  const picked = pool[Math.floor(rng() * pool.length)] || ANIME_ACCESSORIES[0];
  const afterCost = balanceBefore - ACCESSORY_SUPPLY_CRATE_COST;

  if (ownedSet.has(picked.id)) {
    const compBerries =
      picked.rarity === 'legendario'
        ? 82
        : picked.rarity === 'épico'
        ? 62
        : picked.rarity === 'raro'
        ? 46
        : 32;
    const nextDups = { ...(user.accessoryDuplicates || {}) };
    const curLv = Math.max(0, Math.floor(Number(nextDups[picked.id] || 0)));
    const nextLv = Math.min(ACCESSORY_MAX_MASTERY, curLv + 1);
    const maxOverflowBerries = curLv >= ACCESSORY_MAX_MASTERY ? 25 : 0;
    nextDups[picked.id] = nextLv;
    const totalBonus = compBerries + maxOverflowBerries;
    const balanceAfter = afterCost + totalBonus;

    return {
      ok: true,
      user: {
        ...user,
        secondaryCoins: balanceAfter,
        accessoryDuplicates: nextDups,
      },
      balanceBefore,
      balanceAfter,
      deltaSecondary: balanceAfter - balanceBefore,
      rolledItem: picked,
      isDuplicate: true,
      duplicateBonusBerries: totalBonus,
      newMasteryLevel: nextLv,
    };
  }

  const nextOwned = [...owned, picked.id];
  const prevEq = { ...(user.equippedAccessories || {}) };
  const slotKey = getAccessorySlotKey(picked.slot);
  const nextEq = prevEq[slotKey] ? prevEq : { ...prevEq, [slotKey]: picked.id };

  return {
    ok: true,
    user: {
      ...user,
      secondaryCoins: afterCost,
      ownedAccessories: nextOwned,
      equippedAccessories: nextEq,
    },
    balanceBefore,
    balanceAfter: afterCost,
    deltaSecondary: -ACCESSORY_SUPPLY_CRATE_COST,
    rolledItem: picked,
    isDuplicate: false,
  };
}

export function equipAccessoryTransaction(
  user: UserProfile,
  accessoryId: string | null,
  slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
): UserProfile {
  if (!accessoryId) {
    if (!slotOverride) return user;
    return {
      ...user,
      equippedAccessories: {
        ...(user.equippedAccessories || {}),
        [slotOverride]: null,
      },
    };
  }
  const def = getAccessoryById(accessoryId);
  if (!def) return user;
  const owned = getOwnedAccessoryIds(user);
  if (!owned.includes(def.id)) return user;
  const slotKey = getAccessorySlotKey(def.slot);
  const currentEq = { ...(user.equippedAccessories || {}) };
  currentEq[slotKey] = currentEq[slotKey] === def.id ? null : def.id;
  return {
    ...user,
    equippedAccessories: currentEq,
  };
}

export function equipBestAccessoriesTransaction(
  user: UserProfile,
  targetSlot?: AccessorySlot
): {
  changed: boolean;
  user: UserProfile;
  changedSlots: AccessorySlot[];
  summaryText: string;
} {
  if (targetSlot) {
    const best = findBestAccessoryForSlot(user, targetSlot);
    if (!best) {
      return {
        changed: false,
        user,
        changedSlots: [],
        summaryText: `No tienes piezas para ${ACCESSORY_SLOT_LABELS[targetSlot]}.`,
      };
    }
    const slotKey = getAccessorySlotKey(targetSlot);
    const currentId = user.equippedAccessories?.[slotKey];
    if (currentId === best.id) {
      return {
        changed: false,
        user,
        changedSlots: [],
        summaryText: `${best.icon} ${best.name} ya es tu mejor pieza en ${ACCESSORY_SLOT_SHORT_LABELS[targetSlot]}.`,
      };
    }
    const nextUser: UserProfile = {
      ...user,
      equippedAccessories: {
        ...(user.equippedAccessories || {}),
        [slotKey]: best.id,
      },
    };
    return {
      changed: true,
      user: nextUser,
      changedSlots: [targetSlot],
      summaryText: `${best.icon} Equipado en ${ACCESSORY_SLOT_SHORT_LABELS[targetSlot]}: ${best.name}.`,
    };
  }

  const result = computeBestAccessoryLoadout(user);
  if (result.changedSlots.length === 0) {
    return {
      changed: false,
      user,
      changedSlots: [],
      summaryText:
        result.equippedItems.length > 0
          ? 'Ya tienes equipada la combinación óptima de accesorios.'
          : 'Todavía no tienes accesorios en tu inventario.',
    };
  }

  const nextUser: UserProfile = {
    ...user,
    equippedAccessories: result.equippedAccessories,
  };
  const updatedNames = result.changedSlots
    .slice(0, 3)
    .map((slot) => {
      const def = getAccessoryById(result.equippedAccessories[getAccessorySlotKey(slot)]);
      return def ? `${def.icon} ${def.name}` : ACCESSORY_SLOT_SHORT_LABELS[slot];
    })
    .join(', ');
  const moreCount = result.changedSlots.length > 3 ? ` (+${result.changedSlots.length - 3})` : '';
  return {
    changed: true,
    user: nextUser,
    changedSlots: result.changedSlots,
    summaryText: `⚡ Optimización (${result.changedSlots.length} slots): ${updatedNames}${moreCount} · Poder ${result.summary.powerScore}`,
  };
}

export const FURY_MODE_DURATION_MS = 6 * 60 * 60 * 1000;
export const FURY_MODE_ATK_BONUS_PCT = 18;

export function getLevelCombatScalars(level: number): {
  baseHp: number;
  baseAtk: number;
} {
  const lv = Math.max(1, Math.min(150, Math.floor(level || 1)));
  let hp = 180;
  let atk = 24;
  for (let i = 2; i <= lv; i += 1) {
    if (i <= 20) {
      hp += 18;
      atk += 4.2;
    } else if (i <= 50) {
      hp += 22;
      atk += 4.8;
    } else if (i <= 100) {
      hp += 26;
      atk += 5.4;
    } else {
      hp += 28;
      atk += 5.8;
    }
  }
  return {
    baseHp: Math.round(hp),
    baseAtk: Math.round(atk),
  };
}

export function getLevelStatGainDelta(
  prevLevel: number,
  newLevel: number,
  prevStageIndex = 0,
  newStageIndex = 0
): { hpGain: number; atkGain: number } {
  const before = getLevelCombatScalars(prevLevel);
  const after = getLevelCombatScalars(newLevel);
  const stageDiff = Math.max(0, newStageIndex - prevStageIndex);
  return {
    hpGain: Math.max(0, after.baseHp - before.baseHp + stageDiff * 35),
    atkGain: Math.max(0, after.baseAtk - before.baseAtk + stageDiff * 6),
  };
}

export function isFuryModeActive(
  user: Pick<UserProfile, 'furyMode'> | null | undefined,
  now = Date.now()
): boolean {
  const exp = Number(user?.furyMode?.expiresAt || 0);
  return Number.isFinite(exp) && exp > now;
}

export function getFuryRemainingMs(
  user: Pick<UserProfile, 'furyMode'> | null | undefined,
  now = Date.now()
): number {
  const exp = Number(user?.furyMode?.expiresAt || 0);
  if (!Number.isFinite(exp) || exp <= now) return 0;
  return exp - now;
}

export function activateFuryModeState(
  workoutName?: string,
  now = Date.now()
): FuryModeState {
  return {
    startedAt: now,
    expiresAt: now + FURY_MODE_DURATION_MS,
    atkBonusPct: FURY_MODE_ATK_BONUS_PCT,
    sourceWorkoutName: workoutName,
  };
}

export function formatFuryCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computePlayerCombatScaling(
  user: Pick<
    UserProfile,
    'charId' | 'xp' | 'charXpOffsets' | 'workoutsDone' | 'prs' | 'furyMode'
  >,
  now = Date.now()
): PlayerCombatScaling {
  const lv = getLevelInfo(user.xp);
  const stage = getActiveCharacterStage(user);
  const scalars = getLevelCombatScalars(lv.level);
  const workoutsDone = Math.max(0, Math.floor(Number(user.workoutsDone || 0)));
  const prsCount = Object.keys(user.prs || {}).length;

  const workoutsHp = Math.min(480, Math.round(workoutsDone * 4.5));
  const workoutsAtk = Math.round(
    Math.min(24, workoutsDone * 1.2) +
      Math.max(0, Math.min(46, (workoutsDone - 20) * 0.48))
  );
  const prsHp = Math.min(240, prsCount * 8);
  const prsAtk = Math.min(42, Math.round(prsCount * 1.5));
  const stageHp = stage.stageIndex * 35;
  const stageAtk = stage.stageIndex * 6;

  const maxHp = Math.round(scalars.baseHp + workoutsHp + prsHp + stageHp);
  const atkWithoutFury = Math.round(scalars.baseAtk + workoutsAtk + prsAtk + stageAtk);
  const furyRemainingMs = getFuryRemainingMs(user, now);
  const furyActive = furyRemainingMs > 0;
  const furyAtkBonusPct = furyActive
    ? Math.max(10, Math.floor(Number(user.furyMode?.atkBonusPct || FURY_MODE_ATK_BONUS_PCT)))
    : 0;
  const atk = furyActive
    ? Math.round(atkWithoutFury * (1 + furyAtkBonusPct / 100))
    : atkWithoutFury;

  return {
    level: lv.level,
    stageIndex: stage.stageIndex,
    baseHp: scalars.baseHp,
    baseAtk: scalars.baseAtk,
    maxHp,
    atkWithoutFury,
    atk,
    furyActive,
    furyAtkBonusPct,
    furyRemainingMs,
    furyExpiresAt: furyActive ? Number(user.furyMode?.expiresAt || 0) : null,
  };
}

export function computeEffectiveWarriorStatsSummary(
  user: Pick<
    UserProfile,
    | 'charId'
    | 'xp'
    | 'charXpOffsets'
    | 'workoutsDone'
    | 'prs'
    | 'furyMode'
    | 'equippedAccessories'
    | 'accessoryDuplicates'
  >,
  now = Date.now()
) {
  const scaling = computePlayerCombatScaling(user, now);
  const loadout = computeAccessoryLoadoutSummary(user.equippedAccessories, user);
  const equipHp = Math.round(loadout.totalStats.hp || 0);
  const equipAtk = Math.round(loadout.totalStats.atk || 0);
  const equipDef = Math.round(loadout.totalStats.def || 0);
  const equipCrit = Math.round(loadout.totalStats.critPct || 0);
  const equipAtkSpeedPct = Math.round(loadout.totalStats.atkSpeedPct || 0);
  const equipMoveSpeedPct = Math.round(loadout.totalStats.moveSpeedPct || 0);
  const activeSets = loadout.setProgress.filter((sp) => sp.activeTiers.length > 0);
  return {
    scaling,
    loadout,
    equipHp,
    equipAtk,
    equipDef,
    equipCrit,
    equipAtkSpeedPct,
    equipMoveSpeedPct,
    totalHpWithEquip: scaling.maxHp + equipHp,
    totalAtkWithEquip: scaling.atk + equipAtk,
    totalAtkWithoutFuryWithEquip: scaling.atkWithoutFury + equipAtk,
    activeSets,
    activeSynergiesCount: loadout.activeSynergiesCount,
  };
}

export function playBodegaChestSound(
  phase: 'focus' | 'shake' | 'burst' | 'reveal' | 'warrior'
): void {
  try {
    const ctx = getCombatAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const playTone = (
      freqStart: number,
      freqEnd: number,
      delay: number,
      dur: number,
      type: OscillatorType,
      vol: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + delay + dur
      );
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    if (phase === 'focus') {
      playTone(320, 480, 0, 0.22, 'sine', 0.1);
    } else if (phase === 'shake') {
      playTone(180, 360, 0, 0.35, 'triangle', 0.12);
      playTone(260, 520, 0.22, 0.35, 'sawtooth', 0.08);
      playTone(340, 740, 0.45, 0.4, 'triangle', 0.13);
    } else if (phase === 'burst') {
      playTone(110, 45, 0, 0.26, 'sawtooth', 0.18);
      playTone(523.25, 1046.5, 0.04, 0.34, 'triangle', 0.16);
      playTone(784, 1568, 0.1, 0.38, 'sine', 0.14);
    } else if (phase === 'warrior') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        playTone(f, f * 1.03, idx * 0.07, 0.28, 'triangle', 0.14);
      });
    } else {
      playTone(587.33, 880, 0, 0.18, 'triangle', 0.12);
      playTone(880, 1174.66, 0.09, 0.24, 'sine', 0.12);
    }
  } catch {
    // ignore audio errors
  }
}





