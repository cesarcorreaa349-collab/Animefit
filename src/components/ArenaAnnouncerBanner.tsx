import { useEffect, useState } from 'react';
import type { AnnouncerCallout } from '../utils/arenaAnnouncer';

interface ArenaAnnouncerBannerProps {
  callout: AnnouncerCallout | null;
  durationMs?: number;
}

/**
 * Non-blocking stadium announcer banner for Round 1, First Blood, Comeback, Clash, and K.O.
 */
export function ArenaAnnouncerBanner({
  callout,
  durationMs = 2200,
}: ArenaAnnouncerBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!callout) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(t);
  }, [callout?.id, durationMs]);

  if (!callout || !visible) return null;

  return (
    <div
      key={callout.id}
      aria-live="assertive"
      className="pointer-events-none relative z-30 rounded-xl border-2 bg-[#04060B]/95 px-3 py-2 text-center shadow-xl pvp-callout-pop"
      style={{
        borderColor: `${callout.colorHex}CC`,
        boxShadow: `0 0 22px ${callout.colorHex}40`,
      }}
    >
      <div
        className="text-sm sm:text-base font-black uppercase tracking-[0.16em] leading-none flex items-center justify-center gap-2"
        style={{ color: callout.colorHex }}
      >
        <span>{callout.icon}</span>
        <span>{callout.headline}</span>
        <span>{callout.icon}</span>
      </div>
      <div className="text-[10px] font-bold text-slate-200 mt-1">
        {callout.subline}
      </div>
    </div>
  );
}
