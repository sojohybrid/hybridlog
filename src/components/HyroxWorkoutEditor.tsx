import { Flame, Plus, Save, Trash2 } from 'lucide-react';
import { HYROX_EXTRA_NAMES, HYROX_STATION_FIELDS, HYROX_STATION_TEMPLATES, HyroxStationFieldConfig } from '../data/presets';
import { HyroxCircuit, HyroxData, HyroxMode, HyroxStationEntry, SavedHyroxCircuit } from '../types';
import { createId, formatPaceInput } from '../utils/format';
import { EmomFields } from './EmomFields';

interface HyroxWorkoutEditorProps {
  hyrox: HyroxData;
  onChange: (next: HyroxData) => void;
  savedCircuits?: SavedHyroxCircuit[];
  onSaveCircuit?: (circuit: SavedHyroxCircuit) => void;
  onDeleteCircuit?: (id: string) => void;
}

const DEFAULT_STATION_FIELDS: HyroxStationFieldConfig = {
  targetLabel: 'Distancia/Reps',
  targetPlaceholder: '1000 m',
  showPace: true,
  paceLabel: 'Ritmo',
  pacePlaceholder: '4:15',
  showKg: true,
};

const OFFICIAL_STATIONS = [
  'SkiErg',
  'Sled Push',
  'Sled Pull',
  'Burpee Broad Jumps',
  'RowErg',
  'Farmers Carry',
  'Sandbag Lunges',
  'Wall Balls',
];

const labelStyle = { fontSize: '0.72rem', fontWeight: 600, display: 'block', marginBottom: 4 } as const;

/** Se guarda con unidad ("1000 m", "100 reps"), pero en el campo solo se ve y se escribe el número */
const stripUnit = (target: string) => target.replace(/^(.*[\d.,])\s*(km|m|reps?)$/i, '$1');

const withUnit = (raw: string, unit: string) => {
  const digits = raw.replace(unit === 'km' ? /[^\d.,]/g : /\D/g, '');
  return digits ? `${digits} ${unit}` : '';
};

/** Estaciones de circuito (sin los bloques que van aparte) */
const CIRCUIT_TEMPLATES = HYROX_STATION_TEMPLATES.filter((t) => !HYROX_EXTRA_NAMES.includes(t.stationName));
const EXTRA_TEMPLATES = HYROX_STATION_TEMPLATES.filter((t) => HYROX_EXTRA_NAMES.includes(t.stationName));

const newStationFromTemplate =(stationName: string): HyroxStationEntry => {
  const tpl = HYROX_STATION_TEMPLATES.find((t) => t.stationName === stationName) ?? HYROX_STATION_TEMPLATES[0];
  return { ...tpl, id: createId() };
};

/**
 * El circuito 1 vive en los campos de siempre (rounds, restBetweenRoundsSec, stations) para que
 * los entrenos guardados antes sigan valiendo; los circuitos 2, 3… van en extraCircuits.
 * Aquí se tratan todos como una sola lista.
 */
function getCircuits(hyrox: HyroxData): HyroxCircuit[] {
  return [
    {
      id: 'main',
      rounds: hyrox.rounds,
      restBetweenRoundsSec: hyrox.restBetweenRoundsSec,
      stations: hyrox.stations,
    },
    ...(hyrox.extraCircuits ?? []),
  ];
}

function withCircuits(hyrox: HyroxData, circuits: HyroxCircuit[]): HyroxData {
  const [first, ...rest] = circuits;
  const emptySimulacro =
    hyrox.mode === 'simulacro' && (hyrox.stations.length === 0 || first.stations.length === 0);
  return {
    ...hyrox,
    mode: emptySimulacro ? 'circuito' : hyrox.mode,
    rounds: first.rounds,
    restBetweenRoundsSec: first.restBetweenRoundsSec,
    stations: first.stations,
    extraCircuits: rest,
  };
}

export function HyroxWorkoutEditor({
  hyrox,
  onChange,
  savedCircuits = [],
  onSaveCircuit,
  onDeleteCircuit,
}: HyroxWorkoutEditorProps) {
  // Un simulacro sin estaciones vuelve a ser circuito (ya no hay selector de modo)
  const mode: HyroxMode = hyrox.mode === 'simulacro' && hyrox.stations.length > 0 ? 'simulacro' : 'circuito';
  const circuits = getCircuits(hyrox);
  // En simulacro solo cuenta la lista principal de estaciones
  const visibleCircuits = mode === 'circuito' ? circuits : circuits.slice(0, 1);

  const updateCircuit = (cIdx: number, patch: Partial<HyroxCircuit>) => {
    onChange(withCircuits(hyrox, circuits.map((c, i) => (i === cIdx ? { ...c, ...patch } : c))));
  };

  const removeCircuit = (cIdx: number) => {
    if (cIdx === 0) return;
    onChange(withCircuits(hyrox, circuits.filter((_, i) => i !== cIdx)));
  };

  const addCircuit = () => {
    onChange(
      withCircuits(hyrox, [
        ...circuits,
        { id: createId(), rounds: 3, restBetweenRoundsSec: '', stations: [] },
      ])
    );
  };

  const buildFromNames = (names: string[]): HyroxStationEntry[] => names.map(newStationFromTemplate);

  const loadFullSimulacro = () => {
    onChange({
      ...hyrox,
      mode: 'simulacro',
      rounds: 1,
      stations: buildFromNames(OFFICIAL_STATIONS),
    });
  };

  // Mini circuitos propios: se guardan las estaciones con sus objetivos/kg; el tiempo solo si es el objetivo (por tiempo)
  const saveAsMiniCircuit = (circuit: HyroxCircuit) => {
    if (!onSaveCircuit) return;
    if (circuit.stations.length === 0) {
      window.alert('Añade alguna estación antes de guardarlo.');
      return;
    }
    const name = window.prompt('Nombre del mini circuito', '')?.trim();
    if (!name) return;
    onSaveCircuit({
      id: createId(),
      name,
      rounds: circuit.rounds,
      restBetweenRoundsSec: circuit.restBetweenRoundsSec,
      stations: circuit.stations.map((st) => ({
        stationName: st.stationName,
        target: st.target,
        weightKg: st.weightKg,
        durationSeconds: st.byTime ? st.durationSeconds : '',
        pace: st.pace,
        byTime: st.byTime,
        emom: st.emom,
        intervals: st.intervals,
        completed: false,
      })),
    });
  };

  const loadMiniCircuit = (saved: SavedHyroxCircuit) => {
    const loaded: HyroxCircuit = {
      id: createId(),
      rounds: saved.rounds,
      restBetweenRoundsSec: saved.restBetweenRoundsSec,
      stations: saved.stations.map((st) => ({ ...st, id: createId() })),
    };
    const base: HyroxData = { ...hyrox, mode: 'circuito' };
    // Si el entreno está vacío, ocupa el circuito 1; si no, se añade como circuito nuevo
    const isEmpty = circuits.length === 1 && hyrox.stations.length === 0;
    onChange(withCircuits(base, isEmpty ? [{ ...loaded, id: 'main' }] : [...circuits, loaded]));
  };

  const totalMin =
    typeof hyrox.totalDurationSeconds === 'number' ? Math.floor(hyrox.totalDurationSeconds / 60) : '';
  const totalSec = typeof hyrox.totalDurationSeconds === 'number' ? hyrox.totalDurationSeconds % 60 : '';

  const updateTotalDuration = (minStr: string, secStr: string) => {
    const m = minStr === '' ? 0 : Math.max(0, Number(minStr));
    const s = secStr === '' ? 0 : Math.max(0, Number(secStr));
    const sum = m * 60 + s;
    onChange({ ...hyrox, totalDurationSeconds: sum > 0 ? sum : '' });
  };

  const renderStation = (
    st: HyroxStationEntry,
    idx: number,
    onUpdate: (patch: Partial<HyroxStationEntry>) => void,
    onRemove: () => void
  ) => {
    const cfg = HYROX_STATION_FIELDS[st.stationName] ?? DEFAULT_STATION_FIELDS;
    const unit = cfg.targetLabel === 'Distancia' ? cfg.distanceUnit ?? 'm' : cfg.targetLabel === 'Reps' ? 'reps' : null;

    const byTime = Boolean(cfg.timeToggle && st.byTime);
    const stSec = typeof st.durationSeconds === 'number' ? st.durationSeconds : 0;
    const stMins = Math.floor(stSec / 60);
    const stSecs = stSec % 60;
    const updateTime = (m: number, s: number) => {
      const sum = Math.max(0, m) * 60 + Math.max(0, s);
      onUpdate({ durationSeconds: sum > 0 ? sum : '' });
    };
    const setByTime = (next: boolean) => {
      if (next === byTime) return;
      const tpl = HYROX_STATION_TEMPLATES.find((t) => t.stationName === st.stationName);
      onUpdate({ byTime: next, target: next ? '' : tpl?.target ?? '', durationSeconds: '' });
    };

    return (
      <div key={st.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="tabular muted" style={{ fontSize: '0.78rem', fontWeight: 800, minWidth: 22 }}>
            #{idx + 1}
          </span>

          {HYROX_EXTRA_NAMES.includes(st.stationName) ? (
            <span style={{ fontWeight: 700, flex: 1 }}>{st.stationName}</span>
          ) : (
          <select
            className="input"
            style={{ fontWeight: 700, padding: '8px 10px' }}
            value={st.stationName}
            onChange={(e) => {
              const found = HYROX_STATION_TEMPLATES.find((t) => t.stationName === e.target.value);
              const nextCfg = HYROX_STATION_FIELDS[e.target.value] ?? DEFAULT_STATION_FIELDS;
              onUpdate({
                stationName: e.target.value,
                target: found ? found.target : st.target,
                weightKg: nextCfg.showKg ? (found ? found.weightKg : st.weightKg) : '',
                pace: nextCfg.showPace ? st.pace ?? '' : '',
                byTime: false,
                emom: found?.emom,
                intervals: found?.intervals,
                durationSeconds: '',
              });
            }}
          >
            {CIRCUIT_TEMPLATES.map((t) => (
              <option key={t.stationName} value={t.stationName}>
                {t.stationName}
              </option>
            ))}
            {!CIRCUIT_TEMPLATES.some((t) => t.stationName === st.stationName) && (
              <option value={st.stationName}>{st.stationName}</option>
            )}
          </select>
          )}

          <button type="button" className="btn-danger-ghost" onClick={onRemove} aria-label="Eliminar estación">
            <Trash2 size={16} />
          </button>
        </div>

        {cfg.timeToggle && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className={`pill ${byTime ? '' : 'active'}`} onClick={() => setByTime(false)}>
              {cfg.targetLabel}
            </button>
            <button type="button" className={`pill ${byTime ? 'active' : ''}`} onClick={() => setByTime(true)}>
              Tiempo
            </button>
          </div>
        )}

        {st.intervals ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            {(
              [
                ['Series', 'series', '10', 'numeric'],
                ['Wall balls (total)', 'reps', '120', 'numeric'],
                ['Kg', 'weightKg', '6', 'decimal'],
              ] as const
            ).map(([label, key, placeholder, mode]) => (
              <div key={key}>
                <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                  {label}
                </span>
                <input
                  type="number"
                  inputMode={mode}
                  placeholder={placeholder}
                  className="input input-compact tabular"
                  value={st.intervals?.[key] ?? ''}
                  onChange={(e) =>
                    st.intervals &&
                    onUpdate({
                      intervals: { ...st.intervals, [key]: e.target.value === '' ? '' : Number(e.target.value) },
                    })
                  }
                />
              </div>
            ))}
          </div>
        ) : st.emom ? (
          <EmomFields emom={st.emom} onChange={(patch) => st.emom && onUpdate({ emom: { ...st.emom, ...patch } })} />
        ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {!byTime && <div>
            <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
              {unit === 'm' || unit === 'km' ? `Distancia (${unit})` : cfg.targetLabel}
            </span>
            <input
              className="input input-compact"
              inputMode={unit === 'km' ? 'decimal' : unit ? 'numeric' : undefined}
              placeholder={unit ? stripUnit(cfg.targetPlaceholder) : cfg.targetPlaceholder}
              value={unit ? stripUnit(st.target) : st.target}
              onChange={(e) => onUpdate({ target: unit ? withUnit(e.target.value, unit) : e.target.value })}
            />
          </div>}

          {(byTime || cfg.showTime) && (
            <div>
              <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                Tiempo (min : seg)
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="5 m"
                  className="input input-compact tabular"
                  value={stMins || ''}
                  onChange={(e) => updateTime(Number(e.target.value || 0), stSecs)}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="00 s"
                  className="input input-compact tabular"
                  value={stSecs || ''}
                  onChange={(e) => updateTime(stMins, Number(e.target.value || 0))}
                />
              </div>
            </div>
          )}

          {cfg.showPace && (
            <div>
              <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                {cfg.paceLabel ?? 'Ritmo'}
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder={cfg.pacePlaceholder ?? '4:15'}
                className="input input-compact tabular"
                value={st.pace ?? ''}
                onChange={(e) => onUpdate({ pace: formatPaceInput(e.target.value) })}
              />
            </div>
          )}

          {cfg.showKg && (
            <div>
              <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
                Kg
              </span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="-"
                className="input input-compact tabular"
                value={st.weightKg}
                onChange={(e) => onUpdate({ weightKg: e.target.value === '' ? '' : Number(e.target.value) })}
              />
            </div>
          )}
        </div>
        )}
      </div>
    );
  };

  const multi = mode === 'circuito' && circuits.length > 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label className="muted" style={labelStyle}>
              Min totales
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="45"
              className="input input-compact tabular"
              value={totalMin}
              onChange={(e) => updateTotalDuration(e.target.value, String(totalSec || ''))}
            />
          </div>

          <div>
            <label className="muted" style={labelStyle}>
              Seg totales
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="00"
              className="input input-compact tabular"
              value={totalSec}
              onChange={(e) => updateTotalDuration(String(totalMin || ''), e.target.value)}
            />
          </div>

          <div>
            <label className="muted" style={labelStyle}>
              PPM media
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="165"
              className="input input-compact tabular"
              value={hyrox.avgHr}
              onChange={(e) => onChange({ ...hyrox, avgHr: e.target.value === '' ? '' : Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="muted" style={labelStyle}>
              PPM máx
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder="185"
              className="input input-compact tabular"
              value={hyrox.maxHr ?? ''}
              onChange={(e) => onChange({ ...hyrox, maxHr: e.target.value === '' ? '' : Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
          Warm up
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label className="muted" style={labelStyle}>
              Distancia (km)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              placeholder="2"
              className="input input-compact tabular"
              value={hyrox.warmUpDistanceKm ?? ''}
              onChange={(e) =>
                onChange({ ...hyrox, warmUpDistanceKm: e.target.value === '' ? '' : Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="muted" style={labelStyle}>
              Ritmo
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="5:15"
              className="input input-compact tabular"
              value={hyrox.warmUpPace ?? ''}
              onChange={(e) => onChange({ ...hyrox, warmUpPace: formatPaceInput(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {hyrox.stations.length === 0 && circuits.length === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={loadFullSimulacro}>
            <Flame size={18} color="#f97316" />
            Simulacro entero (8 estaciones)
          </button>
        </div>
      )}

      {savedCircuits.length > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
            Mis mini circuitos
          </span>
          {savedCircuits.map((sc) => (
            <div key={sc.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, justifyContent: 'flex-start', minHeight: 40, fontSize: '0.86rem' }}
                onClick={() => loadMiniCircuit(sc)}
              >
                <Plus size={16} color="#f97316" />
                <span style={{ textAlign: 'left' }}>
                  {sc.name}
                  <span className="muted" style={{ fontWeight: 500 }}>
                    {' · '}
                    {sc.rounds ? `${sc.rounds}× ` : ''}
                    {sc.stations.map((s) => s.stationName).join(' + ')}
                  </span>
                </span>
              </button>
              {onDeleteCircuit && (
                <button
                  type="button"
                  className="btn-danger-ghost"
                  onClick={() => {
                    if (window.confirm(`¿Borrar el mini circuito "${sc.name}"?`)) onDeleteCircuit(sc.id);
                  }}
                  aria-label={`Borrar ${sc.name}`}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {visibleCircuits.map((circuit, cIdx) => {
        const updateStation = (idx: number, patch: Partial<HyroxStationEntry>) =>
          updateCircuit(cIdx, {
            stations: circuit.stations.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
          });
        const removeStation = (idx: number) =>
          updateCircuit(cIdx, { stations: circuit.stations.filter((_, i) => i !== idx) });
        const addStation = (name: string) =>
          updateCircuit(cIdx, { stations: [...circuit.stations, newStationFromTemplate(name)] });

        return (
          <div
            key={circuit.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              ...(multi
                ? { borderLeft: '3px solid #f97316', paddingLeft: 10 }
                : {}),
            }}
          >
            {mode === 'circuito' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 800, color: '#f97316' }}>Circuito {cIdx + 1}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {onSaveCircuit && (
                    <button
                      type="button"
                      className="pill"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem' }}
                      onClick={() => saveAsMiniCircuit(circuit)}
                    >
                      <Save size={13} />
                      Guardar
                    </button>
                  )}
                  {cIdx > 0 && (
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar el circuito ${cIdx + 1}?`)) removeCircuit(cIdx);
                      }}
                      aria-label={`Eliminar circuito ${cIdx + 1}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label className="muted" style={labelStyle}>
                      Rondas
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="3"
                      className="input input-compact tabular"
                      value={circuit.rounds ?? ''}
                      onChange={(e) =>
                        updateCircuit(cIdx, {
                          rounds: e.target.value === '' ? '' : Math.max(1, Number(e.target.value)),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="muted" style={labelStyle}>
                      Rest entre rondas (seg)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="90"
                      className="input input-compact tabular"
                      value={circuit.restBetweenRoundsSec ?? ''}
                      onChange={(e) =>
                        updateCircuit(cIdx, {
                          restBetweenRoundsSec: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {circuit.stations.map((st, idx) =>
              renderStation(
                st,
                idx,
                (patch) => updateStation(idx, patch),
                () => removeStation(idx)
              )
            )}

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                {multi ? `Añadir al circuito ${cIdx + 1}` : 'Añadir al circuito'}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {CIRCUIT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.stationName}
                    type="button"
                    className="pill"
                    onClick={() => addStation(tpl.stationName)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <Plus size={13} />
                    {tpl.stationName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      {mode === 'circuito' && (
        <button type="button" className="btn btn-secondary" style={{ borderStyle: 'dashed' }} onClick={addCircuit}>
          <Plus size={18} />
          Añadir otro circuito
        </button>
      )}

      {/* Bloques sueltos (EMOM, 30'' ON + 30'' OFF): no se repiten por rondas, van fuera de los circuitos */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {(hyrox.extras ?? []).map((st, idx) =>
          renderStation(
            st,
            idx,
            (patch) =>
              onChange({
                ...hyrox,
                extras: (hyrox.extras ?? []).map((s, i) => (i === idx ? { ...s, ...patch } : s)),
              }),
            () => onChange({ ...hyrox, extras: (hyrox.extras ?? []).filter((_, i) => i !== idx) })
          )
        )}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
            Aparte del circuito
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {EXTRA_TEMPLATES.map((tpl) => (
              <button
                key={tpl.stationName}
                type="button"
                className="pill"
                onClick={() =>
                  onChange({ ...hyrox, extras: [...(hyrox.extras ?? []), newStationFromTemplate(tpl.stationName)] })
                }
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Plus size={13} />
                {tpl.stationName}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
