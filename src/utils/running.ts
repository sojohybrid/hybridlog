import { HyroxStationEntry, WorkoutSession } from '../types';
import { getTodayIso } from './format';

/** Estaciones de Hyrox que son correr */
const RUN_STATIONS = ['Run', 'Carrera 1 km'];

const positive = (v: number | '' | undefined | null) => (typeof v === 'number' && v > 0 ? v : 0);

/** Km de una estación de correr de Hyrox: "1000 m" → 1; "2 km" → 2; por tiempo no se sabe → 0 */
function stationKm(st: HyroxStationEntry): number {
  if (!RUN_STATIONS.includes(st.stationName) || st.byTime) return 0;
  const m = /^\s*([\d.,]+)\s*(km|m)?\s*$/i.exec(st.target ?? '');
  if (!m) return 0;
  const isKm = m[2]?.toLowerCase() === 'km';
  // "1.000 m" son mil metros, no uno
  const thousands = !isKm && /^\d{1,3}\.\d{3}$/.test(m[1]);
  const value = Number(thousands ? m[1].replace('.', '') : m[1].replace(',', '.'));
  if (!Number.isFinite(value)) return 0;
  return isKm ? value : value / 1000;
}

/** «5:15» → 315 s/km (0 si no se entiende) */
export function paceToSec(pace?: string): number {
  const m = /^\s*(\d+):(\d{1,2})\s*$/.exec(pace ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

/** Km del warm up: los puestos, o si se hizo por tiempo, tiempo ÷ ritmo */
export function warmUpKm(v: { warmUpDistanceKm?: number | ''; warmUpSeconds?: number | ''; warmUpPace?: string }): number {
  const km = positive(v.warmUpDistanceKm);
  if (km) return km;
  const pace = paceToSec(v.warmUpPace);
  return pace ? positive(v.warmUpSeconds) / pace : 0;
}

/**
 * Km corridos en un entreno: la carrera (exterior o cinta), el warm up de Hyrox
 * y las estaciones de correr de Hyrox multiplicadas por las rondas de su circuito. La bici no cuenta.
 */
export function runningKm(w: WorkoutSession): number {
  let km = w.run ? positive(w.run.distanceKm) : 0;
  const h = w.hyrox;
  if (h) {
    km += warmUpKm(h);
    const isSimulacro = h.mode === 'simulacro';
    const circuits = [{ rounds: h.rounds, stations: h.stations }, ...(isSimulacro ? [] : h.extraCircuits ?? [])];
    for (const c of circuits) {
      const rounds = isSimulacro ? 1 : positive(c.rounds) || 1;
      km += rounds * c.stations.reduce((sum, st) => sum + stationKm(st), 0);
    }
  }
  return km;
}

/**
 * Lo que duró el entreno en la app (de «empezar» a «terminar»), solo si se hizo en vivo:
 * mismo día del entreno y entre 10 min y 4 h (si se apuntó después, no vale)
 */
function liveSeconds(w: WorkoutSession): number {
  if (!w.startedAt || !w.finishedAt) return 0;
  const start = new Date(w.startedAt);
  const sec = (new Date(w.finishedAt).getTime() - start.getTime()) / 1000;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const startDay = `${start.getFullYear()}-${pad2(start.getMonth() + 1)}-${pad2(start.getDate())}`;
  return startDay === w.date && sec >= 600 && sec <= 4 * 3600 ? Math.round(sec) : 0;
}

/**
 * Tiempo total de un entreno (s), sea del tipo que sea: el general si está; si no, el de la carrera o la bici;
 * en fuerza (también con Hyrox), lo que duró en la app o, si no, el del Hyrox
 */
export function workoutSeconds(w: WorkoutSession): number {
  return (
    positive(w.totalSeconds) ||
    positive(w.run?.durationSeconds) ||
    positive(w.bike?.durationSeconds) ||
    // Hyrox suelto: el tiempo apuntado es el total; con fuerza (entrenos viejos), solo era la parte de Hyrox
    (w.exercises ? 0 : positive(w.hyrox?.totalDurationSeconds)) ||
    Math.max(liveSeconds(w), positive(w.hyrox?.totalDurationSeconds)) ||
    positive(w.durationMinutes) * 60
  );
}

/** «7 h 25 min», «45 min», «0 min» */
export function formatHours(seconds: number): string {
  const totalMin = Math.round(seconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Fecha «YYYY-MM-DD» válida (un entreno viejo o mal guardado no debe romper los cálculos por semanas) */
export const isValidDate = (d: unknown): d is string => typeof d === 'string' && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(d);

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Lunes (YYYY-MM-DD) de la semana de una fecha */
export function weekStartIso(dateIso: string): string {
  const d = fromIso(dateIso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toIso(d);
}

/** Las últimas `count` semanas (lunes a domingo), la actual primero, con sus km corridos y su tiempo entrenando (s) */
export function weeklyRunningKm(
  workouts: WorkoutSession[],
  count = 8
): { start: string; label: string; km: number; seconds: number }[] {
  const totals = new Map<string, number>();
  const times = new Map<string, number>();
  for (const w of workouts) {
    if (!isValidDate(w.date)) continue;
    const key = weekStartIso(w.date);
    const km = runningKm(w);
    if (km > 0) totals.set(key, (totals.get(key) ?? 0) + km);
    const sec = workoutSeconds(w);
    if (sec > 0) times.set(key, (times.get(key) ?? 0) + sec);
  }
  const fmt = (d: Date) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
  const weeks = [];
  const monday = fromIso(weekStartIso(getTodayIso()));
  for (let i = 0; i < count; i++) {
    const start = new Date(monday);
    start.setDate(monday.getDate() - 7 * i);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const startIso = toIso(start);
    weeks.push({
      start: startIso,
      label: `${fmt(start)} – ${fmt(end)}`,
      km: totals.get(startIso) ?? 0,
      seconds: times.get(startIso) ?? 0,
    });
  }
  return weeks;
}

/**
 * N.º de entrenos para los contadores: todo lo del mismo día cuenta como uno solo, salvo lo marcado como
 * doble sesión, que suma aparte (las horas y los km siempre suman todo)
 */
export function countSessions(workouts: WorkoutSession[]): number {
  const days = new Set(workouts.filter((w) => !w.separateSession).map((w) => w.date));
  return days.size + workouts.filter((w) => w.separateSession).length;
}

/** Escribe igual las series y sus unidades: «5x800m», «5 x 800» → «5x800 m»; «5x10'», «5x10min» → «5x10 min»; «90seg» → «90 s» */
export function formatSpec(text: string): string {
  return text
    .replace(/(\d)\s*[x×]\s*(?=\d)/gi, '$1x')
    .replace(/(\d)\s*(?:''|″|”|"|segundos?|segs?\b|secs?\b|s\b)/gi, '$1 s')
    .replace(/(\d)\s*(?:['’′]|minutos?|mins?\b)/gi, '$1 min')
    .replace(/(\d)\s*(?:kms?\b|kil[oó]metros?)/gi, '$1 km')
    .replace(/(\d)\s*(?:metros?|mts?\b|m\b)/gi, '$1 m')
    // Sin unidad y de 100 para arriba son metros
    .replace(/(\dx\d{3,5})(?!\d|[.,]\d|\s*(?:min|km|m|s)\b)/g, '$1 m')
    .replace(/(\d (?:min|km|m|s))(?=\d)/g, '$1 ')
    .trim();
}

/** Lo que mide cada serie: «2x400 m + 1x1 km» → [400, 400, 1000]; [] si no se entiende */
export function intervalSizes(spec: string | undefined): number[] {
  const parts = formatSpec(spec ?? '')
    .split('+')
    .map((p) => /^\s*(?:(\d+)x)?(\d+(?:[.,]\d+)?) (km|min|m|s)\b/.exec(p));
  if (!parts.length || parts.some((p) => !p)) return [];
  const isTime = (u: string) => u === 'min' || u === 's';
  if (new Set(parts.map((p) => isTime(p![3]))).size > 1) return [];
  const factor: Record<string, number> = { km: 1000, m: 1, min: 60, s: 1 };
  const sizes = parts.flatMap((p) =>
    Array<number>(Math.min(Number(p![1] ?? 1), 50)).fill(Number(p![2].replace(',', '.')) * factor[p![3]])
  );
  return sizes.length <= 50 && sizes.every((x) => x > 0) ? sizes : [];
}

/**
 * Ritmo medio de las series o bloques («3:52»); '' si no hay ninguno completo.
 * Series por distancia (5x800): media de los ritmos. Bloques por tiempo (3x8 min): media de las velocidades.
 * Bloques distintos («3 km + 2 km + 1 km»): cada uno pesa lo que mide.
 */
export function averagePace(paces: string[], spec?: string): string {
  const secs = paces
    .map((p) => /^(\d{1,2}):([0-5]\d)$/.exec(p))
    .filter((m): m is RegExpExecArray => Boolean(m))
    .map((m) => Number(m[1]) * 60 + Number(m[2]))
    .filter((s) => s > 0);
  if (!secs.length) return '';
  const byTime = /^\s*(?:\d+x)?[\d.,]+ (?:min|s)\b/.test(formatSpec(spec ?? ''));
  const sizes = intervalSizes(spec);
  const useSizes = sizes.length === secs.length && paces.length === secs.length;
  const weight = (i: number) => (useSizes ? sizes[i] : 1);
  const totalWeight = secs.reduce((a, _, i) => a + weight(i), 0);
  const avg = byTime
    ? totalWeight / secs.reduce((a, s, i) => a + weight(i) / s, 0)
    : secs.reduce((a, s, i) => a + s * weight(i), 0) / totalWeight;
  const total = Math.round(avg);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
