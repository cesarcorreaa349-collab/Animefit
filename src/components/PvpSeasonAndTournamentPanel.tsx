import { useEffect, useMemo, useState } from 'react';
import { Crown, MessageSquareQuote, Shield, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { CHARACTERS } from '../data/characters';
import { computePlayerCombatScaling, getLevelInfo } from '../utils/animefit';
import {
  getIntroEffectOption,
  getKoEffectOption,
  loadPvpEntranceConfig,
  type PvpEntranceKoConfig,
} from '../utils/pvpEntranceKo';
import { speakCombatPhrase } from '../utils/voiceEngine';
import {
  type AnnouncerCallout,
  triggerArenaAnnouncer,
} from '../utils/arenaAnnouncer';
import { recordCharacterMastery } from '../utils/characterMastery';
import { ArenaAnnouncerBanner } from './ArenaAnnouncerBanner';
import { CharacterAvatar } from './CharacterAvatar';
import { Modal } from './Modal';
import { PvpEntranceKoCustomizer } from './PvpEntranceKoCustomizer';
import { PvpIntroOverlay, PvpKoCelebrationBanner } from './PvpEntranceKoOverlay';
import { PvpPostMatchReactions } from './PvpPostMatchReactions';
import {
  getPvpLeagueForPoints,
  loadPvpSeasonState,
  type PvpSeasonState,
  recordPvpSeasonDuel,
} from '../utils/arenaExtras';

interface PvpSeasonAndTournamentPanelProps {
  currentUser: UserProfile;
  seasonRefreshKey: number;
}

interface MiniOpponent {
  round: 1 | 2 | 3;
  roundLabel: string;
  charId: string;
  name: string;
  anime: string;
  maxHp: number;
  atk: number;
}

interface ActiveDuelState {
  mode: 'tournament' | 'rematch';
  roundIdx: number; // 0=Cuartos, 1=Semi, 2=Final
  opponents: MiniOpponent[];
  playerHp: number;
  playerMaxHp: number;
  playerAura: number;
  enemyHp: number;
  enemyMaxHp: number;
  guarding: boolean;
  damageDealt: number;
  clashesWon: number;
  perfectBlocks: number;
  bo3Wins: number;
  bo3Losses: number;
  log: string;
  status: 'fighting' | 'round_win' | 'round_lose' | 'champion' | 'eliminated';
}

export function PvpSeasonAndTournamentPanel({
  currentUser,
  seasonRefreshKey,
}: PvpSeasonAndTournamentPanelProps) {
  const [season, setSeason] = useState<PvpSeasonState>(() =>
    loadPvpSeasonState(currentUser.username)
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [duel, setDuel] = useState<ActiveDuelState | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [entranceCfg, setEntranceCfg] = useState<PvpEntranceKoConfig>(() =>
    loadPvpEntranceConfig(currentUser.username)
  );
  const [introTriggerKey, setIntroTriggerKey] = useState<number>(0);
  const [announcerCallout, setAnnouncerCallout] = useState<AnnouncerCallout | null>(null);

  useEffect(() => {
    setSeason(loadPvpSeasonState(currentUser.username));
    setEntranceCfg(loadPvpEntranceConfig(currentUser.username));
  }, [currentUser.username, seasonRefreshKey]);

  const userLevel = useMemo(() => getLevelInfo(currentUser.xp || 0).level, [currentUser.xp]);
  const league = useMemo(() => getPvpLeagueForPoints(season.points), [season.points]);
  const scaling = useMemo(() => computePlayerCombatScaling(currentUser), [currentUser]);

  const buildOpponents = (isRematch: boolean): MiniOpponent[] => {
    const pool = CHARACTERS.filter((c) => c.id !== currentUser.charId);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, isRematch ? 1 : 3);
    const labels = ['Cuartos', 'Semifinal', 'Final'] as const;
    return shuffled.map((c, idx) => ({
      round: (idx + 1) as 1 | 2 | 3,
      roundLabel: isRematch ? 'Revancha Bo3' : labels[idx],
      charId: c.id,
      name: c.name,
      anime: c.anime,
      maxHp: Math.round(scaling.maxHp * (0.78 + idx * 0.14)),
      atk: Math.round(scaling.atk * (0.75 + idx * 0.14)),
    }));
  };

  const startTournament = () => {
    const opps = buildOpponents(false);
    const first = opps[0];
    setDuel({
      mode: 'tournament',
      roundIdx: 0,
      opponents: opps,
      playerHp: scaling.maxHp,
      playerMaxHp: scaling.maxHp,
      playerAura: 25,
      enemyHp: first.maxHp,
      enemyMaxHp: first.maxHp,
      guarding: false,
      damageDealt: 0,
      clashesWon: 0,
      perfectBlocks: 0,
      bo3Wins: 0,
      bo3Losses: 0,
      log: `Cuartos de final contra ${first.name}. ¡Ataca o carga tu Aura!`,
      status: 'fighting',
    });
    setModalOpen(true);
    setIntroTriggerKey((k) => k + 1);
    setAnnouncerCallout(triggerArenaAnnouncer('round_1', `Cuartos vs ${first.name}`));
    if (entranceCfg.speakOnStart) {
      speakCombatPhrase(currentUser.username, currentUser.charId, 'battle_start', entranceCfg.introPhrase);
    }
  };

  const startRematchDuel = (targetOpp?: MiniOpponent) => {
    const opp = targetOpp || buildOpponents(true)[0];
    setDuel({
      mode: 'rematch',
      roundIdx: 0,
      opponents: [opp],
      playerHp: scaling.maxHp,
      playerMaxHp: scaling.maxHp,
      playerAura: 25,
      enemyHp: opp.maxHp,
      enemyMaxHp: opp.maxHp,
      guarding: false,
      damageDealt: 0,
      clashesWon: 0,
      perfectBlocks: 0,
      bo3Wins: 0,
      bo3Losses: 0,
      log: `Revancha al mejor de 3 contra ${opp.name}.`,
      status: 'fighting',
    });
    setModalOpen(true);
    setIntroTriggerKey((k) => k + 1);
    setAnnouncerCallout(triggerArenaAnnouncer('round_1', `Revancha Bo3 vs ${opp.name}`));
    if (entranceCfg.speakOnStart) {
      speakCombatPhrase(currentUser.username, currentUser.charId, 'battle_start', entranceCfg.introPhrase);
    }
  };

  const handleDuelAction = (action: 'strike' | 'charge' | 'guard' | 'special') => {
    if (!duel || duel.status !== 'fighting') return;
    const opp = duel.opponents[duel.roundIdx];
    let pHp = duel.playerHp;
    let eHp = duel.enemyHp;
    let aura = duel.playerAura;
    let dmgDealt = duel.damageDealt;
    let clashes = duel.clashesWon;
    let blocks = duel.perfectBlocks;
    let msg = '';
    const isGuard = action === 'guard';

    if (action === 'strike') {
      const dmg = Math.round(scaling.atk * (0.9 + Math.random() * 0.25));
      eHp = Math.max(0, eHp - dmg);
      dmgDealt += dmg;
      aura = Math.min(100, aura + 20);
      msg = `Impactaste ${dmg} de daño.`;
    } else if (action === 'charge') {
      aura = Math.min(100, aura + 38);
      msg = 'Cargaste +38 de Aura.';
    } else if (action === 'special') {
      if (aura < 50) return;
      aura -= 50;
      const dmg = Math.round(scaling.atk * (1.85 + Math.random() * 0.35));
      eHp = Math.max(0, eHp - dmg);
      dmgDealt += dmg;
      clashes += 1;
      msg = `¡Técnica Especial! ${dmg} de daño devastador.`;
    } else {
      aura = Math.min(100, aura + 15);
      msg = 'Postura defensiva lista.';
    }

    if (eHp <= 0) {
      const isFinalTournament = duel.mode === 'tournament' && duel.roundIdx === 2;
      const nextBo3Wins = duel.mode === 'rematch' ? duel.bo3Wins + 1 : duel.bo3Wins;
      const champion = isFinalTournament || (duel.mode === 'rematch' && nextBo3Wins >= 2);

      const updated = recordPvpSeasonDuel(currentUser.username, {
        won: true,
        damageDealt: dmgDealt,
        clashesWon: clashes,
        perfectBlocks: blocks,
        bonusPoints: champion ? 40 : 10,
        tournamentCrown: isFinalTournament,
      });
      setSeason(updated);
      recordCharacterMastery(currentUser.username, {
        charId: currentUser.charId,
        won: true,
        damageDealt: dmgDealt,
      });
      setAnnouncerCallout(triggerArenaAnnouncer(champion ? 'victory' : 'ko'));
      setDuel({
        ...duel,
        enemyHp: 0,
        playerAura: aura,
        damageDealt: dmgDealt,
        clashesWon: clashes,
        perfectBlocks: blocks,
        bo3Wins: nextBo3Wins,
        log: champion
          ? `🏆 ¡Campeón frente a ${opp.name}!`
          : `✅ Ganaste la ronda vs ${opp.name}.`,
        status: champion ? 'champion' : 'round_win',
      });
      return;
    }

    // Enemy counter-attack
    const rawEnemyDmg = Math.round(opp.atk * (0.85 + Math.random() * 0.3));
    const taken = isGuard ? Math.round(rawEnemyDmg * 0.38) : rawEnemyDmg;
    if (isGuard) blocks += 1;
    pHp = Math.max(0, pHp - taken);
    msg += isGuard
      ? ` Bloqueo perfecto: solo ${taken} daño.`
      : ` ${opp.name} te hizo ${taken} daño.`;

    if (pHp <= 0) {
      const nextBo3Losses = duel.mode === 'rematch' ? duel.bo3Losses + 1 : duel.bo3Losses;
      const eliminated = duel.mode === 'tournament' || nextBo3Losses >= 2;
      const updated = recordPvpSeasonDuel(currentUser.username, {
        won: false,
        damageDealt: dmgDealt,
        clashesWon: clashes,
        perfectBlocks: blocks,
      });
      setSeason(updated);
      recordCharacterMastery(currentUser.username, {
        charId: currentUser.charId,
        won: false,
        damageDealt: dmgDealt,
      });
      setAnnouncerCallout(triggerArenaAnnouncer('defeat'));
      setDuel({
        ...duel,
        playerHp: 0,
        enemyHp: eHp,
        playerAura: aura,
        damageDealt: dmgDealt,
        clashesWon: clashes,
        perfectBlocks: blocks,
        bo3Losses: nextBo3Losses,
        log: `Caíste ante ${opp.name}.`,
        status: eliminated ? 'eliminated' : 'round_lose',
      });
      return;
    }

    setDuel({
      ...duel,
      playerHp: pHp,
      enemyHp: eHp,
      playerAura: aura,
      guarding: isGuard,
      damageDealt: dmgDealt,
      clashesWon: clashes,
      perfectBlocks: blocks,
      log: msg,
    });
  };

  const advanceNextRound = () => {
    if (!duel) return;
    if (duel.mode === 'tournament') {
      const nextIdx = duel.roundIdx + 1;
      const nextOpp = duel.opponents[nextIdx];
      if (!nextOpp) return;
      setDuel({
        ...duel,
        roundIdx: nextIdx,
        playerHp: Math.min(duel.playerMaxHp, Math.round(duel.playerHp + duel.playerMaxHp * 0.45)),
        enemyHp: nextOpp.maxHp,
        enemyMaxHp: nextOpp.maxHp,
        playerAura: Math.min(100, duel.playerAura + 20),
        log: `${nextOpp.roundLabel} contra ${nextOpp.name}.`,
        status: 'fighting',
      });
    } else {
      const opp = duel.opponents[0];
      setDuel({
        ...duel,
        playerHp: duel.playerMaxHp,
        enemyHp: opp.maxHp,
        enemyMaxHp: opp.maxHp,
        playerAura: 25,
        log: `Siguiente round del Bo3 (${duel.bo3Wins}-${duel.bo3Losses}).`,
        status: 'fighting',
      });
    }
  };

  const currentOpp = duel ? duel.opponents[duel.roundIdx] : null;

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(16,13,26,0.96)_0%,rgba(8,10,16,0.98)_100%)] border border-indigo-500/40 p-3.5 flex flex-col gap-3">
      {/* Season Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-xl border flex items-center justify-center text-lg shrink-0"
            style={{
              backgroundColor: `${league.current.colorHex}22`,
              borderColor: `${league.current.colorHex}66`,
            }}
          >
            {league.current.badge}
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
              Temporada {season.monthKey} · {league.current.bannerTitle}
            </div>
            <h4 className="text-sm font-black text-white truncate">
              Liga {league.current.name} · {season.points} pts
            </h4>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-black tabular-nums">
          <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
            {season.wins}V / {season.losses}D
          </span>
          <span className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200">
            🔥 Racha {season.currentStreak} (máx {season.bestStreak})
          </span>
        </div>
      </div>

      {/* Progress to next league */}
      <div className="flex flex-col gap-1">
        <div className="h-2 rounded-full bg-[#05070C] border border-[#1E2538] overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${league.pct}%`,
              background: `linear-gradient(90deg, ${league.current.colorHex}, ${league.next?.colorHex || '#FACC15'})`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
          <span>
            {league.next
              ? `${league.pct}% hacia ${league.next.badge} ${league.next.name} (${league.next.minPts} pts)`
              : '👑 ¡Liga máxima alcanzada!'}
          </span>
          <span>🏆 Torneos: {season.tournamentsWon}</span>
        </div>
      </div>

      {/* Cumulative duel stats */}
      <div className="grid grid-cols-3 gap-1.5 text-[10px] tabular-nums">
        <div className="rounded-lg bg-[#070910] border border-[#1C2335] px-2 py-1.5 text-center">
          <div className="text-slate-400">Daño total</div>
          <div className="font-black text-rose-200">
            {season.totalDamageDealt.toLocaleString('es-ES')}
          </div>
        </div>
        <div className="rounded-lg bg-[#070910] border border-[#1C2335] px-2 py-1.5 text-center">
          <div className="text-slate-400">Especiales / Choques</div>
          <div className="font-black text-amber-200">{season.totalClashesWon}</div>
        </div>
        <div className="rounded-lg bg-[#070910] border border-[#1C2335] px-2 py-1.5 text-center">
          <div className="text-slate-400">Bloqueos</div>
          <div className="font-black text-sky-200">{season.totalPerfectBlocks}</div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={startTournament}
          className="min-h-[40px] rounded-xl bg-gradient-to-r from-[#E62129] to-[#B91C1C] border border-rose-400/50 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 hover:brightness-110 transition"
        >
          <Trophy className="w-3.5 h-3.5 text-yellow-200" />
          Torneo Rápido
        </button>
        <button
          type="button"
          onClick={() => startRematchDuel()}
          className="min-h-[40px] rounded-xl bg-[#0D1322] border border-indigo-400/50 text-indigo-100 text-xs font-black inline-flex items-center justify-center gap-1.5 hover:bg-indigo-950/60 transition"
        >
          <Swords className="w-3.5 h-3.5 text-indigo-300" />
          Revancha Bo3
        </button>
        <button
          type="button"
          onClick={() => setCustomizerOpen(true)}
          className="min-h-[40px] rounded-xl bg-[#161020] border border-amber-400/45 text-amber-200 text-xs font-black inline-flex items-center justify-center gap-1.5 hover:bg-amber-950/35 transition"
        >
          <MessageSquareQuote className="w-3.5 h-3.5 text-amber-300" />
          Frase y K.O.
        </button>
      </div>

      {/* Compact preview of current intro & K.O. style */}
      <div className="rounded-xl bg-[#060810] border border-[#1B2234] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <span className="text-slate-300 truncate max-w-full">
          {getIntroEffectOption(entranceCfg.introEffect).icon} Entrada:{' '}
          <strong className="text-amber-200">“{entranceCfg.introPhrase}”</strong>
        </span>
        <span className="text-slate-300 truncate max-w-full">
          {getKoEffectOption(entranceCfg.koEffect).icon} K.O.:{' '}
          <strong className="text-rose-200">“{entranceCfg.koPhrase}”</strong>
        </span>
      </div>

      {/* Mini Tournament / Rematch Modal */}
      <Modal
        open={modalOpen && duel !== null}
        title={
          duel?.mode === 'tournament'
            ? `Torneo Rápido · ${currentOpp?.roundLabel || ''}`
            : `Revancha Directa Bo3 (${duel?.bo3Wins || 0}-${duel?.bo3Losses || 0})`
        }
        onClose={() => setModalOpen(false)}
      >
        {duel && currentOpp && (
          <div className="flex flex-col gap-3">
            <ArenaAnnouncerBanner callout={announcerCallout} />
            <PvpIntroOverlay
              triggerKey={introTriggerKey}
              username={currentUser.username}
              charId={currentUser.charId}
              level={userLevel}
              config={entranceCfg}
            />
            {duel.mode === 'tournament' && (
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-black text-center">
                {duel.opponents.map((o, idx) => (
                  <div
                    key={o.charId}
                    className={`rounded-lg border px-1.5 py-1 truncate ${
                      idx === duel.roundIdx
                        ? 'bg-red-500/25 border-red-400 text-red-100'
                        : idx < duel.roundIdx
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-[#080B12] border-[#1D2434] text-slate-400'
                    }`}
                  >
                    {o.roundLabel}: {o.name.split(' ')[0]}
                  </div>
                ))}
              </div>
            )}

            {/* Duelists HP bars */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#070910] border border-emerald-500/35 p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <CharacterAvatar charId={currentUser.charId} size="sm" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate">
                      {currentUser.username}
                    </div>
                    <div className="text-[10px] text-sky-300 tabular-nums">
                      Aura {duel.playerAura}/100
                    </div>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#04060A] overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${Math.round((duel.playerHp / duel.playerMaxHp) * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-300 font-bold tabular-nums">
                  HP {duel.playerHp} / {duel.playerMaxHp}
                </div>
              </div>

              <div className="rounded-xl bg-[#070910] border border-rose-500/35 p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <CharacterAvatar charId={currentOpp.charId} size="sm" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-white truncate">
                      {currentOpp.name}
                    </div>
                    <div className="text-[10px] text-rose-300 truncate">
                      {currentOpp.anime}
                    </div>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[#04060A] overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{ width: `${Math.round((duel.enemyHp / duel.enemyMaxHp) * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-300 font-bold tabular-nums">
                  HP {duel.enemyHp} / {duel.enemyMaxHp}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#090C14] border border-[#1E263A] px-3 py-2 text-xs font-bold text-slate-100 text-center">
              {duel.log}
            </div>

            {duel.status === 'fighting' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDuelAction('strike')}
                  className="min-h-[42px] rounded-xl bg-[#E62129] text-white text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Atacar
                </button>
                <button
                  type="button"
                  onClick={() => handleDuelAction('charge')}
                  className="min-h-[42px] rounded-xl bg-sky-600/30 border border-sky-400/60 text-sky-100 text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Cargar (+38)
                </button>
                <button
                  type="button"
                  onClick={() => handleDuelAction('guard')}
                  className="min-h-[42px] rounded-xl bg-slate-800 border border-slate-500/60 text-slate-100 text-xs font-black inline-flex items-center justify-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Guardia
                </button>
                <button
                  type="button"
                  disabled={duel.playerAura < 50}
                  onClick={() => handleDuelAction('special')}
                  className={`min-h-[42px] rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                    duel.playerAura >= 50
                      ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                      : 'bg-[#080B12] border-[#1A2130] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Especial (50)
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {(duel.status === 'round_win' || duel.status === 'champion') && (
                  <PvpKoCelebrationBanner
                    winnerName={currentUser.username}
                    config={entranceCfg}
                    compact
                  />
                )}
                <PvpPostMatchReactions />
                <div className="grid grid-cols-3 gap-1.5 text-[10px] tabular-nums text-center">
                  <div className="rounded-lg bg-[#070910] border border-[#1E2538] p-1.5">
                    <div className="text-slate-400">Daño</div>
                    <strong className="text-white">{duel.damageDealt}</strong>
                  </div>
                  <div className="rounded-lg bg-[#070910] border border-[#1E2538] p-1.5">
                    <div className="text-slate-400">Especiales</div>
                    <strong className="text-amber-300">{duel.clashesWon}</strong>
                  </div>
                  <div className="rounded-lg bg-[#070910] border border-[#1E2538] p-1.5">
                    <div className="text-slate-400">Bloqueos</div>
                    <strong className="text-sky-300">{duel.perfectBlocks}</strong>
                  </div>
                </div>
                {duel.status === 'round_win' || duel.status === 'round_lose' ? (
                  <button
                    type="button"
                    onClick={advanceNextRound}
                    className="min-h-[42px] w-full rounded-xl bg-amber-500 text-[#050608] text-xs font-black inline-flex items-center justify-center gap-1.5"
                  >
                    <Crown className="w-4 h-4" />
                    Siguiente Ronda
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startRematchDuel(currentOpp)}
                      className="min-h-[40px] rounded-xl bg-indigo-600/35 border border-indigo-400/60 text-indigo-100 text-xs font-black"
                    >
                      Revancha directa
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="min-h-[40px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#F1F5F9]"
                    >
                      Cerrar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <PvpEntranceKoCustomizer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        username={currentUser.username}
        charId={currentUser.charId}
        level={userLevel}
        onSaved={(cfg) => setEntranceCfg(cfg)}
      />
    </section>
  );
}
