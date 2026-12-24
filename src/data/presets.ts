import { ExerciseCatalogItem, HyroxStationEntry, RunSessionType, WorkoutType } from '../types';

export const WORKOUT_META: Record<
  WorkoutType,
  { label: string; shortLabel: string; color: string; bg: string; description: string }
> = {
  torso: {
    label: 'Torso',
    shortLabel: 'Torso',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    description: 'Pecho, espalda, hombros y brazos',
  },
  pierna: {
    label: 'Pierna',
    shortLabel: 'Pierna',
    color: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.14)',
    description: 'Cuádriceps, femoral, glúteo y gemelo',
  },
  hyrox: {
    label: 'Hyrox',
    shortLabel: 'Hyrox',
    color: '#f97316',
    bg: 'rgba(249, 115, 22, 0.15)',
    description: 'Estaciones, tramos de 1 km y simulacros',
  },
  run: {
    label: 'Correr',
    shortLabel: 'Run',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.14)',
    description: 'Ritmo medio, distancia y ppm',
  },
  bici: {
    label: 'Bici',
    shortLabel: 'Bici',
    color: '#22d3ee',
    bg: 'rgba(34, 211, 238, 0.14)',
    description: 'Tiempo y distancia',
  },
  piernahyrox: {
    label: 'Pierna + Hyrox',
    shortLabel: 'P+Hyrox',
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.14)',
    description: 'Pierna y luego estaciones',
  },
  otro: {
    label: 'Otro',
    shortLabel: 'Otro',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.16)',
    description: 'Full body, movilidad o híbrido',
  },
};

export const RUN_SESSION_LABELS: Record<RunSessionType, string> = {
  rodaje: 'Rodaje suave',
  series: 'Series / Intervalos',
  tempo: 'Tempo / Umbral',
  larga: 'Tirada larga',
  recuperacion: 'Recuperación',
};

export const DEFAULT_EXERCISE_CATALOG: ExerciseCatalogItem[] = [
  // Torso - Hombro
  { id: 'elev-lat-sentado-manc', name: 'Elevaciones laterales sentado mancuernas', group: 'torso-hombro' },
  { id: 'elev-lat-pie-manc', name: 'Elevaciones laterales de pie mancuernas', group: 'torso-hombro' },
  { id: 'press-militar-libre-pie', name: 'Press militar barra libre de pie', group: 'torso-hombro' },
  { id: 'pec-deck-inverso', name: 'Pec deck inverso', group: 'torso-hombro' },

  // Torso - Pectoral
  { id: 'press-inclinado-30-manc', name: 'Press inclinado 30º mancuernas', group: 'torso-pectoral' },
  { id: 'press-inclinado-maq-neutro', name: 'Press inclinado máquina agarre neutro', group: 'torso-pectoral' },

  // Torso - Espalda
  { id: 'dominadas-lastradas-neutro', name: 'Dominadas lastradas agarre neutro', group: 'torso-espalda' },
  { id: 'jalon-pecho-biacromial', name: 'Jalón al pecho agarre biacromial', group: 'torso-espalda' },
  { id: 'remo-espalda-alta-maq-uni', name: 'Remo espalda alta máquina unilateral', group: 'torso-espalda' },

  // Torso - Brazo
  { id: 'curl-biceps-inclinado-45', name: 'Curl bíceps banco inclinado 45º', group: 'torso-brazo' },
  { id: 'curl-predicador-uni-75', name: 'Curl bíceps predicador unilateral banco 75º', group: 'torso-brazo' },
  { id: 'extension-triceps-polea', name: 'Extensión tríceps polea', group: 'torso-brazo' },
  { id: 'extension-triceps-katana', name: 'Extensión tríceps katana', group: 'torso-brazo' },

  // Pierna
  { id: 'gemelo-maquina-pie', name: 'Gemelo en máquina de pie', group: 'pierna' },
  { id: 'sentadilla-libre', name: 'Sentadilla libre', group: 'pierna' },
  { id: 'peso-muerto-rumano-manc', name: 'Peso muerto rumano mancuernas', group: 'pierna' },
  { id: 'box-step-up', name: 'Box step up con kettlebells', group: 'pierna' },
  { id: 'gemelo-unilateral-kb', name: 'Gemelo unilateral con kettlebell', group: 'pierna' },
  { id: 'zancadas-bulgaras', name: 'Zancadas búlgaras', group: 'pierna' },

  // Hyrox
  { id: 'emom-wall-balls', name: 'EMOM Wall Balls (pares / impares)', group: 'hyrox' },
  { id: 'wall-balls-30-30', name: "Wall Balls (30'' ON + 30'' OFF)", group: 'hyrox' },
];

export const PIERNA_TEMPLATE: {
  title: string;
  exerciseIds: string[];
  defaultSets: Record<string, number>;
} = {
  title: 'Pierna',
  exerciseIds: [
    'sentadilla-libre',
    'peso-muerto-rumano-manc',
    'box-step-up',
    'gemelo-unilateral-kb',
  ],
  defaultSets: {
    'sentadilla-libre': 3,
    'peso-muerto-rumano-manc': 2,
    'box-step-up': 3,
    'gemelo-unilateral-kb': 3,
  },
};

export const TORSO_TEMPLATES: {
  id: 'torso-a' | 'torso-b';
  title: string;
  exerciseIds: string[];
  defaultSets?: Record<string, number>;
}[] = [
  {
    id: 'torso-a',
    title: 'Torso A',
    exerciseIds: [
      'dominadas-lastradas-neutro',
      'elev-lat-sentado-manc',
      'press-inclinado-30-manc',
      'press-militar-libre-pie',
      'curl-biceps-inclinado-45',
      'extension-triceps-polea',
    ],
    defaultSets: {
      'dominadas-lastradas-neutro': 3,
      'elev-lat-sentado-manc': 3,
    },
  },
  {
    id: 'torso-b',
    title: 'Torso B',
    exerciseIds: [
      'elev-lat-pie-manc',
      'press-inclinado-maq-neutro',
      'jalon-pecho-biacromial',
      'remo-espalda-alta-maq-uni',
      'pec-deck-inverso',
      'extension-triceps-katana',
      'curl-predicador-uni-75',
    ],
    defaultSets: {
      'elev-lat-pie-manc': 3,
      'extension-triceps-katana': 3,
    },
  },
];

export interface HyroxStationFieldConfig {
  targetLabel: string;
  targetPlaceholder: string;
  showPace?: boolean;
  paceLabel?: string;
  pacePlaceholder?: string;
  showKg?: boolean;
  /** Unidad de la distancia; por defecto, metros */
  distanceUnit?: 'm' | 'km';
  /** Deja elegir entre hacerla por distancia o por tiempo */
  timeToggle?: boolean;
  /** Pide siempre el tiempo, además de la distancia */
  showTime?: boolean;
}

export const HYROX_STATION_FIELDS: Record<string, HyroxStationFieldConfig> = {
  Run: {
    targetLabel: 'Distancia',
    targetPlaceholder: '1000 m',
    showPace: true,
    paceLabel: 'Ritmo (/km)',
    pacePlaceholder: '4:15',
  },
  'Carrera 1 km': {
    targetLabel: 'Distancia',
    targetPlaceholder: '1000 m',
    showPace: true,
    paceLabel: 'Ritmo (/km)',
    pacePlaceholder: '4:15',
  },
  'Bike Erg': {
    timeToggle: true,
    targetLabel: 'Distancia',
    targetPlaceholder: '1000 m',
    showPace: true,
    paceLabel: 'Ritmo (/500m)',
    pacePlaceholder: '1:55',
  },
  SkiErg: {
    timeToggle: true,
    targetLabel: 'Distancia',
    targetPlaceholder: '1000 m',
    showPace: true,
    paceLabel: 'Ritmo (/500m)',
    pacePlaceholder: '1:58',
  },
  'Air Bike': { targetLabel: 'Distancia', targetPlaceholder: '2', distanceUnit: 'km', showTime: true },
  'Bici estática': { targetLabel: 'Distancia', targetPlaceholder: '10', distanceUnit: 'km', showTime: true },
  'Sled Push': { targetLabel: 'Distancia', targetPlaceholder: '50 m', showKg: true },
  'Sled Pull': { targetLabel: 'Distancia', targetPlaceholder: '50 m', showKg: true },
  'Burpee Broad Jumps': { targetLabel: 'Distancia', targetPlaceholder: '80 m' },
  Rowing: {
    timeToggle: true,
    targetLabel: 'Distancia',
    targetPlaceholder: '1000 m',
    showPace: true,
    paceLabel: 'Ritmo (/500m)',
    pacePlaceholder: '1:55',
  },
  'Farmers Carry': { targetLabel: 'Distancia', targetPlaceholder: '200 m', showKg: true },
  'Sandbag Lunges': { targetLabel: 'Distancia', targetPlaceholder: '100 m', showKg: true },
  'Wall Balls': { targetLabel: 'Reps', targetPlaceholder: '100 reps', showKg: true },
};

// Nombres nuevos; los viejos (Rowing, Bike Erg, Air Bike, Bici estática) se quedan para los entrenos ya guardados
HYROX_STATION_FIELDS.RowErg = HYROX_STATION_FIELDS.Rowing;
HYROX_STATION_FIELDS.BikeErg = HYROX_STATION_FIELDS['Bike Erg'];
HYROX_STATION_FIELDS.AirBike = HYROX_STATION_FIELDS['Air Bike'];

/** Van en la sección «Aparte del circuito», no como estación de un circuito */
export const HYROX_EXTRA_NAMES = ['EMOM Wall Balls', "Wall Balls 30'' ON + 30'' OFF"];

export const HYROX_STATION_TEMPLATES: Omit<HyroxStationEntry, 'id'>[] = [
  // Máquinas
  { stationName: 'SkiErg', target: '1000 m', weightKg: '', pace: '', durationSeconds: '', completed: false },
  { stationName: 'RowErg', target: '1000 m', weightKg: '', pace: '', durationSeconds: '', completed: false },
  { stationName: 'BikeErg', target: '1000 m', weightKg: '', pace: '', durationSeconds: '', completed: false },
  { stationName: 'AirBike', target: '', weightKg: '', durationSeconds: '', completed: false },
  // Carrera y resto, en el orden de Hyrox
  { stationName: 'Run', target: '1000 m', weightKg: '', pace: '', durationSeconds: '', completed: false },
  { stationName: 'Sled Push', target: '50 m', weightKg: 152, durationSeconds: '', completed: false },
  { stationName: 'Sled Pull', target: '50 m', weightKg: 103, durationSeconds: '', completed: false },
  { stationName: 'Burpee Broad Jumps', target: '80 m', weightKg: '', durationSeconds: '', completed: false },
  { stationName: 'Farmers Carry', target: '200 m', weightKg: 24, durationSeconds: '', completed: false },
  { stationName: 'Sandbag Lunges', target: '100 m', weightKg: 20, durationSeconds: '', completed: false },
  { stationName: 'Wall Balls', target: '100 reps', weightKg: 6, durationSeconds: '', completed: false },
  {
    stationName: 'EMOM Wall Balls',
    target: '',
    weightKg: '',
    durationSeconds: '',
    completed: false,
    emom: { minutes: 10, evenReps: 15, evenWeightKg: 9, oddReps: 15, oddWeightKg: 6, completed: false },
  },
  {
    stationName: "Wall Balls 30'' ON + 30'' OFF",
    target: '',
    weightKg: '',
    durationSeconds: '',
    completed: false,
    intervals: { series: '', reps: '', weightKg: 6 },
  },
];
