import { useEffect, useState } from 'react';
import { Flame, Skull, Trophy } from 'lucide-react';
import { Modal } from './Modal';
import { CharacterAvatar } from './CharacterAvatar';
import {
  combineBloodPactEffects,
  type MuseumBuildRunEntry,
  RISK_CURSE_PACTS,
} from '../utils/arenaExtras';

interface SalasMuseumAndPactsModalProps {
  open: boolean;
  onClose: () => void;
  initialTab: 'pacts' | 'museum';
  isTorre: boolean;
  selectedPactIds: string[];
  onTogglePact: (pactId: string) => void;
  museumEntries: MuseumBuildRunEntry[];
}

export function SalasMuseumAndPactsModal({
  open,
  onClose,
  initialTab,
  isTorre,
  selectedPactIds,
  onTogglePact,
  museumEntries,
}: SalasMuseumAndPactsModalProps) {
  const [tab, setTab] = useState<'pacts' | 'museum'>(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  const combined = combineBloodPactEffects(selectedPactIds);

  return (
    <Modal
      open={open}
      title={isTorre ? 'Torre · Pactos y Museo' : 'Salas · Pactos y Museo'}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070910] border border-[#1E2434]">
          <button
            type="button"
            onClick={() => setTab('pacts')}
            className={`min-h-[34px] rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'pacts'
                ? 'bg-red-600/30 border border-red-400/60 text-red-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            Pactos ({selectedPactIds.length}/2)
          </button>
          <button
            type="button"
            onClick={() => setTab('museum')}
            className={`min-h-[34px] rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'museum'
                ? 'bg-amber-500/25 border border-amber-400/60 text-amber-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Museo ({museumEntries.length}/10)
          </button>
        </div>

        {tab === 'pacts' ? (
          <div className="flex flex-col gap-2">
            <p className="text-[11px] text-slate-400 leading-snug">
              Combina hasta <strong className="text-white">2 bendiciones con maldición</strong> antes de iniciar para multiplicar tus recompensas y cambiar el estilo de juego.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RISK_CURSE_PACTS.map((pact) => {
                const active = selectedPactIds.includes(pact.id);
                const disabled = !active && selectedPactIds.length >= 2;
                return (
                  <button
                    key={pact.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onTogglePact(pact.id)}
                    className={`rounded-xl border p-2.5 text-left flex flex-col gap-1 transition-colors ${
                      active
                        ? 'bg-red-950/45 border-red-400/80 shadow-[0_0_12px_rgba(239,68,68,0.2)]'
                        : disabled
                        ? 'bg-[#06080E] border-[#151A26] opacity-45 cursor-not-allowed'
                        : 'bg-[#080B12] border-[#1F2638] hover:border-red-400/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white">
                        {pact.icon} {pact.label}
                      </span>
                      <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                        +{pact.rewardBonusPct}%
                      </span>
                    </div>
                    <div className="text-[10.5px] font-bold text-emerald-300">
                      ✓ {pact.blessingText}
                    </div>
                    <div className="text-[10.5px] font-bold text-rose-300">
                      ✕ {pact.curseText}
                    </div>
                  </button>
                );
              })}
            </div>
            {combined.active.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-100">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  Bonus total activo:
                </span>
                <strong className="text-amber-300 tabular-nums">
                  +{combined.rewardBonusPct}% recompensas
                </strong>
              </div>
            )}
          </div>
        ) : museumEntries.length === 0 ? (
          <div className="rounded-xl bg-[#070910] border border-[#1B2230] px-4 py-6 text-center text-xs text-slate-400">
            Completa o finaliza tu primera incursión para que aparezca en el Museo de Builds.
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-0.5">
            {museumEntries.map((entry, idx) => (
              <div
                key={entry.id}
                className="rounded-xl bg-[#080B12] border border-[#1F2638] px-3 py-2 flex items-center gap-2.5"
              >
                <span className="text-xs font-black text-amber-300 w-5 text-center shrink-0">
                  #{idx + 1}
                </span>
                <CharacterAvatar charId={entry.charId} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white truncate">
                      {entry.mode === 'torre' ? 'Piso' : 'Sala'} {entry.reachedFloor} · {entry.charName}
                    </span>
                    <span className="text-[9.5px] font-bold text-slate-400 shrink-0">
                      {new Date(entry.dateIso).toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate tabular-nums">
                    {entry.sagaTitle} · {entry.totalDamage.toLocaleString('es-ES')} daño · {entry.blessingsCount} bend.
                  </div>
                  {entry.pactLabels.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {entry.pactLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-400/35 text-[9px] font-bold text-red-200"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#F1F5F9]"
        >
          Cerrar
        </button>
      </div>
    </Modal>
  );
}
