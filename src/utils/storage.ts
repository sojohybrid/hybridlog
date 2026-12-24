import { DEFAULT_EXERCISE_CATALOG } from '../data/presets';
import type { GarminHint } from './merge';
import { AppDataBackup, DayNote, ExerciseCatalogItem, SavedHyroxCircuit, Trip, WorkoutSession } from '../types';

const WORKOUTS_KEY = 'hybridlog_workouts_v1';
const CATALOG_KEY = 'hybridlog_catalog_v1';
const DRAFT_KEY = 'hybridlog_active_draft_v1';
const CIRCUITS_KEY = 'hybridlog_circuits_v1';
const DAY_NOTES_KEY = 'hybridlog_daynotes_v1';
const TRIPS_KEY = 'hybridlog_trips_v1';

function loadList<T>(key: string): T[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const loadDayNotes = () => loadList<DayNote>(DAY_NOTES_KEY);
export const saveDayNotes = (notes: DayNote[]) => localStorage.setItem(DAY_NOTES_KEY, JSON.stringify(notes));
export const loadTrips = () => loadList<Trip>(TRIPS_KEY);
export const saveTrips = (trips: Trip[]) => localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
const DELOAD_KEY = 'hybridlog_deload_weeks_v1';
export const loadDeloadWeeks = () => loadList<string>(DELOAD_KEY);
export const saveDeloadWeeks = (weeks: string[]) => localStorage.setItem(DELOAD_KEY, JSON.stringify(weeks));

export function loadCircuits(): SavedHyroxCircuit[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CIRCUITS_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCircuits(circuits: SavedHyroxCircuit[]): void {
  localStorage.setItem(CIRCUITS_KEY, JSON.stringify(circuits));
}

export function loadWorkouts(): WorkoutSession[] {
  try {
    const raw = localStorage.getItem(WORKOUTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkouts(workouts: WorkoutSession[]): void {
  localStorage.setItem(WORKOUTS_KEY, JSON.stringify(workouts));
}

export function loadCatalog(): ExerciseCatalogItem[] {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (!raw) return DEFAULT_EXERCISE_CATALOG;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_EXERCISE_CATALOG;
    const customItems = parsed.filter((item: ExerciseCatalogItem) => item.isCustom);
    return [...customItems, ...DEFAULT_EXERCISE_CATALOG];
  } catch {
    return DEFAULT_EXERCISE_CATALOG;
  }
}

export function saveCatalog(catalog: ExerciseCatalogItem[]): void {
  localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
}

export function loadDraft(): WorkoutSession | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WorkoutSession;
  } catch {
    return null;
  }
}

export function saveDraft(draft: WorkoutSession | null): void {
  if (!draft) {
    localStorage.removeItem(DRAFT_KEY);
    return;
  }
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function exportBackup(
  workouts: WorkoutSession[],
  catalog: ExerciseCatalogItem[],
  circuits: SavedHyroxCircuit[] = [],
  dayNotes: DayNote[] = [],
  trips: Trip[] = [],
  deloadWeeks: string[] = []
): string {
  const payload: AppDataBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    workouts,
    catalog,
    circuits,
    dayNotes,
    trips,
    deloadWeeks,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(jsonText: string): {
  workouts: WorkoutSession[];
  catalog: ExerciseCatalogItem[];
  /** undefined si la copia es antigua: entonces se conservan los que ya hay */
  circuits?: SavedHyroxCircuit[];
  dayNotes?: DayNote[];
  trips?: Trip[];
  deloadWeeks?: string[];
  /** Solo en los archivos de importación: tiempos y ppm de Garmin para rellenar entrenos ya apuntados */
  garminHints?: GarminHint[];
} {
  const parsed = JSON.parse(jsonText) as Partial<AppDataBackup>;
  if (!parsed || !Array.isArray(parsed.workouts)) {
    throw new Error('El archivo no tiene el formato de copia de seguridad válido.');
  }
  return {
    workouts: parsed.workouts,
    catalog: Array.isArray(parsed.catalog) && parsed.catalog.length > 0 ? parsed.catalog : DEFAULT_EXERCISE_CATALOG,
    circuits: Array.isArray(parsed.circuits) ? parsed.circuits : undefined,
    dayNotes: Array.isArray(parsed.dayNotes) ? parsed.dayNotes : undefined,
    trips: Array.isArray(parsed.trips) ? parsed.trips : undefined,
    deloadWeeks: Array.isArray(parsed.deloadWeeks) ? parsed.deloadWeeks : undefined,
    garminHints: Array.isArray((parsed as { garminHints?: unknown }).garminHints)
      ? ((parsed as { garminHints: GarminHint[] }).garminHints)
      : undefined,
  };
}
