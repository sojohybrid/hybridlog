export type WorkoutType = 'torso' | 'pierna' | 'hyrox' | 'run' | 'bici' | 'piernahyrox' | 'otro';

export type MuscleGroup =
  | 'torso-hombro'
  | 'torso-pectoral'
  | 'torso-espalda'
  | 'torso-brazo'
  | 'pierna'
  | 'core'
  | 'hyrox';

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  group: MuscleGroup;
  isCustom?: boolean;
}

export interface StrengthSet {
  id: string;
  reps: number | '';
  weight: number | '';
  completed: boolean;
}

export interface EmomWallBallsConfig {
  minutes: number | '';
  evenReps: number | '';
  evenWeightKg: number | '';
  oddReps: number | '';
  oddWeightKg: number | '';
  completed: boolean;
}

export interface MiniCircuitConfig {
  rounds: number | '';
  rowMeters: number | '';
  rowRpe: number | '';
  lungesMeters: number | '';
  lungesKg: number | '';
  wallBallsReps: number | '';
  wallBallsKg: number | '';
  completed: boolean;
}

export interface WallBallsIntervalsConfig {
  /** Nº de bloques de 30'' ON + 30'' OFF (opcional: los guardados antes no lo tienen) */
  series?: number | '';
  reps: number | '';
  weightKg: number | '';
}

export interface StrengthExerciseEntry {
  id: string;
  exerciseId: string;
  exerciseName: string;
  sets: StrengthSet[];
  emom?: EmomWallBallsConfig;
  miniCircuit?: MiniCircuitConfig;
  /** Wall Balls 30'' ON + 30'' OFF: total de wall balls y kg, sin series */
  wallBallsIntervals?: WallBallsIntervalsConfig;
  notes?: string;
}

export type RunSessionType = 'rodaje' | 'series' | 'tempo' | 'larga' | 'recuperacion';

export interface RunData {
  sessionType: RunSessionType;
  /** Cinta del gym (sin el campo = exterior, como los guardados antes) */
  treadmill?: boolean;
  distanceKm: number | '';
  durationSeconds: number | '';
  avgPaceSecPerKm: number | null;
  avgHr: number | '';
  maxHr?: number | '';
  warmUpDistanceKm?: number | '';
  /** Warm up por tiempo (en vez de km) */
  warmUpSeconds?: number | '';
  warmUpPace?: string;
  intervalsSpec?: string;
  intervalsDistanceKm?: number | '';
  intervalsPace?: string;
  /** Ritmo de cada serie (opcional; el general es intervalsPace) */
  intervalPaces?: string[];
  intervalsAvgHr?: number | '';
  intervalsMaxHr?: number | '';
  intervalsRestSec?: number | '';
  /** Tempo: ritmo de la recuperación (se trota) */
  intervalsRestPace?: string;
  coolDownDistanceKm?: number | '';
  /** Cool down por tiempo (en vez de km) */
  coolDownSeconds?: number | '';
  coolDownPace?: string;
  effort?: number;
  notes?: string;
}

/** Bici: solo distancia y tiempo (va aparte de RunData para no mezclar sus km con los de correr) */
export interface BikeData {
  distanceKm: number | '';
  durationSeconds: number | '';
  /** Opcional: los guardados antes no lo tienen */
  avgHr?: number | '';
  maxHr?: number | '';
}

export type HyroxMode = 'circuito' | 'simulacro';

export interface HyroxStationEntry {
  id: string;
  stationName: string;
  target: string;
  weightKg: number | '';
  durationSeconds: number | '';
  pace?: string;
  /** Ergs: hecha por tiempo (durationSeconds) en vez de por distancia (target vacío) */
  byTime?: boolean;
  /** Solo en la estación "EMOM Wall Balls": sustituye a distancia/reps, kg y tiempo */
  emom?: EmomWallBallsConfig;
  /** Solo en la estación de Wall Balls 30'' ON + 30'' OFF: series, total de wall balls y kg */
  intervals?: WallBallsIntervalsConfig;
  completed: boolean;
  notes?: string;
}

export interface HyroxData {
  /** Bloques sueltos fuera de los circuitos (EMOM Wall Balls, Wall Balls 30'' ON + 30'' OFF); opcional */
  extras?: HyroxStationEntry[];
  mode: HyroxMode;
  /** Warm up corriendo antes del Hyrox (opcional; cuenta en los km semanales) */
  warmUpDistanceKm?: number | '';
  /** Warm up por tiempo (en vez de km); los km salen del ritmo */
  warmUpSeconds?: number | '';
  warmUpPace?: string;
  rounds: number | '';
  /** Descanso entre rondas en segundos (solo modo circuito; opcional en los guardados antes) */
  restBetweenRoundsSec?: number | '';
  totalDurationSeconds: number | '';
  avgHr: number | '';
  /** PPM máxima del entreno entero (opcional en los guardados antes) */
  maxHr?: number | '';
  /** Sensaciones / esfuerzo (1–10); solo en Hyrox suelto */
  effort?: number;
  stations: HyroxStationEntry[];
  /** Circuitos 2, 3… del mismo entreno (el 1 son rounds/restBetweenRoundsSec/stations de arriba) */
  extraCircuits?: HyroxCircuit[];
  notes?: string;
}

export interface HyroxCircuit {
  id: string;
  rounds: number | '';
  restBetweenRoundsSec?: number | '';
  /** Descanso (seg) entre el circuito anterior y este; el circuito 1 no lleva */
  restBeforeSec?: number | '';
  stations: HyroxStationEntry[];
}

/** Mini circuito guardado por el usuario para cargarlo en cualquier entreno de Hyrox */
export interface SavedHyroxCircuit {
  id: string;
  name: string;
  rounds: number | '';
  restBetweenRoundsSec?: number | '';
  stations: Omit<HyroxStationEntry, 'id'>[];
}

export interface WorkoutSession {
  id: string;
  type: WorkoutType;
  title: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO
  finishedAt?: string; // ISO
  durationMinutes?: number;
  /** Tiempo total del entreno en segundos (Torso, Pierna, Otro…); en carrera, bici y Hyrox, si falta, vale el suyo */
  totalSeconds?: number | '';
  /** Doble sesión: este entreno cuenta aparte aunque haya otro el mismo día (p. ej. pierna por la mañana y monte por la tarde) */
  separateSession?: boolean;
  exercises?: StrengthExerciseEntry[];
  run?: RunData;
  bike?: BikeData;
  hyrox?: HyroxData;
  notes?: string;
}

export interface AppDataBackup {
  version: number;
  exportedAt: string;
  workouts: WorkoutSession[];
  catalog: ExerciseCatalogItem[];
  /** Mini circuitos de Hyrox (las copias antiguas no los tienen) */
  circuits?: SavedHyroxCircuit[];
  /** Notas sueltas de un día (fisio, molestias…); las copias antiguas no las tienen */
  dayNotes?: DayNote[];
  /** Viajes, marcados en la vista de semanas; las copias antiguas no los tienen */
  trips?: Trip[];
  /** Semanas de descarga (el lunes de cada una, YYYY-MM-DD); las copias antiguas no las tienen */
  deloadWeeks?: string[];
}

/** Nota de un día sin entreno asociado (p. ej. «Fisio»), o de una semana entera */
export interface DayNote {
  id: string;
  date: string; // YYYY-MM-DD (en las de semana, su lunes)
  text: string;
  /** Sin el campo = nota de ese día */
  scope?: 'week';
}

/** Viaje: se marca en todos los días entre startDate y endDate (ambos incluidos) */
export interface Trip {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}
