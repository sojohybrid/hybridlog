import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bike,
  CheckCircle2,
  Copy,
  Dumbbell,
  Flame,
  Footprints,
  History,
  Settings,
  X,
} from 'lucide-react';
import { PIERNA_TEMPLATE, TORSO_TEMPLATES, WORKOUT_META } from './data/presets';
import { BikeWorkoutEditor } from './components/BikeWorkoutEditor';
import { HyroxWorkoutEditor } from './components/HyroxWorkoutEditor';
import { HistoryView } from './components/HistoryView';
import { RunWorkoutEditor } from './components/RunWorkoutEditor';
import { SettingsView } from './components/SettingsView';
import { StatsView } from './components/StatsView';
import { StrengthWorkoutEditor } from './components/StrengthWorkoutEditor';
import { WeeksView } from './components/WeeksView';
import { upgradePiernaHyrox } from './utils/merge';
import { DayNote, ExerciseCatalogItem, MuscleGroup, SavedHyroxCircuit, Trip, WorkoutSession, WorkoutType } from './types';
import { createId, getTodayIso } from './utils/format';
import {
  loadCatalog,
  loadCircuits,
  loadDayNotes,
  loadDraft,
  loadTrips,
  loadDeloadWeeks,
  loadWorkouts,
  saveCatalog,
  saveCircuits,
  saveDayNotes,
  saveDraft,
  saveTrips,
  saveDeloadWeeks,
  saveWorkouts,
} from './utils/storage';

type Tab = 'train' | 'history' | 'stats' | 'settings';

function createEmptyWorkout(type: WorkoutType): WorkoutSession {
  const base: WorkoutSession = {
    id: createId(),
    type,
    title: WORKOUT_META[type].label,
    date: getTodayIso(),
    startedAt: new Date().toISOString(),
  };

  if (type === 'run') {
    base.run = {
      sessionType: 'rodaje',
      distanceKm: '',
      durationSeconds: '',
      avgPaceSecPerKm: null,
      avgHr: '',
    };
  } else if (type === 'bici') {
    base.bike = { distanceKm: '', durationSeconds: '' };
  } else if (type === 'hyrox') {
    base.hyrox = {
      mode: 'circuito',
      rounds: 1,
      totalDurationSeconds: '',
      avgHr: '',
      stations: [],
    };
  } else {
    base.exercises = [];
    // Pierna + Hyrox: los ejercicios de pierna arriba y la parte de Hyrox debajo
    if (type === 'piernahyrox') {
      base.hyrox = { mode: 'circuito', rounds: 1, totalDurationSeconds: '', avgHr: '', stations: [] };
    }  }
  return base;
}

export function App() {
  const [tab, setTab] = useState<Tab>('train');
  const [workouts, setWorkouts] = useState<WorkoutSession[]>(() => upgradePiernaHyrox(loadWorkouts(), loadCatalog()));
  const [catalog, setCatalog] = useState<ExerciseCatalogItem[]>(() => loadCatalog());
  const [circuits, setCircuits] = useState<SavedHyroxCircuit[]>(() => loadCircuits());
  const [draft, setDraft] = useState<WorkoutSession | null>(() => loadDraft());
  const [showTorsoPicker, setShowTorsoPicker] = useState(false);
  const [dayNotes, setDayNotes] = useState<DayNote[]>(() => loadDayNotes());
  const [trips, setTrips] = useState<Trip[]>(() => loadTrips());
  const [deloadWeeks, setDeloadWeeks] = useState<string[]>(() => loadDeloadWeeks());
  const [historyMode, setHistoryMode] = useState<'weeks' | 'list'>('weeks');

  useEffect(() => {
    saveDayNotes(dayNotes);
  }, [dayNotes]);

  useEffect(() => {
    saveTrips(trips);
  }, [trips]);
  useEffect(() => {
    saveDeloadWeeks(deloadWeeks);
  }, [deloadWeeks]);

  useEffect(() => {
    saveWorkouts(workouts);
  }, [workouts]);

  useEffect(() => {
    saveCatalog(catalog);
  }, [catalog]);

  useEffect(() => {
    saveCircuits(circuits);
  }, [circuits]);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  const handleCreateExercise = (name: string, group: MuscleGroup): ExerciseCatalogItem => {
    const newItem: ExerciseCatalogItem = {
      id: `custom-${createId()}`,
      name,
      group,
      isCustom: true,
    };
    setCatalog((prev) => [newItem, ...prev]);
    return newItem;
  };

  // Un borrador es "edición" si su id ya está en el historial (lo abrió el botón Editar).
  // Se deduce del id para que siga funcionando si la app se cierra a mitad de la edición.
  const isEditingSaved = draft !== null && workouts.some((w) => w.id === draft.id);

  const handleFinishWorkout = () => {
    if (!draft) return;
    if (isEditingSaved) {
      const [saved] = upgradePiernaHyrox([draft], catalog);
      setWorkouts((prev) => prev.map((w) => (w.id === draft.id ? { ...saved, finishedAt: w.finishedAt } : w)));
    } else {
      const finished: WorkoutSession = {
        ...upgradePiernaHyrox([draft], catalog)[0],
        finishedAt: new Date().toISOString(),
      };
      setWorkouts((prev) => [finished, ...prev]);
    }
    setDraft(null);
    setTab('history');
  };

  const handleEditWorkout = (source: WorkoutSession) => {
    if (draft && !window.confirm('Tienes un entreno en curso. ¿Descartarlo para editar este?')) return;
    setDraft(JSON.parse(JSON.stringify(source)) as WorkoutSession);
    setTab('train');
  };

  const handleRepeatWorkout = (source: WorkoutSession) => {
    const cloned: WorkoutSession = {
      ...source,
      id: createId(),
      date: getTodayIso(),
      startedAt: new Date().toISOString(),
      finishedAt: undefined,
      notes: undefined,
      totalSeconds: '',
      exercises: source.exercises?.map((ex) => ({
        ...ex,
        id: createId(),
        sets: ex.sets.map((s) => ({ ...s, id: createId(), completed: false })),
      })),
      hyrox: source.hyrox
        ? {
            ...source.hyrox,
            totalDurationSeconds: '',
            avgHr: '',
            maxHr: '',
            stations: source.hyrox.stations.map((st) => ({
              ...st,
              id: createId(),
              // Por tiempo, el tiempo es el objetivo: se conserva
              durationSeconds: st.byTime ? st.durationSeconds : '',
              completed: false,
            })),
            extras: source.hyrox.extras?.map((st) => ({ ...st, id: createId(), completed: false })),
            extraCircuits: source.hyrox.extraCircuits?.map((c) => ({
              ...c,
              id: createId(),
              stations: c.stations.map((st) => ({
                ...st,
                id: createId(),
                durationSeconds: st.byTime ? st.durationSeconds : '',
                completed: false,
              })),
            })),
          }
        : undefined,
      run: source.run
        ? {
            ...source.run,
            durationSeconds: '',
            avgPaceSecPerKm: null,
            avgHr: '',
            notes: undefined,
          }
        : undefined,
      bike: source.bike ? { ...source.bike, durationSeconds: '', avgHr: '' } : undefined,
    };
    setDraft(cloned);
    setTab('train');
  };

  const handleOpenRun = (workout: WorkoutSession) => {
    if (workout.type !== 'run' || !workout.run) return;
    const cloned: WorkoutSession = {
      ...workout,
      id: createId(),
      date: getTodayIso(),
      startedAt: new Date().toISOString(),
      finishedAt: undefined,
    };
    setDraft(cloned);
    setTab('train');
  };

  const handleStartTorsoTemplate = (templateId: 'torso-a' | 'torso-b') => {
    const tpl = TORSO_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const workout = createEmptyWorkout('torso');
    workout.title = tpl.title;
    workout.exercises = tpl.exerciseIds.map((exId) => {
      const item = catalog.find((c) => c.id === exId);
      const numSets = tpl.defaultSets?.[exId] ?? 2;
      return {
        id: createId(),
        exerciseId: exId,
        exerciseName: item ? item.name : exId,
        sets: Array.from({ length: numSets }, () => ({
          id: createId(),
          reps: '',
          weight: '',
          completed: false,
        })),
      };
    });
    setDraft(workout);
    setShowTorsoPicker(false);
  };

  const handleStartPiernaTemplate = (type: 'pierna' | 'piernahyrox' = 'pierna') => {
    const workout = createEmptyWorkout(type);
    workout.title = type === 'pierna' ? PIERNA_TEMPLATE.title : WORKOUT_META.piernahyrox.label;
    workout.exercises = PIERNA_TEMPLATE.exerciseIds.map((exId) => {
      const item = catalog.find((c) => c.id === exId);
      const numSets = PIERNA_TEMPLATE.defaultSets[exId] ?? 2;
      return {
        id: createId(),
        exerciseId: exId,
        exerciseName: item ? item.name : exId,
        sets: Array.from({ length: numSets }, () => ({
          id: createId(),
          reps: '',
          weight: '',
          completed: false,
        })),
      };
    });
    setDraft(workout);
  };

  const lastStrength = workouts.find((w) => w.type === 'torso' || w.type === 'pierna');

  const renderIcon = (type: WorkoutType, color: string) => {
    switch (type) {
      case 'torso':
      case 'pierna':
        return <Dumbbell size={22} color={color} />;
      case 'hyrox':
      case 'piernahyrox':
        return <Flame size={22} color={color} />;
      case 'run':
        return <Footprints size={22} color={color} />;
      case 'bici':
        return <Bike size={22} color={color} />;
      default:
        return <Activity size={22} color={color} />;
    }
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
            Hybrid<span style={{ color: '#38bdf8' }}>Log</span>
          </div>
          <div className="muted" style={{ fontSize: '0.75rem' }}>
            {tab === 'train' &&
              (draft ? (isEditingSaved ? 'Editando entrenamiento' : 'Entrenamiento en curso') : 'Nuevo entrenamiento')}
            {tab === 'history' && 'Historial de sesiones'}
            {tab === 'stats' && 'Resumen y marcas personales'}
            {tab === 'settings' && 'Ajustes y copias de seguridad'}
          </div>
        </div>

        {tab === 'train' && draft && (
          <button
            type="button"
            className="btn btn-success"
            style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.88rem' }}
            onClick={handleFinishWorkout}
          >
            <CheckCircle2 size={16} />
            Guardar
          </button>
        )}
      </header>

      <main className="main-content">
        {tab === 'train' && !draft && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {(['torso', 'pierna', 'hyrox', 'run', 'bici', 'piernahyrox'] as WorkoutType[]).map((type, idx, arr) => {
                const meta = WORKOUT_META[type];
                // Si quedan impares, la última ocupa la fila entera, en horizontal y más baja
                const wide = arr.length % 2 === 1 && idx === arr.length - 1;
                return (
                  <button
                    key={type}
                    type="button"
                    className="card"
                    onClick={() => {
                      if (type === 'torso') {
                        setShowTorsoPicker(true);
                      } else if (type === 'pierna' || type === 'piernahyrox') {
                        handleStartPiernaTemplate(type);
                      } else {
                        setDraft(createEmptyWorkout(type));
                      }
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: wide ? 'row' : 'column',
                      alignItems: wide ? 'center' : 'flex-start',
                      gap: wide ? 12 : 10,
                      textAlign: 'left',
                      minHeight: wide ? undefined : 118,
                      gridColumn: wide ? '1 / -1' : undefined,
                      borderColor: 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: meta.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {renderIcon(type, meta.color)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{meta.label}</div>
                      <div className="muted" style={{ fontSize: '0.76rem', marginTop: 2 }}>
                        {meta.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDraft(createEmptyWorkout('otro'))}
            >
              <Activity size={18} color="#facc15" />
              Otro entrenamiento / Full Body
            </button>

            {lastStrength && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    Repetir última rutina
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ justifyContent: 'space-between' }}
                  onClick={() => handleRepeatWorkout(lastStrength)}
                >
                  <span>
                    {lastStrength.title} ({lastStrength.exercises?.length ?? 0} ejercicios)
                  </span>
                  <Copy size={16} color="#38bdf8" />
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'train' && draft && (
          <>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: WORKOUT_META[draft.type].bg,
                    color: WORKOUT_META[draft.type].color,
                    textTransform: 'uppercase',
                  }}
                >
                  {WORKOUT_META[draft.type].label}
                </span>

                <button
                  type="button"
                  className="btn-danger-ghost"
                  onClick={() => {
                    const msg = isEditingSaved
                      ? '¿Salir sin guardar los cambios? El entreno guardado no se toca.'
                      : '¿Descartar este entrenamiento?';
                    if (window.confirm(msg)) {
                      setDraft(null);
                      if (isEditingSaved) setTab('history');
                    }
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}
                >
                  <X size={15} />
                  {isEditingSaved ? 'Cancelar' : 'Descartar'}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <input
                  className="input"
                  style={{ fontWeight: 700 }}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Nombre del entreno"
                />
                <input
                  type="date"
                  className="input"
                  style={{ width: 'auto' }}
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </div>
            </div>

            {draft.type === 'run' && draft.run && (
              <RunWorkoutEditor
                run={draft.run}
                onChange={(nextRun) => setDraft({ ...draft, run: nextRun })}
              />
            )}

            {draft.type === 'bici' && draft.bike && (
              <BikeWorkoutEditor bike={draft.bike} onChange={(nextBike) => setDraft({ ...draft, bike: nextBike })} />
            )}


            {draft.exercises && (
              <StrengthWorkoutEditor
                workoutType={draft.type}
                exercises={draft.exercises}
                catalog={catalog}
                onChangeExercises={(nextExercises) => setDraft({ ...draft, exercises: nextExercises })}
                onCreateExercise={handleCreateExercise}
              />
            )}

            {/* Después de los ejercicios: en Pierna + Hyrox, la parte de Hyrox va debajo */}
            {draft.hyrox && (
              <HyroxWorkoutEditor
                hyrox={draft.hyrox}
                onChange={(nextHyrox) => setDraft({ ...draft, hyrox: nextHyrox })}
                savedCircuits={circuits}
                onSaveCircuit={(c) => setCircuits((prev) => [...prev, c])}
                onDeleteCircuit={(id) => setCircuits((prev) => prev.filter((c) => c.id !== id))}
              />
            )}
            {/* Tiempo total: en Torso, Pierna (+ Hyrox) y Otro (carrera, bici y Hyrox ya tienen el suyo) */}
            {(draft.exercises || draft.type === 'otro') && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  Tiempo total y ppm del entreno
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {(['h', 'min'] as const).map((unit) => {
                    const total = typeof draft.totalSeconds === 'number' ? draft.totalSeconds : 0;
                    const h = Math.floor(total / 3600);
                    const m = Math.floor((total % 3600) / 60);
                    return (
                      <input
                        key={unit}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        placeholder={unit === 'h' ? '1 h' : '15 min'}
                        className="input input-compact tabular"
                        value={(unit === 'h' ? h : m) || ''}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value || 0));
                          const sum = unit === 'h' ? v * 3600 + m * 60 : h * 3600 + v * 60;
                          setDraft({ ...draft, totalSeconds: sum > 0 ? sum : '' });
                        }}
                      />
                    );
                  })}
                </div>
                {/* PPM de la sesión (en Pierna + Hyrox van en la parte de Hyrox) */}
                {!draft.hyrox && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {(['avgHr', 'maxHr'] as const).map((k) => (
                      <div key={k}>
                        <label className="muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                          {k === 'avgHr' ? 'PPM media' : 'PPM max'}
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder={k === 'avgHr' ? '120' : '160'}
                          className="input input-compact tabular"
                          value={draft[k] ?? ''}
                          onChange={(e) => setDraft({ ...draft, [k]: e.target.value === '' ? '' : Number(e.target.value) })}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {/* Comentarios del entreno (todos los tipos). Los de carrera antiguos vivían en run.notes: se ven aquí y pasan a notes al editar */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Comentarios
              </label>
              <textarea
                rows={3}
                placeholder="Sensaciones, molestias, material..."
                className="input"
                style={{ resize: 'vertical' }}
                value={draft.notes ?? draft.run?.notes ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notes: e.target.value,
                    run: draft.run ? { ...draft.run, notes: undefined } : undefined,
                  })
                }
              />
            </div>

            <button type="button" className="btn btn-success" onClick={handleFinishWorkout}>
              <CheckCircle2 size={18} />
              {isEditingSaved ? 'Guardar cambios' : 'Finalizar y guardar entrenamiento'}
            </button>
          </>
        )}

        {tab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                className={`pill ${historyMode === 'weeks' ? 'active' : ''}`}
                onClick={() => setHistoryMode('weeks')}
              >
                Semanas
              </button>
              <button
                type="button"
                className={`pill ${historyMode === 'list' ? 'active' : ''}`}
                onClick={() => setHistoryMode('list')}
              >
                Lista
              </button>
            </div>
            {historyMode === 'weeks' ? (
              <WeeksView
                workouts={workouts}
                dayNotes={dayNotes}
                trips={trips}
                deloadWeeks={deloadWeeks}
                onToggleDeload={(monday) =>
                  setDeloadWeeks((prev) => (prev.includes(monday) ? prev.filter((m) => m !== monday) : [...prev, monday]))
                }
                onAddNote={(date, text, scope) =>
                  setDayNotes((prev) => [...prev, { id: createId(), date, text, ...(scope ? { scope } : {}) }])
                }
                onDeleteNote={(id) => setDayNotes((prev) => prev.filter((n) => n.id !== id))}
                onRepeatWorkout={handleRepeatWorkout}
                onEditWorkout={handleEditWorkout}
                onDeleteWorkout={(id) => setWorkouts((prev) => prev.filter((w) => w.id !== id))}
                onOpenRun={handleOpenRun}
                onMergeWorkouts={(merged, removeId) =>
                  setWorkouts((prev) => prev.filter((w) => w.id !== removeId).map((w) => (w.id === merged.id ? merged : w)))
                }
              />
            ) : (
              <HistoryView
                workouts={workouts}
                onRepeatWorkout={handleRepeatWorkout}
                onEditWorkout={handleEditWorkout}
                onDeleteWorkout={(id) => setWorkouts((prev) => prev.filter((w) => w.id !== id))}
                onOpenRun={handleOpenRun}
              />
            )}
          </div>
        )}

        {tab === 'stats' && <StatsView workouts={workouts} />}

        {tab === 'settings' && (
          <SettingsView
            workouts={workouts}
            catalog={catalog}
            circuits={circuits}
            dayNotes={dayNotes}
            trips={trips}
            deloadWeeks={deloadWeeks}
            onChangeTrips={setTrips}
            onImportData={(w, c, ci, dn, tr, dl) => {
              setWorkouts(w);
              setCatalog(c);
              if (ci) setCircuits(ci);
              if (dn) setDayNotes(dn);
              if (tr) setTrips(tr);
              if (dl) setDeloadWeeks(dl);
            }}
          />
        )}
      </main>

      {showTorsoPicker && (
        <div className="modal-backdrop" onClick={() => setShowTorsoPicker(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Elige rutina de Torso</h3>
              <button
                type="button"
                onClick={() => setShowTorsoPicker(false)}
                style={{ padding: 6 }}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {TORSO_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="card"
                  onClick={() => handleStartTorsoTemplate(tpl.id)}
                  style={{
                    textAlign: 'left',
                    background: 'var(--surface-2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: '1.02rem', color: '#38bdf8' }}>
                      {tpl.title}
                    </span>
                    <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                      {tpl.exerciseIds.length} ejercicios · 2 series
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: '0.78rem', lineHeight: 1.35 }}>
                    {tpl.exerciseIds
                      .map((id) => catalog.find((c) => c.id === id)?.name ?? id)
                      .join(' · ')}
                  </div>
                </button>
              ))}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDraft(createEmptyWorkout('torso'));
                  setShowTorsoPicker(false);
                }}
              >
                Torso libre (empezar vacío)
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        <button
          type="button"
          className={`nav-item ${tab === 'train' ? 'active' : ''}`}
          onClick={() => setTab('train')}
        >
          <Dumbbell size={20} />
          <span>Entrenar</span>
        </button>
        <button
          type="button"
          className={`nav-item ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <History size={20} />
          <span>Historial</span>
        </button>
        <button
          type="button"
          className={`nav-item ${tab === 'stats' ? 'active' : ''}`}
          onClick={() => setTab('stats')}
        >
          <BarChart3 size={20} />
          <span>Marcas</span>
        </button>
        <button
          type="button"
          className={`nav-item ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          <Settings size={20} />
          <span>Ajustes</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
