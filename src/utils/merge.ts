import { WorkoutSession } from '../types';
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
