import { useMemo, useState } from 'react';
import { Award, Activity, CalendarDays, Clock, TrendingUp } from 'lucide-react';
import { WorkoutSession } from '../types';
import { formatDateEs, formatPace, getTodayIso } from '../utils/format';
import { countSessions, formatHours, isValidDate, runningKm, weekStartIso, weeklyRunningKm, workoutSeconds } from '../utils/running';
import { isoWeek } from '../utils/weeks';

const RECENT_WEEKS = 8;

/** «S51» (y el año si no es el actual) */
function weekName(start: string, currentYear: number): string {
  const { week, year } = isoWeek(start);
  return year === currentYear ? `S${week}` : `S${week} · ${year}`;
}

interface StatsViewProps {
  workouts: WorkoutSession[];
}

export function StatsView({ workouts }: StatsViewProps) {
  const [showAllHours, setShowAllHours] = useState(false);
  const [showAllKm, setShowAllKm] = useState(false);
  const stats = useMemo(() => {
    // Semana = de lunes a domingo; km = todo lo corrido (carrera, cinta y lo de correr dentro de Hyrox)
    // Todas las semanas desde el primer entreno hasta la actual
    const firstDate = workouts.reduce((a, w) => (isValidDate(w.date) && w.date < a ? w.date : a), weekStartIso(getTodayIso()));
    const thisMonday = weekStartIso(getTodayIso());
    const [y1, m1, d1] = weekStartIso(firstDate).split('-').map(Number);
    const [y2, m2, d2] = thisMonday.split('-').map(Number);
    const span = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (7 * 86400000)) + 1;
    const weeks = weeklyRunningKm(workouts, Math.min(Math.max(RECENT_WEEKS, span || 0), 520));
    const thisWeek = weeks[0];
    const weekWorkouts = workouts.filter((w) => isValidDate(w.date) && weekStartIso(w.date) === thisWeek.start);
    const weekKm = thisWeek.km;

    // Totales por año, contando semanas enteras (la S1 de 2026 empieza el lunes 29/12/2025)
    const byYear = new Map<number, WorkoutSession[]>([[isoWeek(thisWeek.start).year, []]]);
    for (const w of workouts) {
      if (!isValidDate(w.date)) continue;
      const { year } = isoWeek(w.date);
      byYear.set(year, [...(byYear.get(year) ?? []), w]);
    }
    const years = Array.from(byYear, ([year, list]) => ({
      year,
      count: countSessions(list),
      seconds: list.reduce((a, w) => a + workoutSeconds(w), 0),
      km: list.reduce((a, w) => a + runningKm(w), 0),
    })).sort((a, b) => b.year - a.year);

    const exercisePRs = new Map<
      string,
      { name: string; maxWeight: number; repsAtMax: number | ''; date: string }
    >();

    for (const w of workouts) {
      if (!w.exercises) continue;
      for (const ex of w.exercises) {
        for (const s of ex.sets) {
          if (typeof s.weight !== 'number' || s.weight <= 0) continue;
          const prev = exercisePRs.get(ex.exerciseId);
          if (!prev || s.weight > prev.maxWeight) {
            exercisePRs.set(ex.exerciseId, {
              name: ex.exerciseName,
              maxWeight: s.weight,
              repsAtMax: s.reps,
              date: w.date,
            });
          }
        }
      }
    }

    // Las marcas de carrera, solo en exterior: en cinta el ritmo no es comparable (sus km sí cuentan arriba)
    const runs = workouts.filter((w) => w.type === 'run' && w.run && !w.run.treadmill);
    let bestPace: { pace: number; dist: number | ''; date: string } | null = null;
    let longestRun: { dist: number; pace: number | null; date: string } | null = null;

    for (const r of runs) {
      if (!r.run) continue;
      if (r.run.avgPaceSecPerKm && (!bestPace || r.run.avgPaceSecPerKm < bestPace.pace)) {
        bestPace = { pace: r.run.avgPaceSecPerKm, dist: r.run.distanceKm, date: r.date };
      }
      if (typeof r.run.distanceKm === 'number' && (!longestRun || r.run.distanceKm > longestRun.dist)) {
        longestRun = { dist: r.run.distanceKm, pace: r.run.avgPaceSecPerKm, date: r.date };
      }
    }

    return {
      totalWorkouts: countSessions(workouts),
      weekCount: countSessions(weekWorkouts),
      weekKm,
      years,
      weeks,
      currentYear: isoWeek(thisWeek.start).year,
      maxWeekKm: Math.max(...weeks.map((wk) => wk.km), 0),
      weekSeconds: thisWeek.seconds,
      maxWeekSeconds: Math.max(...weeks.map((wk) => wk.seconds), 0),
      prs: Array.from(exercisePRs.values()).sort((a, b) => b.maxWeight - a.maxWeight),
      bestPace,
      longestRun,
    };
  }, [workouts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} className="muted">
            <Activity size={15} color="#38bdf8" />
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Esta semana</span>
          </div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>
            {stats.weekCount}{' '}
            <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{stats.weekCount === 1 ? 'entreno' : 'entrenos'}</span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} className="muted">
            <TrendingUp size={15} color="#34d399" />
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Km corriendo (semana)</span>
          </div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>
            {stats.weekKm.toFixed(1)} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>km</span>
          </div>
        </div>

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} className="muted">
            <Clock size={15} color="#a78bfa" />
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Horas entrenando (semana)</span>
          </div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>
            {formatHours(stats.weekSeconds)}
          </div>
        </div>
      </div>

      {stats.years.map((y) => (
        <div key={y.year} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarDays size={18} color="#facc15" />
            <h3 className="card-title">Total {y.year}</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', justifyContent: 'space-between', gap: 8 }}>
            {[
              { label: 'Entrenos', value: String(y.count) },
              { label: 'Horas', value: formatHours(y.seconds) },
              { label: 'Km corriendo', value: y.km.toFixed(1) },
            ].map((x) => (
              <div key={x.label}>
                <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  {x.label}
                </div>
                <div className="tabular" style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2, whiteSpace: 'nowrap' }}>
                  {x.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={18} color="#a78bfa" />
          <h3 className="card-title">Horas por semana</h3>
        </div>
        <div className="muted" style={{ fontSize: '0.74rem' }}>
          De lunes a domingo. Suma el tiempo total de todos los entrenos.
        </div>
        {(showAllHours ? stats.weeks : stats.weeks.slice(0, RECENT_WEEKS)).map((wk, i) => (
          <div key={wk.start} style={{ display: 'grid', gridTemplateColumns: '108px 1fr 70px', gap: 8, alignItems: 'center' }}>
            <span className="muted tabular" style={{ fontSize: '0.74rem', fontWeight: i === 0 ? 700 : 500 }}>
              {i === 0 ? (
                'Esta semana'
              ) : (
                <>
                  <span style={{ fontWeight: 700 }}>{weekName(wk.start, stats.currentYear)}</span> {wk.label.split(' – ')[0]}
                </>
              )}
            </span>
            <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
              <div
                style={{
                  width: stats.maxWeekSeconds > 0 ? `${(wk.seconds / stats.maxWeekSeconds) * 100}%` : 0,
                  height: '100%',
                  borderRadius: 999,
                  background: '#a78bfa',
                  opacity: i === 0 ? 1 : 0.55,
                }}
              />
            </div>
            <span className="tabular" style={{ fontSize: '0.8rem', fontWeight: 700, textAlign: 'right' }}>
              {formatHours(wk.seconds)}
            </span>
          </div>
        ))}
        {stats.weeks.length > RECENT_WEEKS && (
          <button type="button" className="pill" style={{ alignSelf: 'center' }} onClick={() => setShowAllHours((v) => !v)}>
            {showAllHours ? 'Ver solo las últimas 8' : `Ver todas las semanas (${stats.weeks.length})`}
          </button>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={18} color="#34d399" />
          <h3 className="card-title">Km corriendo por semana</h3>
        </div>
        <div className="muted" style={{ fontSize: '0.74rem' }}>
          De lunes a domingo. Suma carreras, cinta, warm up y tramos de correr de Hyrox; la bici no cuenta.
        </div>
        {(showAllKm ? stats.weeks : stats.weeks.slice(0, RECENT_WEEKS)).map((wk, i) => (
          <div key={wk.start} style={{ display: 'grid', gridTemplateColumns: '108px 1fr 58px', gap: 8, alignItems: 'center' }}>
            <span className="muted tabular" style={{ fontSize: '0.74rem', fontWeight: i === 0 ? 700 : 500 }}>
              {i === 0 ? (
                'Esta semana'
              ) : (
                <>
                  <span style={{ fontWeight: 700 }}>{weekName(wk.start, stats.currentYear)}</span> {wk.label.split(' – ')[0]}
                </>
              )}
            </span>
            <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
              <div
                style={{
                  width: stats.maxWeekKm > 0 ? `${(wk.km / stats.maxWeekKm) * 100}%` : 0,
                  height: '100%',
                  borderRadius: 999,
                  background: '#34d399',
                  opacity: i === 0 ? 1 : 0.55,
                }}
              />
            </div>
            <span className="tabular" style={{ fontSize: '0.82rem', fontWeight: 700, textAlign: 'right' }}>
              {wk.km.toFixed(1)} km
            </span>
          </div>
        ))}
        {stats.weeks.length > RECENT_WEEKS && (
          <button type="button" className="pill" style={{ alignSelf: 'center' }} onClick={() => setShowAllKm((v) => !v)}>
            {showAllKm ? 'Ver solo las últimas 8' : `Ver todas las semanas (${stats.weeks.length})`}
          </button>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={18} color="#34d399" />
          <h3 className="card-title">Marcas de Carrera</h3>
        </div>
        {!stats.bestPace && !stats.longestRun ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
            Registra una carrera para ver tu mejor ritmo y distancia.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {stats.bestPace && (
              <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                <div className="muted" style={{ fontSize: '0.72rem' }}>MEJOR RITMO MEDIO</div>
                <div className="tabular" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#34d399' }}>
                  {formatPace(stats.bestPace.pace)}
                </div>
                <div className="muted" style={{ fontSize: '0.72rem' }}>{formatDateEs(stats.bestPace.date)}</div>
              </div>
            )}
            {stats.longestRun && (
              <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
                <div className="muted" style={{ fontSize: '0.72rem' }}>TIRADA MÁS LARGA</div>
                <div className="tabular" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                  {stats.longestRun.dist} km
                </div>
                <div className="muted" style={{ fontSize: '0.72rem' }}>{formatDateEs(stats.longestRun.date)}</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={18} color="#38bdf8" />
          <h3 className="card-title">Récords en Fuerza (kg máx.)</h3>
        </div>

        {stats.prs.length === 0 ? (
          <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
            Completa series con peso para ver tus marcas personales por ejercicio.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {stats.prs.map((pr) => (
              <div
                key={pr.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  background: 'var(--surface-2)',
                  borderRadius: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{pr.name}</div>
                  <div className="muted" style={{ fontSize: '0.74rem' }}>{formatDateEs(pr.date)}</div>
                </div>
                <div className="tabular" style={{ textAlign: 'right', fontWeight: 800, color: '#38bdf8' }}>
                  {pr.maxWeight} kg
                  {pr.repsAtMax !== '' && (
                    <span className="muted" style={{ fontWeight: 500, fontSize: '0.78rem' }}>
                      {' '}× {pr.repsAtMax}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
