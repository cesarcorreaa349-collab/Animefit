import { useEffect, useMemo, useState } from 'react';

export interface SparkBurstEvent {
  id: number;
  label?: string;
  accentColor?: string;
  secondaryColor?: string;
  variant?: 'pr' | 'epic' | 'legendary' | 'mythic';
}

interface SparkBurstOverlayProps {
  event: SparkBurstEvent | null;
}

const SPARK_COUNT = 22;

function getPalette(event: SparkBurstEvent): string[] {
  if (event.variant === 'mythic') {
    return ['#F472B6', '#FACC15', '#38BDF8', '#FEF08A', '#FB7185'];
  }
  if (event.variant === 'legendary') {
    return ['#FACC15', '#F97316', '#FEF08A', '#FB923C', '#FFFFFF'];
  }
  if (event.variant === 'epic') {
    return ['#C084FC', '#A855F7', '#FACC15', '#38BDF8', '#E9D5FF'];
  }
  return [
    event.accentColor || '#FACC15',
    event.secondaryColor || '#F97316',
    '#22C55E',
    '#FEF08A',
    '#FFFFFF',
  ];
}

/**
 * Brief, non-blinding GPU-only confetti & ki-spark burst for PRs and rare chest opens.
 */
export function SparkBurstOverlay({ event }: SparkBurstOverlayProps) {
  const [active, setActive] = useState<SparkBurstEvent | null>(null);

  useEffect(() => {
    if (!event) return;
    if (
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-af-reduced-motion') === 'true'
    ) {
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
      return;
    }

    setActive(event);
    const timer = window.setTimeout(() => {
      setActive((prev) => (prev?.id === event.id ? null : prev));
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [event]);

  const sparks = useMemo(() => {
    if (!active) return [];
    const colors = getPalette(active);
    return Array.from({ length: SPARK_COUNT }, (_, i) => {
      const angle = (i / SPARK_COUNT) * Math.PI * 2 + (i % 3) * 0.14;
      const dist = 95 + (i % 4) * 42 + ((i * 19) % 36);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 28;
      const size = i % 3 === 0 ? 11 : i % 2 === 0 ? 8 : 6;
      const rot = (i * 53) % 360;
      const isRibbon = i % 4 === 0;
      return {
        key: `${active.id}_${i}`,
        dx,
        dy,
        size,
        rot,
        isRibbon,
        delay: (i % 5) * 28,
        color: colors[i % colors.length],
      };
    });
  }, [active]);

  if (!active) return null;

  return (
    <div
      key={active.id}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[95] overflow-hidden flex items-center justify-center"
    >
      {/* Subtle radial aura pulse (no blinding whiteout) */}
      <div
        className="af-burst-ring absolute w-28 h-28 rounded-full border-2"
        style={{
          borderColor: active.accentColor || '#FACC15',
          boxShadow: `0 0 28px ${active.accentColor || '#FACC15'}88`,
        }}
      />

      {sparks.map((s) => (
        <span
          key={s.key}
          className="af-spark-confetti absolute"
          style={
            {
              width: s.isRibbon ? s.size * 1.8 : s.size,
              height: s.isRibbon ? s.size * 0.58 : s.size,
              borderRadius: s.isRibbon ? '2px' : '9999px',
              backgroundColor: s.color,
              boxShadow: `0 0 10px ${s.color}`,
              animationDelay: `${s.delay}ms`,
              '--sp-x': `${s.dx.toFixed(1)}px`,
              '--sp-y': `${s.dy.toFixed(1)}px`,
              '--sp-rot': `${s.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
