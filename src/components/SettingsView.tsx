import { useRef, useState } from 'react';
import { Download, Plane, Plus, Smartphone, Trash2, Upload } from 'lucide-react';
import { DayNote, ExerciseCatalogItem, SavedHyroxCircuit, Trip, WorkoutSession } from '../types';
import { createId, formatDateEs } from '../utils/format';
import { exportBackup, parseBackup } from '../utils/storage';
import { applyGarminHints } from '../utils/merge';

interface SettingsViewProps {
  workouts: WorkoutSession[];
  catalog: ExerciseCatalogItem[];
  circuits: SavedHyroxCircuit[];
  dayNotes: DayNote[];
  trips: Trip[];
  deloadWeeks: string[];
  onChangeTrips: (trips: Trip[]) => void;
  onImportData: (
    workouts: WorkoutSession[],
    catalog: ExerciseCatalogItem[],
    circuits?: SavedHyroxCircuit[],
    dayNotes?: DayNote[],
    trips?: Trip[],
    deloadWeeks?: string[]
  ) => void;
}

export function SettingsView({
  workouts,
  catalog,
  circuits,
  dayNotes,
  trips,
  deloadWeeks,
  onChangeTrips,
  onImportData,
}: SettingsViewProps) {
  const [tripName, setTripName] = useState('');
  const [tripFrom, setTripFrom] = useState('');
  const [tripTo, setTripTo] = useState('');

  const addTrip = () => {
    const name = tripName.trim();
    if (!name || !tripFrom) return;
    const [startDate, endDate] = [tripFrom, tripTo || tripFrom].sort();
    onChangeTrips([...trips, { id: createId(), name, startDate, endDate }]);
    setTripName('');
    setTripFrom('');
    setTripTo('');
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const importModeRef = useRef<'replace' | 'add'>('replace');

  const pickFile = (mode: 'replace' | 'add') => {
    if (
      mode === 'replace' &&
      workouts.length > 0 &&
      !window.confirm(
        `Importar SUSTITUYE tus ${workouts.length} entrenamientos por los del archivo. Para sumar sin borrar, usa «Añadir entrenos». ¿Seguir?`
      )
    )
      return;
    importModeRef.current = mode;
    fileInputRef.current?.click();
  };

  const handleExport = () => {
    const json = exportBackup(workouts, catalog, circuits, dayNotes, trips, deloadWeeks);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hybridlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Copia de seguridad descargada.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      if (importModeRef.current === 'add') {
        // Añadir: solo entra lo que no está ya (por id); no se borra nada
        // Mismo id = el mismo entreno (p. ej. uno importado antes): se actualiza con la versión del archivo
        const fileById = new Map(parsed.workouts.map((w) => [w.id, w]));
        const knownWorkouts = new Set(workouts.map((w) => w.id));
        const newWorkouts = parsed.workouts.filter((w) => !knownWorkouts.has(w.id));
        const updated = workouts.filter((w) => fileById.has(w.id)).length;
        const keptWorkouts = workouts.map((w) => fileById.get(w.id) ?? w);
        const knownExercises = new Set(catalog.map((c) => c.id));
        const newExercises = parsed.catalog.filter((c) => c.isCustom && !knownExercises.has(c.id));
        const knownCircuits = new Set(circuits.map((c) => c.id));
        const newCircuits = (parsed.circuits ?? []).filter((c) => !knownCircuits.has(c.id));
        const knownNotes = new Set(dayNotes.map((n) => n.id));
        const newNotes = (parsed.dayNotes ?? []).filter((n) => !knownNotes.has(n.id));
        const knownTrips = new Set(trips.map((tr) => tr.id));
        const newTrips = (parsed.trips ?? []).filter((tr) => !knownTrips.has(tr.id));
        // Tiempos y ppm de Garmin para los entrenos apuntados en la app que no los tienen
        const hinted = applyGarminHints([...newWorkouts, ...keptWorkouts], parsed.garminHints ?? []);
        onImportData(
          hinted.workouts,
          [...newExercises, ...catalog],
          [...circuits, ...newCircuits],
          [...dayNotes, ...newNotes],
          [...trips, ...newTrips],
          [...new Set([...deloadWeeks, ...(parsed.deloadWeeks ?? [])])]
        );
        setStatusMsg(
          `Añadidos ${newWorkouts.length} entrenamientos${updated ? ` y actualizados ${updated}` : ''}${
            hinted.filled ? `. Tiempo o ppm de Garmin puestos en ${hinted.filled}` : ''
          }. No se ha borrado nada.`
        );
      } else {
        onImportData(parsed.workouts, parsed.catalog, parsed.circuits, parsed.dayNotes, parsed.trips, parsed.deloadWeeks);
        setStatusMsg(`Importados ${parsed.workouts.length} entrenamientos correctamente.`);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error al importar el archivo.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Smartphone size={18} color="#38bdf8" />
          <h3 className="card-title">Usar en el móvil como App</h3>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.45 }}>
          Tus entrenamientos se guardan automáticamente en este dispositivo sin necesidad de internet.
          En el móvil, abre la web y pulsa <strong>Compartir → Añadir a pantalla de inicio</strong> (iPhone) o{' '}
          <strong>Menú → Instalar aplicación</strong> (Android).
        </p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 className="card-title">Copia de seguridad (JSON)</h3>
        <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
          Exporta tus datos para guardarlos o pasarlos del PC al móvil.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} />
            Exportar
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => pickFile('replace')}>
            <Upload size={16} />
            Importar
          </button>
        </div>

        <button type="button" className="btn btn-secondary" onClick={() => pickFile('add')}>
          <Plus size={16} />
          Añadir entrenos (sin borrar nada)
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {statusMsg && (
          <div style={{ fontSize: '0.82rem', color: '#34d399', fontWeight: 600 }}>{statusMsg}</div>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Plane size={18} color="#a78bfa" />
          <h3 className="card-title">Viajes</h3>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
          Salen marcados en Historial → Semanas.
        </p>
        {[...trips]
          .sort((a, b) => b.startDate.localeCompare(a.startDate))
          .map((tr) => (
            <div key={tr.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
              <span style={{ flex: 1 }}>
                <strong>{tr.name}</strong>
                <span className="muted">
                  {' · '}
                  {formatDateEs(tr.startDate)}
                  {tr.endDate !== tr.startDate ? ` – ${formatDateEs(tr.endDate)}` : ''}
                </span>
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                onClick={() => window.confirm(`¿Borrar el viaje «${tr.name}»?`) && onChangeTrips(trips.filter((x) => x.id !== tr.id))}
                aria-label={`Borrar ${tr.name}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        <input
          className="input input-compact"
          placeholder="Destino (p. ej. Japón)"
          value={tripName}
          onChange={(e) => setTripName(e.target.value)}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label className="muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
            Desde
            <input type="date" className="input input-compact" value={tripFrom} onChange={(e) => setTripFrom(e.target.value)} />
          </label>
          <label className="muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
            Hasta
            <input type="date" className="input input-compact" value={tripTo} onChange={(e) => setTripTo(e.target.value)} />
          </label>
        </div>
        <button type="button" className="btn btn-secondary" onClick={addTrip} disabled={!tripName.trim() || !tripFrom}>
          <Plus size={16} />
          Añadir viaje
        </button>
      </div>

      <div className="card">
        <div className="muted" style={{ fontSize: '0.82rem' }}>
          Total registrado: <strong>{workouts.length}</strong> entrenamientos ·{' '}
          <strong>{catalog.length}</strong> ejercicios en catálogo.
        </div>
      </div>
    </div>
  );
}
