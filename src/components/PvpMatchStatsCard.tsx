export interface DuelSkillTelemetry {
  shot: number;
  special: number;
  ultimate: number;
}

export interface DuelSideStats {
  dmg: DuelSkillTelemetry;
  hits: DuelSkillTelemetry;
  dodges: number;
  kiChargeMs: number;
  bestCombo: number;
}

export interface DuelMatchStatsSnapshot {
  myName: string;
  oppName: string;
  me: DuelSideStats;
  opp: DuelSideStats;
  clashes: number;
}

export function createEmptyDuelSideStats(): DuelSideStats {
  return {
    dmg: { shot: 0, special: 0, ultimate: 0 },
    hits: { shot: 0, special: 0, ultimate: 0 },
    dodges: 0,
    kiChargeMs: 0,
    bestCombo: 0,
  };
}

function CompareRow({
  label,
  myVal,
  oppVal,
  format,
  accent,
}: {
  label: string;
  myVal: number;
  oppVal: number;
  format?: (n: number) => string;
  accent: string;
}) {
  const total = Math.max(1, myVal + oppVal);
  const myPct = myVal === 0 && oppVal === 0 ? 50 : Math.round((myVal / total) * 100);
  const fmt = format || ((n: number) => String(Math.round(n)));
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[10px] font-black tabular-nums">
        <span className={myVal >= oppVal && myVal > 0 ? 'text-emerald-300' : 'text-slate-300'}>
          {fmt(myVal)}
        </span>
        <span className="text-[9.5px] uppercase tracking-wider text-slate-400">{label}</span>
        <span className={oppVal > myVal ? 'text-rose-300' : 'text-slate-300'}>
          {fmt(oppVal)}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[#131928] overflow-hidden flex">
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${myPct}%`, backgroundColor: accent }}
        />
        <div
          className="h-full flex-1 bg-rose-500/75"
        />
      </div>
    </div>
  );
}

export function PvpMatchStatsCard({ stats }: { stats: DuelMatchStatsSnapshot }) {
  const myTotal = stats.me.dmg.shot + stats.me.dmg.special + stats.me.dmg.ultimate;
  const oppTotal = stats.opp.dmg.shot + stats.opp.dmg.special + stats.opp.dmg.ultimate;

  return (
    <div className="rounded-xl border border-white/10 bg-[#060912] p-3 text-left space-y-2">
      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
        <span className="text-emerald-300 truncate max-w-[38%]">{stats.myName}</span>
        <span className="text-amber-300">Estadísticas</span>
        <span className="text-rose-300 truncate max-w-[38%] text-right">{stats.oppName}</span>
      </div>

      <div className="space-y-1.5">
        <CompareRow label="Daño Total" myVal={myTotal} oppVal={oppTotal} accent="#22C55E" />
        <CompareRow label="Básico" myVal={stats.me.dmg.shot} oppVal={stats.opp.dmg.shot} accent="#38BDF8" />
        <CompareRow label="Especial" myVal={stats.me.dmg.special} oppVal={stats.opp.dmg.special} accent="#A855F7" />
        <CompareRow label="Definitiva" myVal={stats.me.dmg.ultimate} oppVal={stats.opp.dmg.ultimate} accent="#FACC15" />
        <CompareRow label="Esquivas" myVal={stats.me.dodges} oppVal={stats.opp.dodges} accent="#2DD4BF" />
        <CompareRow
          label="Carga Ki"
          myVal={stats.me.kiChargeMs / 1000}
          oppVal={stats.opp.kiChargeMs / 1000}
          format={(n) => `${n.toFixed(1)}s`}
          accent="#60A5FA"
        />
        <CompareRow
          label="Mejor Combo"
          myVal={stats.me.bestCombo}
          oppVal={stats.opp.bestCombo}
          format={(n) => `×${n}`}
          accent="#F97316"
        />
      </div>
      {stats.clashes > 0 && (
        <div className="text-center text-[10px] font-black text-amber-300 pt-0.5 tabular-nums">
          ⚡ {stats.clashes} {stats.clashes === 1 ? 'choque de energía' : 'choques de energía'}
        </div>
      )}
    </div>
  );
}
