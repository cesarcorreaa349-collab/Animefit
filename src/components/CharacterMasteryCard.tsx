import { useMemo } from 'react';
import { Award, Mic } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import {
  getMasteryTier,
  getSortedMasteryList,
} from '../utils/characterMastery';
import { previewCharacterVoice } from '../utils/voiceEngine';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterMasteryCardProps {
  username: string;
  refreshKey?: number;
  currentCharId?: string;
}

export function CharacterMasteryCard({
  username,
  refreshKey = 0,
  currentCharId,
}: CharacterMasteryCardProps) {
  const entries = useMemo(
    () => getSortedMasteryList(username),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [username, refreshKey]
  );

  const maxWins = useMemo(
    () => Math.max(1, ...entries.map((e) => e.wins)),
    [entries]
  );

  const charById = useMemo(
    () => new Map(CHARACTERS.map((c) => [c.id, c])),
    []
  );

  return (
    <section className="rounded-2xl bg-[#090C14] border border-amber-500/35 p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            Maestría por Personaje
          </div>
          <h4 className="text-sm sm:text-base font-black text-white">
            Impacto y Victorias en Arena
          </h4>
        </div>
        {currentCharId && (
          <button
            type="button"
            onClick={() => previewCharacterVoice(currentCharId)}
            className="min-h-[32px] px-2.5 rounded-lg bg-amber-500/15 border border-amber-400/45 text-[10px] font-black text-amber-200 inline-flex items-center gap-1 hover:bg-amber-500/25"
          >
            <Mic className="w-3 h-3" />
            Escuchar mi voz
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl bg-[#06080D] border border-[#1B2230] p-4 text-center text-xs text-slate-400">
          Completa combates PvP, Torneo Rápido o Revancha Bo3 para desbloquear tu gráfica de impacto y las insignias de{' '}
          <strong className="text-amber-300">Aprendiz (3V)</strong>,{' '}
          <strong className="text-orange-300">Veterano (10V)</strong> y{' '}
          <strong className="text-yellow-300">Maestro (25V)</strong>.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {entries.slice(0, 6).map((entry) => {
            const char = charById.get(entry.charId);
            const tier = getMasteryTier(entry.wins);
            const total = entry.wins + entry.losses;
            const winRate = total > 0 ? Math.round((entry.wins / total) * 100) : 0;
            const avgDmg = total > 0 ? Math.round(entry.damageDealt / total) : 0;
            const barPct = Math.round((entry.wins / maxWins) * 100);
            const nextTierPct = tier.nextWins
              ? Math.min(100, Math.round((entry.wins / tier.nextWins) * 100))
              : 100;

            return (
              <div
                key={entry.charId}
                className="rounded-xl bg-[#070910] border border-[#1C2335] p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <CharacterAvatar charId={entry.charId} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{char?.name || entry.charId}</span>
                        <span
                          className="text-[10px] font-black px-1.5 py-0.5 rounded border shrink-0"
                          style={{
                            color: tier.colorHex,
                            borderColor: `${tier.colorHex}66`,
                            backgroundColor: `${tier.colorHex}18`,
                          }}
                        >
                          {tier.icon} {tier.label}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {entry.wins}V / {entry.losses}D ({winRate}%) · Daño prom: {avgDmg}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => previewCharacterVoice(entry.charId)}
                    title="Escuchar voz del personaje"
                    className="w-8 h-8 rounded-lg bg-[#0D111D] border border-[#222A3E] text-amber-300 hover:border-amber-400 flex items-center justify-center shrink-0"
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Relative wins impact bar */}
                <div className="h-2 rounded-full bg-[#04060A] border border-[#1A2030] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, barPct)}%`,
                      background: `linear-gradient(90deg, ${tier.colorHex}, ${char?.auraColor || '#FACC15'})`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                  <span>
                    Daño total: <strong className="text-rose-200">{entry.damageDealt.toLocaleString('es-ES')}</strong>
                  </span>
                  <span>
                    {tier.nextWins
                      ? `${nextTierPct}% hacia sig. rango (${tier.nextWins}V)`
                      : '👑 Rango máximo'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
