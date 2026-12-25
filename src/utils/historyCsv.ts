import type { UserProfile } from '../types/animefit';

function csvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildWorkoutHistoryCsv(user: UserProfile): string {
  const header = [
    'fecha',
    'entreno',
    'duracion_min',
    'ejercicio',
    'serie',
    'peso_kg',
    'reps',
    'volumen_kg',
    'rir',
    'tipo_serie',
    'pr',
  ].join(',');

  const rows: string[] = [header];
  for (const h of user.history || []) {
    const dateStr = (h.date || '').slice(0, 10);
    const durMin = Math.max(0, Math.round((h.durationMs || 0) / 60000));
    const exercises = h.exercises || [];
    if (exercises.length === 0) {
      rows.push(
        [
          csvCell(dateStr),
          csvCell(h.name),
          csvCell(durMin),
          csvCell(''),
          csvCell(0),
          csvCell(0),
          csvCell(0),
          csvCell(h.volume || 0),
          csvCell(''),
          csvCell(''),
          csvCell('no'),
        ].join(',')
      );
      continue;
    }
    for (const ex of exercises) {
      const exName = ex.exName || ex.exId;
      (ex.sets || []).forEach((s, idx) => {
        if (!s.done) return;
        const w = typeof s.weight === 'number' ? s.weight : Number(s.weight) || 0;
        const r = typeof s.reps === 'number' ? s.reps : Number(s.reps) || 0;
        const vol = Math.round(w * r * 10) / 10;
        rows.push(
          [
            csvCell(dateStr),
            csvCell(h.name),
            csvCell(durMin),
            csvCell(exName),
            csvCell(idx + 1),
            csvCell(w),
            csvCell(r),
            csvCell(vol),
            csvCell(s.rir ?? ''),
            csvCell(s.setType || 'normal'),
            csvCell(s.isPR || s.isOneRmPR ? 'si' : 'no'),
          ].join(',')
        );
      });
    }
  }
  return `\uFEFF${rows.join('\r\n')}`;
}
