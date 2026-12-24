import { useMemo } from 'react';
import { Award, Activity, Clock, TrendingUp } from 'lucide-react';
import { WorkoutSession } from '../types';
import { formatDateEs, formatPace } from '../utils/format';
import { formatHours, weekStartIso, weeklyRunningKm } from '../utils/running';

interface StatsViewProps {
  workouts: WorkoutSession[];
}

export function StatsView({ workouts }: StatsViewProps) {
  const stats = useMemo(() => {
    // Semana = de lunes a domingo; km = todo lo corrido (carrera, cinta y lo de correr dentro de Hyrox)
    const weeks = weeklyRunningKm(workouts, 8);
    const thisWeek = weeks[0];
    const weekWorkouts = workouts.filter((w) => weekStartIso(w.date) === thisWeek.start);
    const weekKm = thisWeek.km;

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
      totalWorkouts: workouts.length,
      weekCount: weekWorkouts.length,
      weekKm,
      weeks,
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
            {stats.weekCount} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>entrenos</span>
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

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={18} color="#a78bfa" />
          <h3 className="card-title">Horas por semana</h3>
        </div>
        <div className="muted" style={{ fontSize: '0.74rem' }}>
          De lunes a domingo. Suma el tiempo total de todos los entrenos.
        </div>
        {stats.weeks.map((wk, i) => (
          <div key={wk.start} style={{ display: 'grid', gridTemplateColumns: '92px 1fr 70px', gap: 8, alignItems: 'center' }}>
            <span className="muted tabular" style={{ fontSize: '0.74rem', fontWeight: i === 0 ? 700 : 500 }}>
              {i === 0 ? 'Esta semana' : wk.label}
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
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={18} color="#34d399" />
          <h3 className="card-title">Km corriendo por semana</h3>
        </div>
        <div className="muted" style={{ fontSize: '0.74rem' }}>
          De lunes a domingo. Suma carreras, cinta, warm up y tramos de correr de Hyrox; la bici no cuenta.
        </div>
        {stats.weeks.map((wk, i) => (
          <div key={wk.start} style={{ display: 'grid', gridTemplateColumns: '92px 1fr 58px', gap: 8, alignItems: 'center' }}>
            <span className="muted tabular" style={{ fontSize: '0.74rem', fontWeight: i === 0 ? 700 : 500 }}>
              {i === 0 ? 'Esta semana' : wk.label}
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
