import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { ExerciseCatalogItem, MuscleGroup } from '../types';

type FilterGroup = 'all' | 'torso' | 'pierna' | 'core' | 'hyrox';

interface ExercisePickerModalProps {
  catalog: ExerciseCatalogItem[];
  defaultGroup?: FilterGroup;
  onSelect: (exercise: ExerciseCatalogItem) => void;
  onCreateExercise: (name: string, group: MuscleGroup) => ExerciseCatalogItem;
  onClose: () => void;
}

export function ExercisePickerModal({
  catalog,
  defaultGroup = 'all',
  onSelect,
  onCreateExercise,
  onClose,
}: ExercisePickerModalProps) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<FilterGroup>(defaultGroup);
  // Crear ejercicio: nombre + grupo (en Torso hay que elegir la zona; Pierna/Core/Hyrox ya vienen marcados)
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<MuscleGroup | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      const matchesGroup =
        groupFilter === 'all' ||
        (groupFilter === 'torso' ? item.group.startsWith('torso-') : item.group === groupFilter);
      const matchesQuery = !q || item.name.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [catalog, groupFilter, query]);

  const startCreate = () => {
    setNewName(query.trim());
    setNewGroup(groupFilter === 'all' || groupFilter === 'torso' ? null : groupFilter);
    setCreating(true);
  };

  const trimmedName = newName.trim();
  const duplicate = catalog.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase());
  const canCreate = trimmedName.length > 0 && newGroup !== null && !duplicate;

  const handleCreate = () => {
    if (!canCreate || !newGroup) return;
    onSelect(onCreateExercise(trimmedName, newGroup));
  };

  const GROUP_LABELS: Record<MuscleGroup, string> = {
    'torso-hombro': 'Torso - Hombro',
    'torso-pectoral': 'Torso - Pectoral',
    'torso-espalda': 'Torso - Espalda',
    'torso-brazo': 'Torso - Brazo',
    pierna: 'Pierna',
    core: 'Core',
    hyrox: 'Hyrox',
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Elegir ejercicio</h3>
          <button type="button" onClick={onClose} style={{ padding: 6 }} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            color="#94a3b8"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            placeholder="Buscar o escribir ejercicio nuevo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {(
            [
              ['all', 'Todos'],
              ['torso', 'Torso'],
              ['pierna', 'Pierna'],
              ['core', 'Core'],
              ['hyrox', 'Hyrox'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`pill ${groupFilter === key ? 'active' : ''}`}
              style={{ whiteSpace: 'nowrap' }}
              onClick={() => setGroupFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          {creating ? (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface-2)' }}>
              <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                Ejercicio nuevo
              </span>
              <input
                className="input"
                placeholder="Nombre del ejercicio"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(Object.keys(GROUP_LABELS) as MuscleGroup[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`pill ${newGroup === g ? 'active' : ''}`}
                    onClick={() => setNewGroup(g)}
                  >
                    {GROUP_LABELS[g]}
                  </button>
                ))}
              </div>
              {duplicate && (
                <span style={{ fontSize: '0.78rem', color: '#f87171' }}>Ya hay un ejercicio con ese nombre.</span>
              )}
              {!duplicate && trimmedName && newGroup === null && (
                <span className="muted" style={{ fontSize: '0.78rem' }}>Elige a qué grupo pertenece.</span>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-primary" disabled={!canCreate} style={{ opacity: canCreate ? 1 : 0.5 }} onClick={handleCreate}>
                  <Plus size={18} />
                  Crear y añadir
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn-primary" style={{ justifyContent: 'flex-start' }} onClick={startCreate}>
              <Plus size={18} />
              {query.trim() && !filtered.some((f) => f.name.toLowerCase() === query.trim().toLowerCase())
                ? `Crear "${query.trim()}"`
                : 'Crear ejercicio nuevo'}
            </button>
          )}

          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: 12,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                textAlign: 'left',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.name}</span>
              <span className="muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase', whiteSpace: 'nowrap', marginLeft: 8 }}>
                {GROUP_LABELS[item.group] ?? item.group}
              </span>
            </button>
          ))}

          {filtered.length === 0 && !query.trim() && (
            <p className="muted" style={{ textAlign: 'center', padding: 20 }}>
              No hay ejercicios en esta categoría.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
