import { useMemo } from 'react';
import type { MainTab } from '../types/animefit';
import {
  getAmbientParticlePalette,
  type ParticleDensity,
  type ParticleStyle,
  type VisualThemeMode,
} from '../utils/visualPreferences';

interface AmbientParticlesProps {
  enabled: boolean;
  activeTab: MainTab;
  accentHex: string;
  secondaryHex?: string;
  density?: ParticleDensity;
  styleMode?: ParticleStyle;
  themeMode?: VisualThemeMode;
  reducedMotion?: boolean;
}

const ALL_PARTICLES = [
  { left: 5, top: 14, size: 3, dur: 14, delay: 0, drift: 18 },
  { left: 13, top: 38, size: 4, dur: 18, delay: -4, drift: -22 },
  { left: 21, top: 72, size: 2.5, dur: 13, delay: -7, drift: 16 },
  { left: 29, top: 22, size: 3.5, dur: 17, delay: -2, drift: -14 },
  { left: 37, top: 56, size: 2.5, dur: 15, delay: -9, drift: 20 },
  { left: 45, top: 18, size: 4, dur: 19, delay: -5, drift: -18 },
  { left: 53, top: 68, size: 3, dur: 14, delay: -11, drift: 14 },
  { left: 61, top: 31, size: 3.5, dur: 16, delay: -3, drift: -20 },
  { left: 69, top: 79, size: 2.5, dur: 15, delay: -8, drift: -12 },
  { left: 77, top: 26, size: 3.5, dur: 17, delay: -6, drift: 22 },
  { left: 84, top: 52, size: 3, dur: 14, delay: -1, drift: -16 },
  { left: 91, top: 16, size: 4, dur: 18, delay: -10, drift: -14 },
  { left: 9, top: 61, size: 2.5, dur: 16, delay: -12, drift: 12 },
  { left: 42, top: 84, size: 3, dur: 13, delay: -3.5, drift: 19 },
  { left: 74, top: 44, size: 3, dur: 15, delay: -7.5, drift: -18 },
];

export function AmbientParticles({
  enabled,
  activeTab,
  accentHex,
  secondaryHex = '#FACC15',
  density = 'normal',
  styleMode = 'auto',
  themeMode = 'warrior',
  reducedMotion = false,
}: AmbientParticlesProps) {
  const palette = useMemo(
    () =>
      getAmbientParticlePalette(
        activeTab,
        accentHex,
        secondaryHex,
        styleMode,
        themeMode
      ),
    [activeTab, accentHex, secondaryHex, styleMode, themeMode]
  );

  const visibleParticles = useMemo(() => {
    const count = density === 'low' ? 5 : density === 'high' ? 15 : 9;
    return ALL_PARTICLES.slice(0, count);
  }, [density]);

  if (!enabled || reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      {visibleParticles.map((p, idx) => {
        const color = idx % 2 === 0 ? palette.colorA : palette.colorB;
        const isPetal = palette.kind === 'petals';
        const isStar = palette.kind === 'stars';
        const isEmber = palette.kind === 'embers';
        const className = isPetal
          ? 'af-ambient-petal'
          : isStar
            ? 'af-ambient-star'
            : 'af-ambient-mote';

        return (
          <span
            key={`${activeTab}_${palette.kind}_${themeMode}_${idx}`}
            className={className}
            style={
              {
                left: `${p.left}%`,
                top: isStar ? `${p.top}%` : isPetal ? 0 : undefined,
                width: isPetal ? p.size * 2.4 : p.size,
                height: isPetal
                  ? p.size * 1.4
                  : isEmber
                    ? p.size * 1.9
                    : p.size,
                backgroundColor: color,
                boxShadow: isStar
                  ? `0 0 ${p.size * 4}px ${color}`
                  : `0 0 ${p.size * 3}px ${color}`,
                animationDuration: isStar
                  ? `${2.8 + (idx % 4) * 0.9}s`
                  : `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                '--af-drift-x': `${p.drift}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
