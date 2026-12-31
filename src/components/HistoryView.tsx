import { useMemo, useState } from 'react';
import { Calendar, Copy, Pencil, Trash2 } from 'lucide-react';
import { RUN_SESSION_LABELS, WORKOUT_META } from '../data/presets';
import { HyroxCircuit, HyroxData, WorkoutSession, WorkoutType } from '../types';
import { formatBikeSpeed, formatDateEs, formatDuration, formatPace } from '../utils/format';
import { averagePace, formatHours, workoutSeconds } from '../utils/running';

/** «2 km · 5:15» o «10:00 · 5:30» */
function warmUpText(v: { warmUpDistanceKm?: number | ''; warmUpSeconds?: number | ''; warmUpPace?: string }): string {
  const amount = v.warmUpDistanceKm ? `${v.warmUpDistanceKm} km` : v.warmUpSeconds ? formatDuration(v.warmUpSeconds) : '';
  return [amount, v.warmUpPace].filter(Boolean).join(' · ');
}

interface HistoryViewProps {
  workouts: WorkoutSession[];
  onRepeatWorkout: (workout: WorkoutSession) => void;
  /** Abre un entreno ya guardado en el editor; al guardar, lo sustituye */
  onEditWorkout: (workout: WorkoutSession) => void;
  onDeleteWorkout: (id: string) => void;
  /** New prop: open a run workout for editing */
  onOpenRun?: (workout: WorkoutSession) => void;
  /** Dentro de un día de la vista de semanas: solo las tarjetas, sin filtros ni aviso de vacío */
  embedded?: boolean;
}

/** Circuitos con estaciones: si solo se hizo Finisher, no hay ninguno. El 1 son los campos de siempre; los demás, extraCircuits */
function doneCircuits(h: HyroxData): HyroxCircuit[] {
  return [
    { id: 'main', rounds: h.rounds, restBetweenRoundsSec: h.restBetweenRoundsSec, stations: h.stations },
    ...(h.mode === 'circuito' ? h.extraCircuits ?? [] : []),
  ].filter((c) => c.stations.length > 0);
}

/** Resumen de la tarjeta cerrada: «3×4 est.», «2 circuitos» o «Finisher» */
function hyroxSummary(h: HyroxData): string {
  const circuits = doneCircuits(h);
  if (circuits.length === 0) return h.extras?.length ? 'Finisher' : '';
  if (circuits.length > 1) return `${circuits.length} circuitos`;
  const [c] = circuits;
  return `${c.rounds ? `${c.rounds}×` : ''}${c.stations.length} est.`;
}

export function HistoryView({
  workouts,
  onRepeatWorkout,
  onEditWorkout,
  onDeleteWorkout,
  onOpenRun,
  embedded = false,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<WorkoutType | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const sorted = [...workouts].sort((a, b) => (b.date + b.startedAt).localeCompare(a.date + a.startedAt));
    if (filter === 'all') return sorted;
    return sorted.filter((w) => w.type === filter);
  }, [workouts, filter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {!embedded && (
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        <button
          type="button"
          className={`pill ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Todos ({workouts.length})
        </button>
        {(Object.keys(WORKOUT_META) as WorkoutType[]).map((t) => (
          <button
            key={t}
            type="button"
            className={`pill ${filter === t ? 'active' : ''}`}
            onClick={() => setFilter(t)}
          >
            {WORKOUT_META[t].shortLabel}
          </button>
        ))}
      </div>
      )}

      {filtered.length === 0 && !embedded ? (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <Calendar size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
          <p style={{ margin: 0, fontWeight: 600 }}>Todavía no hay entrenamientos</p>
          <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
            Crea tu primer entreno desde la pestaña Entrenar.
          </p>
        </div>
      ) : (
        filtered.map((w) => {
          const meta = WORKOUT_META[w.type];
          const isOpen = expandedId === w.id;
          const effort = w.run ? w.run.effort : w.exercises ? undefined : w.hyrox?.effort;
          // Las carreras antiguas guardaban el comentario dentro de run
          const comment = [w.run?.notes, w.notes].filter(Boolean).join(' · ');

          return (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : w.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: meta.bg,
                        color: meta.color,
                        textTransform: 'uppercase',
                      }}
                    >
                      {meta.shortLabel}
                    </span>
                    <span className="muted" style={{ fontSize: '0.8rem' }}>
                      {formatDateEs(w.date)}
                      {w.separateSession ? ' · doble sesión' : ''}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{w.title}</div>
                </div>

                <div className="tabular" style={{ textAlign: 'right', fontSize: '0.84rem' }}>
                  {w.type === 'run' && w.run && (
                    <>
                      <div style={{ fontWeight: 700, color: '#34d399' }}>
                        {w.run.distanceKm !== '' ? `${w.run.distanceKm} km` : '-- km'}
                      </div>
                      <div className="muted">
                        {w.run.treadmill ? 'Cinta · ' : ''}
                        {formatPace(w.run.avgPaceSecPerKm)}
                      </div>
                    </>
                  )}
                  {w.type === 'bici' && w.bike && (
                    <>
                      <div style={{ fontWeight: 700, color: '#a3e635' }}>
                        {w.bike.distanceKm !== '' ? `${w.bike.distanceKm} km` : '-- km'}
                      </div>
                      <div className="muted">{formatDuration(w.bike.durationSeconds)}</div>
                    </>
                  )}
                  {w.hyrox && (
                    <>
                      <div style={{ fontWeight: 700, color: '#f97316' }}>
                        {hyroxSummary(w.hyrox)}
                      </div>
                      <div className="muted">
                        {w.totalSeconds || w.exercises ? formatHours(workoutSeconds(w)) : formatDuration(w.hyrox.totalDurationSeconds)}
                      </div>
                    </>
                  )}
                  {w.exercises && !w.hyrox && (
                    <>
                      <div style={{ fontWeight: 700 }}>
                        {w.exercises.length} ej. · {w.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)} series
                      </div>
                      <div className="muted">{workoutSeconds(w) > 0 ? formatHours(workoutSeconds(w)) : ''}</div>
                    </>
                  )}
                  {!w.run && !w.bike && !w.hyrox && !w.exercises && workoutSeconds(w) > 0 && (
                    <div style={{ fontWeight: 700 }}>{formatHours(workoutSeconds(w))}</div>
                  )}
                </div>
              </button>

              {isOpen && (
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {w.exercises &&
                    w.exercises.map((ex, idx) => (
                      <div key={ex.id} style={{ fontSize: '0.86rem' }}>
                        <div style={{ fontWeight: 700 }}>
                          {idx + 1}. {ex.exerciseName}
                        </div>
                        {ex.wallBallsIntervals ? (
                          <div className="muted tabular" style={{ marginTop: 2 }}>
                            {ex.wallBallsIntervals.series ? `${ex.wallBallsIntervals.series} series · ` : ''}
                            {ex.wallBallsIntervals.reps !== '' ? ex.wallBallsIntervals.reps : '-'} wall balls ·{' '}
                            {ex.wallBallsIntervals.weightKg !== '' ? `${ex.wallBallsIntervals.weightKg} kg` : '- kg'}
                          </div>
                        ) : ex.emom ? (
                          <div className="muted tabular" style={{ marginTop: 2 }}>
                            EMOM {ex.emom.minutes || '-'} min · Pares: {ex.emom.evenReps || '-'}×{ex.emom.evenWeightKg || '-'}kg · Impares: {ex.emom.oddReps || '-'}×{ex.emom.oddWeightKg || '-'}kg
                          </div>
                        ) : ex.miniCircuit ? (
                          <div className="muted tabular" style={{ marginTop: 2 }}>
                            {ex.miniCircuit.rounds || '-'} {Number(ex.miniCircuit.rounds) === 1 ? 'ronda' : 'rondas'} · Row {ex.miniCircuit.rowMeters || '-'}m (RPE {ex.miniCircuit.rowRpe || '-'}) · Zancadas {ex.miniCircuit.lungesMeters || '-'}m ({ex.miniCircuit.lungesKg || '-'}kg) · WB {ex.miniCircuit.wallBallsReps || '-'}×{ex.miniCircuit.wallBallsKg || '-'}kg
                          </div>
                        ) : (
                          <div className="muted tabular" style={{ marginTop: 2 }}>
                            {ex.sets
                              .map((s) => `${s.reps !== '' ? s.reps : '-'}×${s.weight !== '' ? `${s.weight}kg` : '-'}`)
                              .join('  ·  ')}
                          </div>
                        )}
                      </div>
                    ))}

                  {w.run && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div>
                          <span className="muted">Tipo:</span> {RUN_SESSION_LABELS[w.run.sessionType]}
                          {w.run.treadmill ? ' · Cinta' : ''}
                        </div>
                        <div>
                          <span className="muted">Tiempo:</span> {formatDuration(w.run.durationSeconds)}
                        </div>
                        <div>
                          <span className="muted">Ritmo:</span> {formatPace(w.run.avgPaceSecPerKm)}
                        </div>
                        <div>
                          <span className="muted">PPM media:</span>{' '}
                          {w.run.avgHr || w.run.intervalsAvgHr ? `${w.run.avgHr || w.run.intervalsAvgHr} ppm` : '--'}
                        </div>
                        {Boolean(w.run.maxHr || w.run.intervalsMaxHr) && (
                          <div>
                            <span className="muted">PPM max:</span> {w.run.maxHr || w.run.intervalsMaxHr} ppm
                          </div>
                        )}
                      </div>

                      {(w.run.warmUpDistanceKm || w.run.warmUpSeconds || w.run.warmUpPace) && (
                        <div className="tabular">
                          <span className="muted">Warm up:</span> {warmUpText(w.run)}
                        </div>
                      )}

                      {Boolean(
                        w.run.intervalsSpec ||
                          w.run.intervalsPace ||
                          w.run.intervalsDistanceKm ||
                          w.run.intervalPaces?.some(Boolean) ||
                          w.run.intervalsRestSec
                      ) && (
                        <div className="tabular">
                          <span className="muted">{w.run.sessionType === 'tempo' ? 'Tempo:' : 'Series:'}</span>{' '}
                          {w.run.intervalsSpec ? `${w.run.intervalsSpec}` : ''}
                          {w.run.intervalsDistanceKm ? ` · ${w.run.intervalsDistanceKm} km` : ''}
                          {averagePace(w.run.intervalPaces ?? [], w.run.intervalsSpec)
                            ? ` · media ${averagePace(w.run.intervalPaces ?? [], w.run.intervalsSpec)}`
                            : w.run.intervalsPace
                              ? ` · ${w.run.intervalsPace}`
                              : ''}
                          {w.run.intervalPaces?.some(Boolean) ? ` · ritmos ${w.run.intervalPaces.map((p) => p || '-').join(' / ')}` : ''}
                          {w.run.intervalsRestSec
                            ? ` · ${w.run.sessionType === 'tempo' ? 'recup.' : 'full rest'} ${w.run.intervalsRestSec}s`
                            : ''}
                          {w.run.sessionType === 'tempo' && w.run.intervalsRestPace ? ` @ ${w.run.intervalsRestPace}` : ''}
                        </div>
                      )}

                      {(w.run.coolDownDistanceKm || w.run.coolDownSeconds || w.run.coolDownPace) && (
                        <div className="tabular">
                          <span className="muted">Cool down:</span>{' '}
                          {warmUpText({ warmUpDistanceKm: w.run.coolDownDistanceKm, warmUpSeconds: w.run.coolDownSeconds, warmUpPace: w.run.coolDownPace })}
                        </div>
                      )}

                    </div>
                  )}

                  {w.bike && (
                    <div className="tabular" style={{ fontSize: '0.86rem' }}>
                      <span className="muted">Velocidad media:</span>{' '}
                      {formatBikeSpeed(w.bike.distanceKm, w.bike.durationSeconds)}
                      {w.bike.avgHr ? (
                        <>
                          {' · '}
                          <span className="muted">PPM media:</span> {w.bike.avgHr} ppm
                        </>
                      ) : null}
                      {w.bike.maxHr ? (
                        <>
                          {' · '}
                          <span className="muted">máx:</span> {w.bike.maxHr} ppm
                        </>
                      ) : null}
                    </div>
                  )}

                  {w.hyrox && (() => {
                    const h = w.hyrox;
                    const isCircuit = h.mode === 'circuito';
                    const circuits = doneCircuits(h);
                    const multi = circuits.length > 1;
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.85rem' }}>
                        {/* Con Torso o Pierna no: el tiempo y las ppm serían los de toda la sesión */}
                        {!w.exercises && (
                          <div className="muted">
                            {`Tiempo: ${formatDuration(h.totalDurationSeconds)} · PPM: ${h.avgHr || '--'}${h.maxHr ? ` · máx ${h.maxHr}` : ''}`}
                          </div>
                        )}
                        {(h.warmUpDistanceKm || h.warmUpSeconds || h.warmUpPace) && (
                          <div className="tabular">
                            <span className="muted">Warm up:</span> {warmUpText(h)}
                          </div>
                        )}
                        {[
                          ...circuits,
                          ...(h.extras?.length
                            ? [{ id: 'extras', rounds: '' as const, stations: h.extras }]
                            : []),
                        ].map((c, cIdx) => (
                          <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: multi ? 4 : 0 }}>
                            {c.restBeforeSec && cIdx > 0 ? (
                              <div className="muted">Rest entre circuitos: {c.restBeforeSec}s</div>
                            ) : null}
                            {c.id === 'extras' && <div style={{ fontWeight: 700, color: '#f97316' }}>Finisher</div>}
                            {c.id !== 'extras' && (
                              <div style={{ fontWeight: 700, color: '#f97316' }}>
                                {isCircuit ? `Circuito Hyrox${multi ? ` ${cIdx + 1}` : ''}` : 'Simulacro Hyrox'}
                                {isCircuit && c.rounds ? ` · ${c.rounds} ${Number(c.rounds) === 1 ? 'ronda' : 'rondas'}` : ''}
                                {isCircuit && c.restBetweenRoundsSec ? ` · rest ${c.restBetweenRoundsSec} s` : ''}
                              </div>
                            )}
                            {c.stations.map((st) => (
                              <div key={st.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>
                                  {st.stationName}{st.target ? ` (${st.target})` : ''}
                                </span>
                                <span className="tabular muted">
                                  {/* Las estaciones ya no piden tiempo; los guardados antes que lo tengan lo siguen mostrando */}
                                  {[
                                    st.emom
                                      ? `${st.emom.minutes || '-'} min · Pares ${st.emom.evenReps || '-'}×${st.emom.evenWeightKg || '-'}kg · Impares ${st.emom.oddReps || '-'}×${st.emom.oddWeightKg || '-'}kg`
                                      : '',
                                    st.intervals
                                      ? `${st.intervals.series ? `${st.intervals.series} series · ` : ''}${st.intervals.reps !== '' ? st.intervals.reps : '-'} WB · ${st.intervals.weightKg !== '' ? st.intervals.weightKg : '-'}kg`
                                      : '',
                                    st.weightKg !== '' ? `${st.weightKg}kg` : '',
                                    st.pace ?? '',
                                    typeof st.durationSeconds === 'number' && st.durationSeconds > 0
                                      ? formatDuration(st.durationSeconds)
                                      : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Esfuerzo (Correr y Hyrox suelto): solo el número, encima del comentario; se cambia en Editar */}
                  {effort ? (
                    <div className="tabular" style={{ fontSize: '0.85rem' }}>
                      <span className="muted">Sensaciones / Esfuerzo:</span> <strong>{effort}/10</strong>
                    </div>
                  ) : null}

                  {comment && (
                    <div className="muted" style={{ fontSize: '0.82rem', fontStyle: 'italic' }}>
                      "{comment}"
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ flex: 1, minHeight: 38, fontSize: '0.85rem' }}
                      onClick={() => onEditWorkout(w)}
                    >
                      <Pencil size={15} />
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ flex: 1, minHeight: 38, fontSize: '0.85rem' }}
                      onClick={() => { onRepeatWorkout(w); if (w.type === 'run' && w.run) { onOpenRun?.(w); } }}
                    >
                      <Copy size={15} />
                      Repetir
                    </button>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      onClick={() => {
                        if (window.confirm('¿Eliminar este entrenamiento?')) {
                          onDeleteWorkout(w.id);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
