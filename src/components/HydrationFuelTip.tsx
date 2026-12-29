import { Droplets } from 'lucide-react';

export type HydrationPhase = 'pre' | 'intra' | 'post';

interface HydrationFuelTipProps {
  phase: HydrationPhase;
  bodyWeightKg?: number;
  elapsedMinutes?: number;
  compact?: boolean;
}

function round50(val: number): number {
  return Math.round(val / 50) * 50;
}

function round5(val: number): number {
  return Math.round(val / 5) * 5;
}

export function HydrationFuelTip({
  phase,
  bodyWeightKg,
  elapsedMinutes = 0,
  compact = false,
}: HydrationFuelTipProps) {
  const bw =
    typeof bodyWeightKg === 'number' && bodyWeightKg >= 35 && bodyWeightKg <= 220
      ? bodyWeightKg
      : 72;

  let title = '';
  let items: Array<{ label: string; amount: string; timing: string }> = [];

  if (phase === 'pre') {
    const waterMl = round50(bw * 6);
    const carbsMin = round5(bw * 0.4);
    const carbsMax = round5(bw * 0.65);
    title = 'Pre-entreno sugerido';
    items = [
      {
        label: 'Agua',
        amount: `${waterMl} ml`,
        timing: '30–60 min antes',
      },
      {
        label: 'Carbohidratos ligeros',
        amount: `${carbsMin}–${carbsMax} g`,
        timing: '45–90 min antes (ej. fruta/avena)',
      },
      {
        label: 'Opcional: cafeína',
        amount: `${Math.round(bw * 2)}–${Math.round(bw * 3)} mg`,
        timing: 'Solo si entrenas temprano/con fatiga',
      },
    ];
  } else if (phase === 'intra') {
    const chunks = Math.max(1, Math.floor(Math.max(15, elapsedMinutes) / 15));
    const sipMl = round50(Math.max(150, Math.min(250, bw * 2.5)));
    const targetAccMl = round50(Math.min(1800, chunks * sipMl));
    title =
      elapsedMinutes >= 60
        ? `Intra-entreno (min ${elapsedMinutes} · sesión larga)`
        : `Intra-entreno (min ${elapsedMinutes})`;
    items = [
      {
        label: 'Agua',
        amount: `${sipMl} ml c/15–20 min (~${targetAccMl} ml acum.)`,
        timing: 'Sorbos cortos entre series',
      },
    ];
    if (elapsedMinutes >= 50) {
      items.push({
        label: 'Electrolitos + carbos',
        amount: '20–30 g carbos rápidos + pizca de sal',
        timing: 'Si superas 60 min o sudas mucho',
      });
    }
  } else {
    const rehydrateMl = round50(Math.max(500, bw * 8 + (elapsedMinutes >= 60 ? 250 : 0)));
    const protMin = round5(bw * 0.3);
    const protMax = round5(bw * 0.4);
    const carbMin = round5(bw * 0.5);
    const carbMax = round5(bw * 0.8);
    title = 'Recuperación post-entreno';
    items = [
      {
        label: 'Rehidratación',
        amount: `${rehydrateMl} ml`,
        timing: 'En los próximos 60 min',
      },
      {
        label: 'Proteína',
        amount: `${protMin}–${protMax} g`,
        timing: 'En las siguientes 1–2 h',
      },
      {
        label: 'Carbohidratos',
        amount: `${carbMin}–${carbMax} g`,
        timing: 'Para recargar glucógeno',
      },
    ];
  }

  if (compact) {
    return (
      <div className="rounded-xl bg-sky-950/35 border border-sky-400/35 px-3 py-1.5 flex items-start gap-2 text-[10.5px]">
        <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
        <div className="min-w-0 leading-snug text-sky-100/95">
          <span className="font-black text-sky-200">{title}: </span>
          {items.map((it, idx) => (
            <span key={it.label}>
              {idx > 0 ? ' · ' : ''}
              <strong>{it.label}</strong> {it.amount}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(10,20,30,0.95)_0%,rgba(7,10,16,0.98)_100%)] border border-sky-400/35 px-3.5 py-2.5 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 flex items-center justify-center shrink-0">
            <Droplets className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-sky-100 truncate">
              {title}
            </h3>
            <p className="text-[9.5px] text-slate-400 tabular-nums truncate">
              Orientado a {Math.round(bw)} kg corporales
            </p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {items.map((it) => (
          <div
            key={it.label}
            className="rounded-lg bg-[#070B12] border border-[#1B2638] px-2.5 py-1.5"
          >
            <div className="text-[10px] font-bold text-sky-300">{it.label}</div>
            <div className="text-[11.5px] font-black text-white tabular-nums">
              {it.amount}
            </div>
            <div className="text-[9.5px] text-slate-400 leading-tight">{it.timing}</div>
          </div>
        ))}
      </div>
      <p className="text-[9.5px] text-slate-500 leading-tight">
        Estimación general según peso y duración; ajusta a tu tolerancia y no sustituye consejo profesional.
      </p>
    </section>
  );
}
