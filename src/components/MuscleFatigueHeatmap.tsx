import { useMemo, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import type { ExerciseMuscle, UserProfile } from '../types/animefit';
import {
  computeMuscleFatigueMap,
  type FatigueLevel,
  TRACKED_MUSCLES,
} from '../utils/trainingTools';

interface MuscleFatigueHeatmapProps {
  user: UserProfile;
}

const LEVEL_COLORS: Record<FatigueLevel, { fill: string; stroke: string; badge: string; label: string }> = {
  recovered: {
    fill: 'rgba(34, 197, 94, 0.55)',
    stroke: '#22C55E',
    badge: 'bg-[#22C55E]/15 border-[#22C55E]/45 text-[#4ADE80]',
    label: 'Recuperado',
  },
  moderate: {
    fill: 'rgba(245, 158, 11, 0.62)',
    stroke: '#F59E0B',
    badge: 'bg-[#F59E0B]/15 border-[#F59E0B]/45 text-[#FCD34D]',
    label: 'Fatiga media',
  },
  fatigued: {
    fill: 'rgba(230, 33, 41, 0.72)',
    stroke: '#EF4444',
    badge: 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]',
    label: 'Fatigado',
  },
};

export function MuscleFatigueHeatmap({ user }: MuscleFatigueHeatmapProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedMuscle, setSelectedMuscle] = useState<ExerciseMuscle>('Pecho');

  const fatigueMap = useMemo(() => computeMuscleFatigueMap(user), [user]);
  const counts = useMemo(() => {
    let recovered = 0;
    let moderate = 0;
    let fatigued = 0;
    for (const m of TRACKED_MUSCLES) {
      const lvl = fatigueMap[m].level;
      if (lvl === 'fatigued') fatigued += 1;
      else if (lvl === 'moderate') moderate += 1;
      else recovered += 1;
    }
    return { recovered, moderate, fatigued };
  }, [fatigueMap]);

  const activeInfo = fatigueMap[selectedMuscle];
  const activeStyle = LEVEL_COLORS[activeInfo.level];

  const getRegionProps = (muscle: ExerciseMuscle) => {
    const info = fatigueMap[muscle];
    const st = LEVEL_COLORS[info.level];
    const isSel = selectedMuscle === muscle;
    return {
      fill: st.fill,
      stroke: isSel ? '#FACC15' : st.stroke,
      strokeWidth: isSel ? 2.2 : 1.1,
      className: 'cursor-pointer transition-opacity hover:opacity-100',
      opacity: isSel ? 1 : 0.88,
      onClick: () => setSelectedMuscle(muscle),
    };
  };

  return (
    <section className="rounded-2xl bg-[#0B0E15] border border-[#1E2534] p-3.5 flex flex-col gap-2.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-4 h-4 text-[#E62129] shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide text-[#F8FAFC] truncate">
              Mapa de Fatiga Muscular
            </h3>
            <p className="text-[10.5px] text-[#8A92A2] tabular-nums">
              <span className="text-[#4ADE80] font-bold">{counts.recovered} listos</span> ·{' '}
              <span className="text-[#FCD34D] font-bold">{counts.moderate} medios</span> ·{' '}
              <span className="text-[#FCA5A5] font-bold">{counts.fatigued} fatigados</span>
            </p>
          </div>
        </div>
        <span className="w-7 h-7 rounded-lg bg-[#10131C] border border-[#1E2534] flex items-center justify-center text-[#94A3B8] shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="flex flex-col gap-3 pt-2 border-t border-[#1E2534]">
          <div className="grid grid-cols-2 gap-3 items-center">
            {/* Frente */}
            <div className="flex flex-col items-center rounded-xl bg-[#07080B] border border-[#1B1E26] py-2.5 px-2">
              <span className="text-[9.5px] font-black uppercase tracking-widest text-[#64748B] mb-1">
                Frente
              </span>
              <svg viewBox="0 0 120 180" className="w-24 h-36 select-none" aria-label="Mapa muscular frontal">
                {/* Cabeza / cuello */}
                <circle cx="60" cy="18" r="11" fill="#181C26" stroke="#2D3548" strokeWidth="1" />
                <rect x="54" y="29" width="12" height="8" rx="3" fill="#181C26" />
                {/* Hombros */}
                <ellipse cx="33" cy="44" rx="11" ry="8" {...getRegionProps('Hombros')} />
                <ellipse cx="87" cy="44" rx="11" ry="8" {...getRegionProps('Hombros')} />
                {/* Pecho */}
                <rect x="39" y="38" width="20" height="22" rx="6" {...getRegionProps('Pecho')} />
                <rect x="61" y="38" width="20" height="22" rx="6" {...getRegionProps('Pecho')} />
                {/* Bíceps */}
                <rect x="20" y="52" width="12" height="32" rx="6" {...getRegionProps('Bíceps')} />
                <rect x="88" y="52" width="12" height="32" rx="6" {...getRegionProps('Bíceps')} />
                {/* Abdomen */}
                <rect x="44" y="63" width="32" height="34" rx="6" {...getRegionProps('Abdomen')} />
                {/* Antebrazos decorativos */}
                <rect x="16" y="86" width="10" height="26" rx="5" fill="#161A24" stroke="#242B3D" strokeWidth="0.8" />
                <rect x="94" y="86" width="10" height="26" rx="5" fill="#161A24" stroke="#242B3D" strokeWidth="0.8" />
                {/* Piernas (cuádriceps) */}
                <rect x="38" y="102" width="19" height="44" rx="8" {...getRegionProps('Piernas')} />
                <rect x="63" y="102" width="19" height="44" rx="8" {...getRegionProps('Piernas')} />
                {/* Gemelos frontales */}
                <rect x="41" y="149" width="13" height="24" rx="5" {...getRegionProps('Piernas')} />
                <rect x="66" y="149" width="13" height="24" rx="5" {...getRegionProps('Piernas')} />
              </svg>
            </div>

            {/* Espalda */}
            <div className="flex flex-col items-center rounded-xl bg-[#07080B] border border-[#1B1E26] py-2.5 px-2">
              <span className="text-[9.5px] font-black uppercase tracking-widest text-[#64748B] mb-1">
                Espalda
              </span>
              <svg viewBox="0 0 120 180" className="w-24 h-36 select-none" aria-label="Mapa muscular posterior">
                <circle cx="60" cy="18" r="11" fill="#181C26" stroke="#2D3548" strokeWidth="1" />
                <rect x="54" y="29" width="12" height="8" rx="3" fill="#181C26" />
                {/* Hombros posteriores */}
                <ellipse cx="33" cy="44" rx="11" ry="8" {...getRegionProps('Hombros')} />
                <ellipse cx="87" cy="44" rx="11" ry="8" {...getRegionProps('Hombros')} />
                {/* Espalda */}
                <path d="M38 38 H82 L75 88 H45 Z" {...getRegionProps('Espalda')} />
                {/* Tríceps */}
                <rect x="20" y="52" width="12" height="32" rx="6" {...getRegionProps('Tríceps')} />
                <rect x="88" y="52" width="12" height="32" rx="6" {...getRegionProps('Tríceps')} />
                {/* Antebrazos */}
                <rect x="16" y="86" width="10" height="26" rx="5" fill="#161A24" stroke="#242B3D" strokeWidth="0.8" />
                <rect x="94" y="86" width="10" height="26" rx="5" fill="#161A24" stroke="#242B3D" strokeWidth="0.8" />
                {/* Glúteos */}
                <rect x="39" y="91" width="20" height="20" rx="8" {...getRegionProps('Glúteos')} />
                <rect x="61" y="91" width="20" height="20" rx="8" {...getRegionProps('Glúteos')} />
                {/* Isquios / Piernas */}
                <rect x="39" y="114" width="18" height="34" rx="7" {...getRegionProps('Piernas')} />
                <rect x="63" y="114" width="18" height="34" rx="7" {...getRegionProps('Piernas')} />
                {/* Gemelos */}
                <rect x="41" y="150" width="13" height="24" rx="5" {...getRegionProps('Piernas')} />
                <rect x="66" y="150" width="13" height="24" rx="5" {...getRegionProps('Piernas')} />
              </svg>
            </div>
          </div>

          {/* Selected muscle detail */}
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#F1F5F9]">
                {activeInfo.muscle}
              </span>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${activeStyle.badge}`}>
                {activeStyle.label}
              </span>
            </div>
            <div className="text-[11px] text-[#94A3B8] tabular-nums">
              <strong className="text-[#E2E8F0]">{activeInfo.sets7d}</strong> series efectivas (7d)
              {activeInfo.hoursSinceLast !== null
                ? ` · Último hace ${
                    activeInfo.hoursSinceLast < 48
                      ? `${Math.round(activeInfo.hoursSinceLast)} h`
                      : `${Math.round(activeInfo.hoursSinceLast / 24)} d`
                  }`
                : ' · Sin sesiones recientes'}
            </div>
            <p className="text-[11px] text-[#CBD5E1]">{activeInfo.recommendation}</p>
          </div>

          {/* Quick muscle chips */}
          <div className="flex flex-wrap gap-1.5">
            {TRACKED_MUSCLES.map((m) => {
              const lvl = fatigueMap[m].level;
              const isSel = selectedMuscle === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMuscle(m)}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                    isSel
                      ? 'bg-[#171A24] border-[#FACC15]/70 text-[#F1F5F9]'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: LEVEL_COLORS[lvl].stroke }}
                  />
                  <span>{m}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
