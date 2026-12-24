import { useState } from 'react';
import { ChevronDown, Minus, Plus, Trash2 } from 'lucide-react';
import {
  EmomWallBallsConfig,
  ExerciseCatalogItem,
  MiniCircuitConfig,
  MuscleGroup,
  StrengthExerciseEntry,
  StrengthSet,
  WallBallsIntervalsConfig,
  WorkoutType,
} from '../types';
import { createId } from '../utils/format';
import { EmomFields } from './EmomFields';
import { ExercisePickerModal } from './ExercisePickerModal';

/** Ejercicio que se apunta como total de wall balls + kg, sin series (catálogo: presets.ts) */
const WB_INTERVALS_ID = 'wall-balls-30-30';

interface StrengthWorkoutEditorProps {
  workoutType: WorkoutType;
  exercises: StrengthExerciseEntry[];
  catalog: ExerciseCatalogItem[];
  onChangeExercises: (next: StrengthExerciseEntry[]) => void;
  onCreateExercise: (name: string, group: MuscleGroup) => ExerciseCatalogItem;
}

export function StrengthWorkoutEditor({
  workoutType,
  exercises,
  catalog,
  onChangeExercises,
  onCreateExercise,
}: StrengthWorkoutEditorProps) {
  const [pickerTargetIdx, setPickerTargetIdx] = useState<number | 'new' | null>(null);

  const defaultGroup =
    workoutType === 'torso'
      ? 'torso'
      : workoutType === 'pierna' || workoutType === 'piernahyrox'
        ? 'pierna'
        : workoutType === 'hyrox'
          ? 'hyrox'
          : 'all';

  const handleSelectExercise = (item: ExerciseCatalogItem) => {
    const isEmom = item.id === 'emom-wall-balls';
    const isMiniCircuit = item.id === 'mini-circuito-row-lunges-wb';
    const isWbIntervals = item.id === WB_INTERVALS_ID;
    if (pickerTargetIdx === 'new') {
      const newEntry: StrengthExerciseEntry = {
        id: createId(),
        exerciseId: item.id,
        exerciseName: item.name,
        ...(isWbIntervals ? { wallBallsIntervals: { reps: '', weightKg: '' } } : {}),
        sets:
          isEmom || isMiniCircuit || isWbIntervals
            ? []
            : [
                { id: createId(), reps: '', weight: '', completed: false },
                { id: createId(), reps: '', weight: '', completed: false },
              ],
        ...(isEmom
          ? {
              emom: {
                minutes: 10,
                evenReps: 15,
                evenWeightKg: 9,
                oddReps: 15,
                oddWeightKg: 6,
                completed: false,
              },
            }
          : {}),
        ...(isMiniCircuit
          ? {
              miniCircuit: {
                rounds: 3,
                rowMeters: '',
                rowRpe: '',
                lungesMeters: '',
                lungesKg: '',
                wallBallsReps: '',
                wallBallsKg: '',
                completed: false,
              },
            }
          : {}),
      };
      onChangeExercises([...exercises, newEntry]);
    } else if (typeof pickerTargetIdx === 'number') {
      const next = exercises.map((ex, i) => {
        if (i !== pickerTargetIdx) return ex;
        const changed: StrengthExerciseEntry = { ...ex, exerciseId: item.id, exerciseName: item.name };
        if (isWbIntervals && !ex.wallBallsIntervals) {
          changed.wallBallsIntervals = { reps: '', weightKg: '' };
          changed.sets = [];
        } else if (!isWbIntervals && ex.wallBallsIntervals) {
          delete changed.wallBallsIntervals;
          changed.sets = [
            { id: createId(), reps: '', weight: '', completed: false },
            { id: createId(), reps: '', weight: '', completed: false },
          ];
        }
        return changed;
      });
      onChangeExercises(next);
    }
    setPickerTargetIdx(null);
  };

  const setCount = (exIdx: number, targetCount: number) => {
    if (targetCount < 1 || targetCount > 15) return;
    const next = exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const current = [...ex.sets];
      if (targetCount > current.length) {
        const last = current[current.length - 1];
        while (current.length < targetCount) {
          current.push({
            id: createId(),
            reps: last ? last.reps : '',
            weight: last ? last.weight : '',
            completed: false,
          });
        }
      } else {
        current.length = targetCount;
      }
      return { ...ex, sets: current };
    });
    onChangeExercises(next);
  };

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<StrengthSet>) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s));
      return { ...ex, sets: nextSets };
    });
    onChangeExercises(next);
  };

  const removeExercise = (exIdx: number) => {
    onChangeExercises(exercises.filter((_, i) => i !== exIdx));
  };

  const updateEmom = (exIdx: number, patch: Partial<EmomWallBallsConfig>) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx || !ex.emom) return ex;
      return { ...ex, emom: { ...ex.emom, ...patch } };
    });
    onChangeExercises(next);
  };

  const updateWbIntervals = (exIdx: number, patch: Partial<WallBallsIntervalsConfig>) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx || !ex.wallBallsIntervals) return ex;
      return { ...ex, wallBallsIntervals: { ...ex.wallBallsIntervals, ...patch } };
    });
    onChangeExercises(next);
  };

  const updateMiniCircuit = (exIdx: number, patch: Partial<MiniCircuitConfig>) => {
    const next = exercises.map((ex, i) => {
      if (i !== exIdx || !ex.miniCircuit) return ex;
      return { ...ex, miniCircuit: { ...ex.miniCircuit, ...patch } };
    });
    onChangeExercises(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {exercises.map((ex, exIdx) => {
        return (
          <div key={ex.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                  Ejercicio {exIdx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerTargetIdx(exIdx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    textAlign: 'left',
                    padding: '2px 0',
                    color: '#f3f6fc',
                  }}
                >
                  <span>{ex.exerciseName}</span>
                  <ChevronDown size={16} color="#94a3b8" />
                </button>
              </div>

              <button
                type="button"
                className="btn-danger-ghost"
                onClick={() => removeExercise(exIdx)}
                aria-label="Eliminar ejercicio"
              >
                <Trash2 size={17} />
              </button>
            </div>

            {ex.wallBallsIntervals ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div>
                  <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Series
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="0"
                    className="input input-compact"
                    value={ex.wallBallsIntervals.series ?? ''}
                    onChange={(e) =>
                      updateWbIntervals(exIdx, { series: e.target.value === '' ? '' : Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Wall balls
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="0"
                    className="input input-compact"
                    value={ex.wallBallsIntervals.reps}
                    onChange={(e) =>
                      updateWbIntervals(exIdx, { reps: e.target.value === '' ? '' : Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                    Kg
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    placeholder="0"
                    className="input input-compact"
                    value={ex.wallBallsIntervals.weightKg}
                    onChange={(e) =>
                      updateWbIntervals(exIdx, { weightKg: e.target.value === '' ? '' : Number(e.target.value) })
                    }
                  />
                </div>
              </div>
            ) : ex.emom ? (
              <EmomFields emom={ex.emom} onChange={(patch) => updateEmom(exIdx, patch)} />
            ) : ex.miniCircuit ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                  <div>
                    <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                      Rondas
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="3"
                      className="input input-compact"
                      value={ex.miniCircuit.rounds}
                      onChange={(e) =>
                        updateMiniCircuit(exIdx, {
                          rounds: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                    <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                      ROW
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          Metros (m)
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="500"
                          className="input input-compact"
                          value={ex.miniCircuit.rowMeters}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              rowMeters: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          RPE
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          placeholder="8"
                          className="input input-compact"
                          value={ex.miniCircuit.rowRpe}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              rowRpe: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                    <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                      ZANCADAS
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          Metros (m)
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="50"
                          className="input input-compact"
                          value={ex.miniCircuit.lungesMeters}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              lungesMeters: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          Kg
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          placeholder="20"
                          className="input input-compact"
                          value={ex.miniCircuit.lungesKg}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              lungesKg: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                    <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                      WALL BALLS
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          Reps
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="20"
                          className="input input-compact"
                          value={ex.miniCircuit.wallBallsReps}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              wallBallsReps: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <div>
                        <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                          Kg
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          placeholder="6"
                          className="input input-compact"
                          value={ex.miniCircuit.wallBallsKg}
                          onChange={(e) =>
                            updateMiniCircuit(exIdx, {
                              wallBallsKg: e.target.value === '' ? '' : Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--surface-2)',
                    borderRadius: 10,
                    padding: '6px 10px',
                  }}
                >
                  <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                    Número de series
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="pill"
                      style={{ padding: '4px 10px' }}
                      onClick={() => setCount(exIdx, ex.sets.length - 1)}
                      aria-label="Quitar serie"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="tabular" style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>
                      {ex.sets.length}
                    </span>
                    <button
                      type="button"
                      className="pill"
                      style={{ padding: '4px 10px' }}
                      onClick={() => setCount(exIdx, ex.sets.length + 1)}
                      aria-label="Añadir serie"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '42px 1fr 1fr',
                    gap: 8,
                    alignItems: 'center',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'var(--muted)',
                    textTransform: 'uppercase',
                    padding: '0 2px',
                  }}
                >
                  <span>Serie</span>
                  <span style={{ textAlign: 'center' }}>Reps</span>
                  <span style={{ textAlign: 'center' }}>Kg</span>
                </div>

                {ex.sets.map((set, setIdx) => (
                  <div
                    key={set.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '42px 1fr 1fr',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <span
                      className="tabular"
                      style={{
                        height: 40,
                        borderRadius: 10,
                        background: 'var(--surface-2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        color: 'var(--muted)',
                      }}
                    >
                      {setIdx + 1}
                    </span>

                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="0"
                      className="input input-compact"
                      value={set.reps}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, {
                          reps: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />

                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      placeholder="0"
                      className="input input-compact"
                      value={set.weight}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, {
                          weight: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                ))}
              </>
            )}
          </div>
        );
      })}

      <button
        type="button"
        className="btn btn-secondary"
        style={{ borderStyle: 'dashed' }}
        onClick={() => setPickerTargetIdx('new')}
      >
        <Plus size={18} />
        Añadir ejercicio
      </button>

      {pickerTargetIdx !== null && (
        <ExercisePickerModal
          catalog={catalog}
          defaultGroup={defaultGroup}
          onSelect={handleSelectExercise}
          onCreateExercise={onCreateExercise}
          onClose={() => setPickerTargetIdx(null)}
        />
      )}
    </div>
  );
}
