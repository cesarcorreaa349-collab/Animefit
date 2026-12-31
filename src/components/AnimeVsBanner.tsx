import { useEffect, useState } from 'react';
import { getCharacterById, getCharacterStage } from '../utils/animefit';
import {
  loadVisualPreferences,
  subscribeVisualPreferences,
} from '../utils/visualPreferences';
import { CharacterAvatar } from './CharacterAvatar';
import { ChibiPortrait3D } from './ChibiPortrait3D';

export interface VsFighterInfo {
  charId: string;
  name: string;
  subtitle?: string;
  stageName?: string;
  stageIndex?: number;
  level?: number;
  auraColor: string;
}

interface AnimeVsBannerProps {
  triggerKey: string | number | null;
  left: VsFighterInfo;
  right: VsFighterInfo;
  label?: string;
  durationMs?: number;
}

/**
 * Resolve the character evolution stageIndex for coherent 3D portrait rendering.
 */
function resolveStageIndex(fighter: VsFighterInfo): number {
  if (typeof fighter.stageIndex === 'number') return fighter.stageIndex;
  const ch = getCharacterById(fighter.charId);
  if (fighter.stageName) {
    const idx = ch.stages.findIndex(
      (s) => s.phase.toLowerCase() === fighter.stageName!.toLowerCase()
    );
    if (idx >= 0) return idx;
  }
  return getCharacterStage(fighter.charId, fighter.level || 1).stageIndex;
}

/**
 * Dramatic anime diagonal-split VS intro banner with coherent cel-shaded 3D portraits (tap to skip).
 */
export function AnimeVsBanner({
  triggerKey,
  left,
  right,
  label = 'DUELO',
  durationMs = 1550,
}: AnimeVsBannerProps) {
  const [visibleKey, setVisibleKey] = useState<string | number | null>(null);
  const [prefs, setPrefs] = useState(() => loadVisualPreferences());

  useEffect(() => subscribeVisualPreferences(setPrefs), []);

  useEffect(() => {
    if (!triggerKey || !prefs.vsBannerEnabled || prefs.reducedMotion) return;
    setVisibleKey(triggerKey);
    const id = window.setTimeout(() => {
      setVisibleKey((curr) => (curr === triggerKey ? null : curr));
    }, durationMs);
    return () => window.clearTimeout(id);
  }, [triggerKey, durationMs, prefs.vsBannerEnabled, prefs.reducedMotion]);

  if (
    !triggerKey ||
    visibleKey !== triggerKey ||
    !prefs.vsBannerEnabled ||
    prefs.reducedMotion
  ) {
    return null;
  }

  const renderPortrait = (fighter: VsFighterInfo) => {
    const resolvedIdx = resolveStageIndex(fighter);
    if (Number.isFinite(resolvedIdx) && resolvedIdx >= 0) {
      return (
        <ChibiPortrait3D
          charId={fighter.charId}
          stageIndex={resolvedIdx}
          stageName={fighter.stageName || fighter.subtitle || 'Base'}
          level={fighter.level || 1}
          auraColor={fighter.auraColor}
          size="md"
          className="rounded-2xl border-2"
        />
      );
    }
    return (
      <CharacterAvatar
        charId={fighter.charId}
        stageName={fighter.stageName}
        level={fighter.level}
        size="xl"
        pose="charge"
        auraStyle="auto"
        showContactShadow
      />
    );
  };

  return (
    <div
      role="presentation"
      onClick={() => setVisibleKey(null)}
      className="fixed inset-0 z-[85] flex items-center justify-center overflow-hidden bg-black/72 cursor-pointer select-none"
    >
      {/* Left diagonal energy field */}
      <div
        className="af-vs-left absolute inset-y-0 left-0 w-[62%]"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 76% 100%, 0 100%)',
          background: `linear-gradient(135deg, ${left.auraColor}66 0%, rgba(8,11,18,0.96) 70%)`,
          borderRight: `2px solid ${left.auraColor}`,
        }}
      />
      {/* Right diagonal energy field */}
      <div
        className="af-vs-right absolute inset-y-0 right-0 w-[62%]"
        style={{
          clipPath: 'polygon(24% 0, 100% 0, 100% 100%, 0 100%)',
          background: `linear-gradient(315deg, ${right.auraColor}66 0%, rgba(8,11,18,0.96) 70%)`,
          borderLeft: `2px solid ${right.auraColor}`,
        }}
      />

      {/* Manga speedlines behind fighters */}
      {prefs.speedLinesEnabled && (
        <div
          aria-hidden="true"
          className="af-speed-lines-bg pointer-events-none absolute inset-0 opacity-35"
        />
      )}

      {/* Fighters & Center VS Slash */}
      <div className="relative z-10 w-full max-w-2xl px-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
        <div className="af-vs-left flex flex-col items-center text-center gap-2.5 min-w-0">
          <div className="relative">
            {renderPortrait(left)}
          </div>
          <div className="min-w-0 max-w-full">
            <div className="text-sm sm:text-xl font-black italic uppercase tracking-tight truncate text-white drop-shadow">
              {left.name}
            </div>
            {left.subtitle && (
              <div
                className="text-[11px] font-bold tracking-wide truncate mt-0.5"
                style={{ color: left.auraColor }}
              >
                {left.subtitle}
                {left.level ? ` · Nv.${left.level}` : ''}
              </div>
            )}
          </div>
        </div>

        <div className="af-vs-slash flex flex-col items-center justify-center shrink-0">
          <span className="text-[10px] font-extrabold tracking-[0.26em] text-[#FACC15] uppercase mb-0.5">
            {label}
          </span>
          <div
            className="text-4xl sm:text-6xl font-black italic leading-none text-white"
            style={{
              textShadow: `0 0 24px #FACC15, -4px 0 18px ${left.auraColor}, 4px 0 18px ${right.auraColor}`,
            }}
          >
            VS
          </div>
          <span className="mt-1.5 h-0.5 w-14 sm:w-20 bg-gradient-to-r from-transparent via-[#FACC15] to-transparent" />
        </div>

        <div className="af-vs-right flex flex-col items-center text-center gap-2.5 min-w-0">
          <div className="relative">
            {renderPortrait(right)}
          </div>
          <div className="min-w-0 max-w-full">
            <div className="text-sm sm:text-xl font-black italic uppercase tracking-tight truncate text-white drop-shadow">
              {right.name}
            </div>
            {right.subtitle && (
              <div
                className="text-[11px] font-bold tracking-wide truncate mt-0.5"
                style={{ color: right.auraColor }}
              >
                {right.subtitle}
                {right.level ? ` · Nv.${right.level}` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      <span className="pointer-events-none absolute bottom-5 text-[10px] font-bold uppercase tracking-widest text-slate-300/80">
        Toca para omitir
      </span>
    </div>
  );
}

/**
 * Radial manga impact speed-lines burst for crits, specials, and ultimates.
 */
export function MangaSpeedLinesOverlay({
  triggerKey,
  color = '#FACC15',
  durationMs = 460,
}: {
  triggerKey: number | string;
  color?: string;
  durationMs?: number;
}) {
  const [active, setActive] = useState(false);
  const [prefs, setPrefs] = useState(() => loadVisualPreferences());

  useEffect(() => subscribeVisualPreferences(setPrefs), []);

  useEffect(() => {
    if (!triggerKey || !prefs.speedLinesEnabled || prefs.reducedMotion) return;
    setActive(true);
    const id = window.setTimeout(() => setActive(false), durationMs);
    return () => window.clearTimeout(id);
  }, [triggerKey, durationMs, prefs.speedLinesEnabled, prefs.reducedMotion]);

  if (!active || !prefs.speedLinesEnabled || prefs.reducedMotion) return null;

  return (
    <div
      key={String(triggerKey)}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[72] transition-opacity duration-300"
      style={{
        boxShadow: `inset 0 0 72px ${color}55, inset 0 0 24px ${color}33`,
      }}
    />
  );
}
