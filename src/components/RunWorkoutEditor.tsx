import { Minus, Plus } from 'lucide-react';
import { RUN_SESSION_LABELS } from '../data/presets';
import { RunData, RunSessionType } from '../types';
import { calculatePaceSecPerKm, formatPace, formatPaceInput } from '../utils/format';

interface RunWorkoutEditorProps {
  run: RunData;
  onChange: (next: RunData) => void;
}

export function RunWorkoutEditor({ run, onChange }: RunWorkoutEditorProps) {
  const totalSec = typeof run.durationSeconds === 'number' ? run.durationSeconds : 0;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const updateTimePart = (h: number, m: number, s: number) => {
    const nextSec = Math.max(0, h) * 3600 + Math.max(0, m) * 60 + Math.max(0, s);
    const nextDuration = nextSec > 0 ? nextSec : '';
    const pace = calculatePaceSecPerKm(run.distanceKm, nextDuration);
    onChange({
      ...run,
      durationSeconds: nextDuration,
      avgPaceSecPerKm: pace,
    });
  };

  const updateDistance = (raw: string) => {
    const dist = raw === '' ? '' : Number(raw);
    const pace = calculatePaceSecPerKm(dist, run.durationSeconds);
    onChange({
      ...run,
      distanceKm: dist,
      avgPaceSecPerKm: pace,
    });
  };

  const isContinuous =
    run.sessionType === 'rodaje' || run.sessionType === 'larga' || run.sessionType === 'recuperacion';

  // PPM del entreno completo; en series/tempo, si no se rellena, la tarjeta enseña la del bloque (intervalsAvgHr)
  const shownHr = isContinuous ? run.avgHr : run.avgHr || run.intervalsAvgHr || '';

  // Ritmo de cada serie: al empezar, tantas casillas como diga "6x1000"
  const paces = run.intervalPaces ?? [];
  const addPace = () => {
    if (paces.length === 0) {
      const n = Number(/^\s*(\d+)\s*[x×]/i.exec(run.intervalsSpec ?? '')?.[1] ?? 0);
      if (n > 0 && n <= 30) {
        onChange({ ...run, intervalPaces: Array.from({ length: n }, () => '') });
        return;
      }
    }
    onChange({ ...run, intervalPaces: [...paces, ''] });
  };
  const removePace = () => onChange({ ...run, intervalPaces: paces.slice(0, -1) });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            type="button"
            className={`pill ${run.treadmill ? '' : 'active'}`}
            style={{ justifyContent: 'center' }}
            onClick={() => onChange({ ...run, treadmill: false })}
          >
            Exterior
          </button>
          <button
            type="button"
            className={`pill ${run.treadmill ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => onChange({ ...run, treadmill: true })}
          >
            Cinta
          </button>
        </div>
        <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase' }}>
          Tipo de sesión
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(Object.keys(RUN_SESSION_LABELS) as RunSessionType[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`pill ${run.sessionType === key ? 'active' : ''}`}
              onClick={() => onChange({ ...run, sessionType: key })}
            >
              {RUN_SESSION_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          background: 'linear-gradient(135deg, rgba(52, 211, 153, 0.12), rgba(19, 26, 38, 1))',
        }}
      >
        <div>
          <span className="muted" style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>
            Ritmo medio
          </span>
          <div className="tabular" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#34d399', marginTop: 2 }}>
            {formatPace(run.avgPaceSecPerKm)}
          </div>
        </div>
        <div>
          <span className="muted" style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>
            PPM media
          </span>
          <div className="tabular" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f87171', marginTop: 2 }}>
            {shownHr !== '' ? `${shownHr} ppm` : '-- ppm'}
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {(run.sessionType === 'series' || run.sessionType === 'tempo') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
              <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                WARM UP
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                    Distancia (km)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder="2.5"
                    className="input input-compact"
                    value={run.warmUpDistanceKm ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...run,
                        warmUpDistanceKm: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                    Ritmo
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="5:15"
                    className="input input-compact"
                    value={run.warmUpPace ?? ''}
                    onChange={(e) => onChange({ ...run, warmUpPace: formatPaceInput(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            {run.sessionType === 'series' && (
              <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                  SERIES
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Ej: 6x1000, 10x400..."
                    className="input"
                    value={run.intervalsSpec ?? ''}
                    onChange={(e) => onChange({ ...run, intervalsSpec: e.target.value })}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                        Ritmo
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="4:05"
                        className="input input-compact"
                        value={run.intervalsPace ?? ''}
                        onChange={(e) => onChange({ ...run, intervalsPace: formatPaceInput(e.target.value) })}
                      />
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                        Rest (seg)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        placeholder="90"
                        className="input input-compact"
                        value={run.intervalsRestSec ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...run,
                            intervalsRestSec: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                        PPM media
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        placeholder="172"
                        className="input input-compact"
                        value={run.intervalsAvgHr ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...run,
                            intervalsAvgHr: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div>
                      <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                        PPM max
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        placeholder="185"
                        className="input input-compact"
                        value={run.intervalsMaxHr ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...run,
                            intervalsMaxHr: e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      Ritmo de cada serie (opcional)
                    </span>
                    {paces.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 6 }}>
                        {paces.map((p, i) => (
                          <div key={i}>
                            <span className="muted tabular" style={{ fontSize: '0.62rem', display: 'block', marginBottom: 2 }}>
                              Serie {i + 1}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              placeholder={run.intervalsPace || '4:05'}
                              className="input input-compact tabular"
                              value={p}
                              onChange={(e) =>
                                onChange({
                                  ...run,
                                  intervalPaces: paces.map((x, j) => (j === i ? formatPaceInput(e.target.value) : x)),
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="pill"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={addPace}
                      >
                        <Plus size={13} />
                        {paces.length === 0 ? 'Poner ritmo por serie' : 'Serie'}
                      </button>
                      {paces.length > 0 && (
                        <button type="button" className="pill" onClick={removePace} aria-label="Quitar la última serie">
                          <Minus size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {run.sessionType === 'tempo' && (
              <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                  TEMPO / UMBRAL
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      Bloques
                    </span>
                    <input
                      type="text"
                      placeholder="3x10 min"
                      className="input input-compact"
                      value={run.intervalsSpec ?? ''}
                      onChange={(e) => onChange({ ...run, intervalsSpec: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      Recuperación (seg)
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="120"
                      className="input input-compact"
                      value={run.intervalsRestSec ?? ''}
                      onChange={(e) =>
                        onChange({ ...run, intervalsRestSec: e.target.value === '' ? '' : Number(e.target.value) })
                      }
                    />
                  </div>
                </div>                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      Distancia (km)
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      placeholder="6.0"
                      className="input input-compact"
                      value={run.intervalsDistanceKm ?? ''}
                      onChange={(e) =>
                        onChange({
                          ...run,
                          intervalsDistanceKm: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      Ritmo
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="4:15"
                      className="input input-compact"
                      value={run.intervalsPace ?? ''}
                      onChange={(e) => onChange({ ...run, intervalsPace: formatPaceInput(e.target.value) })}
                    />
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      PPM media
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="170"
                      className="input input-compact"
                      value={run.intervalsAvgHr ?? ''}
                      onChange={(e) =>
                        onChange({
                          ...run,
                          intervalsAvgHr: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                      PPM max
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="182"
                      className="input input-compact"
                      value={run.intervalsMaxHr ?? ''}
                      onChange={(e) =>
                        onChange({
                          ...run,
                          intervalsMaxHr: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
              <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
                COOL DOWN
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                    Distancia (km)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder="2.0"
                    className="input input-compact"
                    value={run.coolDownDistanceKm ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...run,
                        coolDownDistanceKm: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                    Ritmo
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="5:30"
                    className="input input-compact"
                    value={run.coolDownPace ?? ''}
                    onChange={(e) => onChange({ ...run, coolDownPace: formatPaceInput(e.target.value) })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Distancia total (km)
          </label>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder="10.0"
            className="input tabular"
            value={run.distanceKm}
            onChange={(e) => updateDistance(e.target.value)}
          />
        </div>

        {/* PPM del entreno completo: en todos los tipos (en series/tempo es la del total, no la del bloque) */}
        {(
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                {isContinuous ? 'PPM media' : 'PPM media (total)'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="152"
                className="input tabular"
                value={run.avgHr}
                onChange={(e) =>
                  onChange({ ...run, avgHr: e.target.value === '' ? '' : Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                {isContinuous ? 'PPM max' : 'PPM max (total)'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                placeholder="178"
                className="input tabular"
                value={run.maxHr ?? ''}
                onChange={(e) =>
                  onChange({ ...run, maxHr: e.target.value === '' ? '' : Number(e.target.value) })
                }
              />
            </div>
          </div>
        )}

        <div>
          <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Tiempo total (horas : min : seg)
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <input
              type="number"
              inputMode="numeric"
              placeholder="0 h"
              className="input input-compact"
              value={hours || ''}
              onChange={(e) => updateTimePart(Number(e.target.value || 0), mins, secs)}
            />
            <input
              type="number"
              inputMode="numeric"
              placeholder="45 m"
              className="input input-compact"
              value={mins || ''}
              onChange={(e) => updateTimePart(hours, Number(e.target.value || 0), secs)}
            />
            <input
              type="number"
              inputMode="numeric"
              placeholder="00 s"
              className="input input-compact"
              value={secs || ''}
              onChange={(e) => updateTimePart(hours, mins, Number(e.target.value || 0))}
            />
          </div>
        </div>

        <div>
          <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Sensaciones / Esfuerzo (1–10)
          </label>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
              <button
                key={val}
                type="button"
                className={`pill tabular ${run.effort === val ? 'active' : ''}`}
                style={{ minWidth: 36, justifyContent: 'center', padding: '6px 8px' }}
                onClick={() => onChange({ ...run, effort: val })}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
