import { useEffect, useState } from 'react';
import {
  getIntroEffectOption,
  getKoEffectOption,
  type PvpEntranceKoConfig,
} from '../utils/pvpEntranceKo';
import { CharacterAvatar } from './CharacterAvatar';

interface PvpIntroBannerProps {
  triggerKey: string | number | null;
  username: string;
  charId: string;
  stageName?: string;
  level?: number;
  config: PvpEntranceKoConfig;
  durationMs?: number;
}

/**
 * Brief animated battle-cry banner shown when a PvP duel or tournament round begins.
 * Non-blocking (pointer-events-none) so controls stay immediately usable.
 */
export function PvpIntroOverlay({
  triggerKey,
  username,
  charId,
  stageName,
  level = 1,
  config,
  durationMs = 2600,
}: PvpIntroBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!triggerKey || !config.showOverlays) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(t);
  }, [triggerKey, config.showOverlays, durationMs]);

  if (!visible) return null;

  const effect = getIntroEffectOption(config.introEffect);
  const avatarPose =
    config.introEffect === 'guard_stance'
      ? 'guard'
      : config.introEffect === 'titan_roar'
      ? 'victory'
      : 'attack';

  return (
    <div
      key={String(triggerKey)}
      aria-live="polite"
      className={`pointer-events-none relative z-20 overflow-hidden rounded-xl border bg-gradient-to-r ${effect.gradientClass} bg-[#05070C]/95 px-3 py-2.5 flex items-center gap-3 shadow-lg animate-fadeIn`}
      style={{ borderColor: `${effect.colorHex}99` }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pvp-tech-flash opacity-55"
        style={{
          background: `radial-gradient(circle at 18% 50%, ${effect.colorHex}55, transparent 62%)`,
        }}
      />
      <div className="relative shrink-0">
        <CharacterAvatar
          charId={charId}
          stageName={stageName}
          level={level}
          size="sm"
          pose={avatarPose}
        />
      </div>
      <div className="relative min-w-0 flex-1 text-left">
        <div
          className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
          style={{ color: effect.colorHex }}
        >
          <span>{effect.icon}</span>
          <span>Grito de Entrada · {effect.label}</span>
        </div>
        <div className="text-xs sm:text-sm font-black text-white leading-snug break-words">
          {username}: “{config.introPhrase}”
        </div>
      </div>
    </div>
  );
}

interface PvpKoCelebrationBannerProps {
  winnerName: string;
  config: PvpEntranceKoConfig;
  compact?: boolean;
}

/**
 * Celebratory K.O. finisher card displayed when the player wins a PvP duel or mini-tournament round.
 */
export function PvpKoCelebrationBanner({
  winnerName,
  config,
  compact = false,
}: PvpKoCelebrationBannerProps) {
  if (!config.showOverlays) return null;
  const effect = getKoEffectOption(config.koEffect);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border bg-gradient-to-br ${effect.gradientClass} ${
        compact ? 'px-3 py-2' : 'px-3.5 py-3'
      } text-center shadow-lg`}
      style={{ borderColor: `${effect.colorHex}AA` }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full opacity-35 blur-2xl"
        style={{ backgroundColor: effect.colorHex }}
      />
      <div className="relative flex flex-col items-center gap-1">
        <div
          className="text-[10px] font-black uppercase tracking-[0.18em] flex items-center gap-1.5"
          style={{ color: effect.colorHex }}
        >
          <span className="animate-pulse">{effect.icon}</span>
          <span>Celebración K.O. · {effect.label}</span>
          <span className="animate-pulse">{effect.icon}</span>
        </div>
        <div
          className={`${
            compact ? 'text-xs' : 'text-sm'
          } font-black text-white italic leading-snug`}
        >
          “{config.koPhrase}”
        </div>
        <div className="text-[10px] font-bold text-slate-300">
          — {winnerName}
        </div>
      </div>
    </div>
  );
}
