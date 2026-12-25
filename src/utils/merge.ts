import { ExerciseCatalogItem, WorkoutSession } from '../types';
import { formatSpec, workoutSeconds } from './running';

/**
 * Pierna (o Torso) y Hyrox apuntados como dos entrenos el mismo día (antes no existía «Pierna + Hyrox»):
 * devuelve la pareja que se puede juntar, o null
 */
export function findStrengthHyroxPair(dayWorkouts: WorkoutSession[]): [WorkoutSession, WorkoutSession] | null {
  const strength = dayWorkouts.find((w) => (w.type === 'pierna' || w.type === 'torso') && w.exercises && !w.hyrox);
  const hyrox = dayWorkouts.find((w) => w.type === 'hyrox' && w.hyrox && !w.exercises?.length);
  return strength && hyrox ? [strength, hyrox] : null;
}

/** Un solo entreno con los ejercicios del primero y el Hyrox del segundo; el tiempo y los comentarios se suman */
export function mergeStrengthHyrox(strength: WorkoutSession, hyrox: WorkoutSession): WorkoutSession {
  const seconds = workoutSeconds(strength) + workoutSeconds(hyrox);
  const notes = [strength.notes, hyrox.notes].filter(Boolean).join(' · ');
  return {
    ...strength,
    type: strength.type === 'pierna' ? 'piernahyrox' : strength.type,
    title: /hyrox/i.test(strength.title) ? strength.title : `${strength.title} + Hyrox`,
    startedAt: strength.startedAt < hyrox.startedAt ? strength.startedAt : hyrox.startedAt,
    hyrox: hyrox.hyrox,
    totalSeconds: seconds > 0 ? seconds : '',
    separateSession: strength.separateSession && hyrox.separateSession,
    notes: notes || undefined,
  };
}

const HYROX_EXERCISE_RE = /wall\s*-?\s*balls?|\brow\s*-?\s*erg\b|\brow\b|ski\s*-?\s*erg|\bsled\b|trineo|burpee|farmer|sandbag|\bemom\b|circuito|air\s*bike|bike\s*-?\s*erg/i;

/** Un Pierna con parte de Hyrox (o con wall balls, remo, EMOM… como ejercicio) es un Pierna + Hyrox */
export function isPiernaWithHyrox(w: WorkoutSession, catalog: ExerciseCatalogItem[]): boolean {
  if (w.type !== 'pierna') return false;
  const h = w.hyrox;
  if (h && (h.stations?.length || h.extraCircuits?.length || h.extras?.length || h.warmUpDistanceKm || h.warmUpSeconds)) return true;
  const hyroxIds = new Set(catalog.filter((c) => c.group === 'hyrox').map((c) => c.id));
  return (w.exercises ?? []).some((ex) => hyroxIds.has(ex.exerciseId) || HYROX_EXERCISE_RE.test(ex.exerciseName ?? ''));
}

/** Un Hyrox suelto tiene un solo tiempo, el total (el que se edita): si traía otro en totalSeconds, manda ese */
export function singleHyroxTime(w: WorkoutSession): WorkoutSession {
  if (w.type !== 'hyrox' || !w.hyrox || w.exercises || !num(w.totalSeconds)) return w;
  return { ...w, totalSeconds: '', hyrox: { ...w.hyrox, totalDurationSeconds: w.totalSeconds as number } };
}

/** Carreras: las series escritas siempre igual («5x800 m», «5x10 min»), también en el título */
export function tidyRunSpec(w: WorkoutSession): WorkoutSession {
  if (!w.run) return w;
  const spec = w.run.intervalsSpec;
  return {
    ...w,
    title: typeof w.title === 'string' ? formatSpec(w.title) : w.title,
    run: spec ? { ...w.run, intervalsSpec: formatSpec(spec) } : w.run,
  };
}

/** Pasa a «Pierna + Hyrox» los Pierna que lo son, un solo tiempo en los Hyrox y series bien escritas (no toca el resto) */
export function upgradePiernaHyrox(workouts: WorkoutSession[], catalog: ExerciseCatalogItem[]): WorkoutSession[] {
  return workouts.map((w) =>
    isPiernaWithHyrox(w, catalog)
      ? { ...w, type: 'piernahyrox', title: /hyrox/i.test(w.title) ? w.title : `${w.title} + Hyrox` }
      : tidyRunSpec(singleHyroxTime(w))
  );
}

/** Tiempo y ppm de Garmin de un día, para rellenar entrenos apuntados en la app sin esos datos */
export interface GarminHint {
  date: string;
  startedAt: string;
  kind: 'run' | 'bici' | 'gym' | 'hyrox' | 'monte';
  seconds: number | '';
  avgHr: number | '';
  maxHr: number | '';
  title?: string;
}

const num = (v: number | '' | undefined | null) => (typeof v === 'number' && v > 0 ? v : 0);

/**
 * Pone el tiempo (y las ppm si faltan) de Garmin en los entrenos del mismo día que no lo tienen.
 * Carrera con carrera y bici con bici, por orden de hora; fuerza/Hyrox con las actividades de gimnasio del día:
 * si hay tantas como entrenos, una a una; si hay un solo entreno, la suma de todas. Nunca crea entrenos ni pisa datos.
 */
export function applyGarminHints(workouts: WorkoutSession[], hints: GarminHint[]): { workouts: WorkoutSession[]; filled: number } {
  const byId = new Map(workouts.map((w) => [w.id, w]));
  let filled = 0;
  const dates = [...new Set(hints.map((h) => h.date))];
  const byStart = (a: { startedAt: string }, b: { startedAt: string }) => (a.startedAt ?? '').localeCompare(b.startedAt ?? '');

  for (const date of dates) {
    const day = workouts.filter((w) => w.date === date);
    const dayHints = hints.filter((h) => h.date === date);

    // Carrera y bici
    for (const [type, kind] of [
      ['run', 'run'],
      ['bici', 'bici'],
    ] as const) {
      const ws = day.filter((w) => w.type === type).sort(byStart);
      const hs = dayHints.filter((h) => h.kind === kind).sort(byStart);
      if (ws.length !== hs.length) continue;
      ws.forEach((w, i) => {
        const h = hs[i];
        const next = { ...byId.get(w.id)! };
        let changed = false;
        if (next.run) {
          const run = { ...next.run };
          if (!num(run.durationSeconds) && num(h.seconds)) {
            run.durationSeconds = h.seconds;
            run.avgPaceSecPerKm = num(run.distanceKm) ? (h.seconds as number) / (run.distanceKm as number) : run.avgPaceSecPerKm;
            changed = true;
          }
          if (!num(run.avgHr) && num(h.avgHr)) (run.avgHr = h.avgHr), (changed = true);
          if (!num(run.maxHr) && num(h.maxHr)) (run.maxHr = h.maxHr), (changed = true);
          next.run = run;
        }
        if (next.bike) {
          const bike = { ...next.bike };
          if (!num(bike.durationSeconds) && num(h.seconds)) (bike.durationSeconds = h.seconds), (changed = true);
          if (!num(bike.avgHr) && num(h.avgHr)) (bike.avgHr = h.avgHr), (changed = true);
          if (!num(bike.maxHr) && num(h.maxHr)) (bike.maxHr = h.maxHr), (changed = true);
          next.bike = bike;
        }
        if (changed) {
          byId.set(w.id, next);
          filled++;
        }
      });
    }

    // Fuerza, Hyrox y otros con las actividades de gimnasio
    const ws = day.filter((w) => ['torso', 'pierna', 'piernahyrox', 'hyrox', 'otro'].includes(w.type)).sort(byStart);
    const hs = dayHints.filter((h) => h.kind === 'gym' || h.kind === 'hyrox').sort(byStart);
    if (!ws.length || !hs.length) continue;
    let groups: GarminHint[][] | null = null;
    if (ws.length === hs.length) groups = hs.map((h) => [h]);
    else if (ws.length === 1) groups = [hs];
    if (!groups) continue;
    ws.forEach((w, i) => {
      const group = groups![i];
      const seconds = group.reduce((a, h) => a + num(h.seconds), 0);
      const avg = seconds ? Math.round(group.reduce((a, h) => a + num(h.avgHr) * num(h.seconds), 0) / seconds) : 0;
      const max = Math.max(0, ...group.map((h) => num(h.maxHr)));
      const next = { ...byId.get(w.id)! };
      let changed = false;
      if (next.hyrox && !next.exercises) {
        if (!num(next.totalSeconds) && !num(next.hyrox.totalDurationSeconds) && seconds) {
          next.hyrox = { ...next.hyrox, totalDurationSeconds: seconds };
          changed = true;
        }
      } else if (!num(next.totalSeconds) && seconds) (next.totalSeconds = seconds), (changed = true);
      if (next.hyrox && !next.exercises && !num(next.hyrox.avgHr) && avg) {
        next.hyrox = { ...next.hyrox, avgHr: avg, maxHr: num(next.hyrox.maxHr) || max || '' };
        changed = true;
      }
      if (changed) {
        byId.set(w.id, next);
        filled++;
      }
    });
  }
  return { workouts: workouts.map((w) => byId.get(w.id) ?? w), filled };
}
