import { ExerciseCatalogItem, WorkoutSession } from '../types';
import { workoutSeconds } from './running';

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

/** Pasa a «Pierna + Hyrox» los Pierna que lo son (no toca el resto) */
export function upgradePiernaHyrox(workouts: WorkoutSession[], catalog: ExerciseCatalogItem[]): WorkoutSession[] {
  return workouts.map((w) =>
    isPiernaWithHyrox(w, catalog)
      ? { ...w, type: 'piernahyrox', title: /hyrox/i.test(w.title) ? w.title : `${w.title} + Hyrox` }
      : w
  );
}
