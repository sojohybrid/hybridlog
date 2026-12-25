import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Combine, Plane, Plus, StickyNote, X } from 'lucide-react';
import { WORKOUT_META } from '../data/presets';
import { DayNote, Trip, WorkoutSession, WorkoutType } from '../types';
import { getTodayIso } from '../utils/format';
import { countSessions, formatHours, isValidDate, runningKm, weekStartIso, workoutSeconds } from '../utils/running';
import { addDaysIso, dayLabel, isoWeek, tripsBetween, weekDays, weekRangeLabel } from '../utils/weeks';
import { HistoryView } from './HistoryView';
import { findStrengthHyroxPair, mergeStrengthHyrox } from '../utils/merge';

interface WeeksViewProps {
  workouts: WorkoutSession[];
  dayNotes: DayNote[];
  trips: Trip[];
  /** Lunes de las semanas de descarga */
  deloadWeeks: string[];
  onToggleDeload: (monday: string) => void;
  onAddNote: (date: string, text: string, scope?: 'week') => void;
  onDeleteNote: (id: string) => void;
  onRepeatWorkout: (workout: WorkoutSession) => void;
  onEditWorkout: (workout: WorkoutSession) => void;
  onSetEffort: (id: string, effort: number | undefined) => void;
  onDeleteWorkout: (id: string) => void;
  onOpenRun?: (workout: WorkoutSession) => void;
  /** Guarda `merged` (mismo id que el de fuerza) y borra `removeId` */
  onMergeWorkouts: (merged: WorkoutSession, removeId: string) => void;
}

/** Orden de las etiquetas de cada semana: fuerza, Hyrox, cardio y otro */
const TYPE_ORDER: WorkoutType[] = ['torso', 'pierna', 'piernahyrox', 'hyrox', 'run', 'bici', 'otro'];

const kmLabel = (km: number) => `${km.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`;

function NoteRow({ note, onDelete }: { note: DayNote; onDelete: (id: string) => void }) {
  return (
    <div
      className="card"
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', fontSize: '0.86rem' }}
    >
      <StickyNote size={15} color="#facc15" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{note.text}</span>
      <button
        type="button"
        className="btn-danger-ghost"
        onClick={() => window.confirm(`¿Borrar la nota «${note.text}»?`) && onDelete(note.id)}
        aria-label="Borrar nota"
      >
        <X size={15} />
      </button>
    </div>
  );
}

function DeloadBadge() {
  return (
    <span
      style={{
        fontSize: '0.68rem',
        fontWeight: 800,
        padding: '2px 8px',
        borderRadius: 999,
        background: 'rgba(250, 204, 21, 0.16)',
        color: '#facc15',
        textTransform: 'uppercase',
      }}
    >
      Descarga
    </span>
  );
}

function TripBadge({ name }: { name: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: '0.72rem',
        fontWeight: 700,
        padding: '3px 8px',
        borderRadius: 999,
        background: 'rgba(167, 139, 250, 0.16)',
        color: '#a78bfa',
      }}
    >
      <Plane size={12} />
      {name}
    </span>
  );
}

/** Semanas de lunes a domingo (S1, S2… como Garmin); al tocar una, sus 7 días con entrenos, notas y viajes */
export function WeeksView({
  workouts,
  dayNotes,
  trips,
  deloadWeeks,
  onToggleDeload,
  onAddNote,
  onDeleteNote,
  onRepeatWorkout,
  onEditWorkout,
  onSetEffort,
  onDeleteWorkout,
  onOpenRun,
  onMergeWorkouts,
}: WeeksViewProps) {
  const [openWeek, setOpenWeek] = useState<string | null>(null);
  const today = getTodayIso();
  const currentYear = isoWeek(today).year;

  // De la semana actual hacia atrás hasta la primera con algo (también las vacías, p. ej. un viaje)
  const weeks = useMemo(() => {
    const dates = [...workouts.map((w) => w.date), ...dayNotes.map((n) => n.date), ...trips.map((t) => t.startDate)].filter(isValidDate);
    const first = dates.length ? weekStartIso(dates.reduce((a, b) => (a < b ? a : b))) : weekStartIso(today);
    const list: string[] = [];
    for (let m = weekStartIso(today); m >= first; m = addDaysIso(m, -7)) list.push(m);
    return list;
  }, [workouts, dayNotes, trips, today]);

  const inWeek = (monday: string) => {
    const sunday = addDaysIso(monday, 6);
    return {
      workouts: workouts.filter((w) => w.date >= monday && w.date <= sunday),
      notes: dayNotes.filter((n) => n.date >= monday && n.date <= sunday),
      trips: tripsBetween(trips, monday, sunday),
    };
  };

  const weekTitle = (monday: string) => {
    const { week, year } = isoWeek(monday);
    return year === currentYear ? `S${week}` : `S${week} · ${year}`;
  };

  if (openWeek) {
    const { workouts: wk, trips: wkTrips } = inWeek(openWeek);
    const km = wk.reduce((sum, w) => sum + runningKm(w), 0);
    const secs = wk.reduce((sum, w) => sum + workoutSeconds(w), 0);
    const idx = weeks.indexOf(openWeek);
    const newer = idx > 0 ? weeks[idx - 1] : null;
    const older = idx >= 0 && idx < weeks.length - 1 ? weeks[idx + 1] : null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button type="button" className="pill" onClick={() => setOpenWeek(null)} style={{ display: 'inline-flex', gap: 4 }}>
            <ChevronLeft size={14} />
            Semanas
          </button>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="pill"
              disabled={!older}
              onClick={() => older && setOpenWeek(older)}
              aria-label="Semana anterior"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className="pill"
              disabled={!newer}
              onClick={() => newer && setOpenWeek(newer)}
              aria-label="Semana siguiente"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: '1.3rem', color: '#f97316' }}>{weekTitle(openWeek)}</span>
            <span className="muted">{weekRangeLabel(openWeek)}</span>
            {deloadWeeks.includes(openWeek) && <DeloadBadge />}
            <button
              type="button"
              className="pill"
              style={{ marginLeft: 'auto', fontSize: '0.72rem', padding: '3px 8px' }}
              onClick={() => onToggleDeload(openWeek)}
            >
              {deloadWeeks.includes(openWeek) ? 'Quitar descarga' : 'Marcar descarga'}
            </button>
          </div>
          <div className="muted tabular" style={{ fontSize: '0.86rem' }}>
            {countSessions(wk)} {countSessions(wk) === 1 ? 'entreno' : 'entrenos'} · {formatHours(secs)} · {kmLabel(km)} corriendo
          </div>
          {wkTrips.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {wkTrips.map((t) => (
                <TripBadge key={t.id} name={t.name} />
              ))}
            </div>
          )}
          <button
            type="button"
            className="pill"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 3, alignSelf: 'flex-start', fontSize: '0.76rem', padding: '4px 10px' }}
            onClick={() => {
              const text = window.prompt(`Nota de la semana ${weekTitle(openWeek)}`, '')?.trim();
              if (text) onAddNote(openWeek, text, 'week');
            }}
          >
            <Plus size={12} />
            Nota de la semana
          </button>
        </div>

        {dayNotes
          .filter((n) => n.scope === 'week' && n.date === openWeek)
          .map((n) => (
            <NoteRow key={n.id} note={n} onDelete={onDeleteNote} />
          ))}

        {weekDays(openWeek).map((day) => {
          const dayWorkouts = wk.filter((w) => w.date === day);
          const notes = dayNotes.filter((n) => n.date === day && n.scope !== 'week');
          const dayTrips = tripsBetween(trips, day, day);
          const empty = dayWorkouts.length === 0 && notes.length === 0 && dayTrips.length === 0;
          return (
            <div key={day} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: day === today ? '#f97316' : undefined }}>
                  {dayLabel(day)}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {dayTrips.map((t) => (
                    <TripBadge key={t.id} name={t.name} />
                  ))}
                  <button
                    type="button"
                    className="pill"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.72rem', padding: '3px 8px' }}
                    onClick={() => {
                      const text = window.prompt(`Nota para el ${dayLabel(day).toLowerCase()}`, '')?.trim();
                      if (text) onAddNote(day, text);
                    }}
                  >
                    <Plus size={12} />
                    Nota
                  </button>
                </div>
              </div>

              {notes.map((n) => (
                <NoteRow key={n.id} note={n} onDelete={onDeleteNote} />
              ))}

              {(() => {
                const pair = findStrengthHyroxPair(dayWorkouts);
                if (!pair) return null;
                const [strength, hyrox] = pair;
                const label = strength.type === 'pierna' ? 'Pierna + Hyrox' : `${strength.title} + Hyrox`;
                return (
                  <button
                    type="button"
                    className="pill"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', color: '#f97316' }}
                    onClick={() => {
                      if (window.confirm(`¿Juntar «${strength.title}» y «${hyrox.title}» en un solo entreno «${label}»?`)) {
                        onMergeWorkouts(mergeStrengthHyrox(strength, hyrox), hyrox.id);
                      }
                    }}
                  >
                    <Combine size={14} />
                    Juntar en un entreno ({label})
                  </button>
                );
              })()}

              {dayWorkouts.length > 0 && (
                <HistoryView
                  embedded
                  workouts={dayWorkouts}
                  onRepeatWorkout={onRepeatWorkout}
                  onEditWorkout={onEditWorkout}
                  onSetEffort={onSetEffort}
                  onDeleteWorkout={onDeleteWorkout}
                  onOpenRun={onOpenRun}
                />
              )}

              {empty && (
                <div className="muted" style={{ fontSize: '0.8rem', paddingLeft: 2 }}>
                  Descanso
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {weeks.map((monday) => {
        const { workouts: wk, notes: allNotes, trips: wkTrips } = inWeek(monday);
        const notes = allNotes.filter((n) => n.scope !== 'week');
        const weekNotes = allNotes.filter((n) => n.scope === 'week');
        const km = wk.reduce((sum, w) => sum + runningKm(w), 0);
        const secs = wk.reduce((sum, w) => sum + workoutSeconds(w), 0);
        const counts = new Map<WorkoutType, number>();
        for (const w of wk) counts.set(w.type, (counts.get(w.type) ?? 0) + 1);
        return (
          <button
            key={monday}
            type="button"
            className="card"
            onClick={() => setOpenWeek(monday)}
            style={{ display: 'flex', flexDirection: 'column', gap: 6, textAlign: 'left', width: '100%' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f97316' }}>{weekTitle(monday)}</span>
                <span className="muted" style={{ fontSize: '0.84rem' }}>
                  {weekRangeLabel(monday)}
                </span>
                {deloadWeeks.includes(monday) && <DeloadBadge />}
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: '0.82rem' }}>
                <span style={{ fontWeight: 700 }}>{countSessions(wk)}</span> <span className="muted">entr.</span>
                {secs > 0 && <span style={{ fontWeight: 700, color: '#a78bfa' }}> · {formatHours(secs)}</span>}
                {km > 0 && <span style={{ fontWeight: 700, color: '#34d399' }}> · {kmLabel(km)}</span>}
              </div>
            </div>
            {(counts.size > 0 || notes.length > 0) && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {[...counts.entries()]
                  .sort(([a], [b]) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b))
                  .map(([type, n]) => (
                  <span
                    key={type}
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: WORKOUT_META[type].bg,
                      color: WORKOUT_META[type].color,
                      textTransform: 'uppercase',
                    }}
                  >
                    {WORKOUT_META[type].shortLabel}
                    {n > 1 ? ` ×${n}` : ''}
                  </span>
                ))}
                {notes.length > 0 && (
                  <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.72rem' }}>
                    <StickyNote size={12} color="#facc15" />
                    {notes.length}
                  </span>
                )}
              </div>
            )}
            {/* Los viajes, en su propia fila debajo de los tipos de entreno */}
            {wkTrips.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {wkTrips.map((t) => (
                  <TripBadge key={t.id} name={t.name} />
                ))}
              </div>
            )}
            {/* Las notas de la semana se leen sin abrirla; de las de día solo sale cuántas hay */}
            {weekNotes.map((n) => (
              <div key={n.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: '0.8rem' }}>
                <StickyNote size={13} color="#facc15" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{n.text}</span>
              </div>
            ))}
          </button>
        );
      })}
    </div>
  );
}
