import { useRef, useState } from 'react';
import { Download, Smartphone, Upload } from 'lucide-react';
import { ExerciseCatalogItem, SavedHyroxCircuit, WorkoutSession } from '../types';
import { exportBackup, parseBackup } from '../utils/storage';

interface SettingsViewProps {
  workouts: WorkoutSession[];
  catalog: ExerciseCatalogItem[];
  circuits: SavedHyroxCircuit[];
  onImportData: (workouts: WorkoutSession[], catalog: ExerciseCatalogItem[], circuits?: SavedHyroxCircuit[]) => void;
}

export function SettingsView({ workouts, catalog, circuits, onImportData }: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExport = () => {
    const json = exportBackup(workouts, catalog, circuits);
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
      onImportData(parsed.workouts, parsed.catalog, parsed.circuits);
      setStatusMsg(`Importados ${parsed.workouts.length} entrenamientos correctamente.`);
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
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            Importar
          </button>
        </div>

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

      <div className="card">
        <div className="muted" style={{ fontSize: '0.82rem' }}>
          Total registrado: <strong>{workouts.length}</strong> entrenamientos ·{' '}
          <strong>{catalog.length}</strong> ejercicios en catálogo.
        </div>
      </div>
    </div>
  );
}
