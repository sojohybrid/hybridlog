import { BikeData } from '../types';
import { formatBikeSpeed } from '../utils/format';

interface BikeWorkoutEditorProps {
  bike: BikeData;
  onChange: (next: BikeData) => void;
}

/** Bici: solo distancia y tiempo; la velocidad media se calcula sola */
export function BikeWorkoutEditor({ bike, onChange }: BikeWorkoutEditorProps) {
  const totalSec = typeof bike.durationSeconds === 'number' ? bike.durationSeconds : 0;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const updateTimePart = (h: number, m: number, s: number) => {
    const nextSec = Math.max(0, h) * 3600 + Math.max(0, m) * 60 + Math.max(0, s);
    onChange({ ...bike, durationSeconds: nextSec > 0 ? nextSec : '' });
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
          Distancia (km)
        </label>
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          placeholder="25.0"
          className="input tabular"
          value={bike.distanceKm}
          onChange={(e) => onChange({ ...bike, distanceKm: e.target.value === '' ? '' : Number(e.target.value) })}
        />
      </div>

      <div>
        <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
          Tiempo (horas : min : seg)
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <input
            type="number"
            inputMode="numeric"
            placeholder="1 h"
            className="input input-compact"
            value={hours || ''}
            onChange={(e) => updateTimePart(Number(e.target.value || 0), mins, secs)}
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="00 m"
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

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {(['avgHr', 'maxHr'] as const).map((k) => (
          <div key={k}>
            <label className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
              {k === 'avgHr' ? 'PPM media' : 'PPM max'}
            </label>
            <input
              type="number"
              inputMode="numeric"
              placeholder={k === 'avgHr' ? '140' : '165'}
              className="input tabular"
              value={bike[k] ?? ''}
              onChange={(e) => onChange({ ...bike, [k]: e.target.value === '' ? '' : Number(e.target.value) })}
            />
          </div>
        ))}
      </div>

      <div className="muted tabular" style={{ fontSize: '0.84rem' }}>
        Velocidad media: <strong style={{ color: '#a3e635' }}>{formatBikeSpeed(bike.distanceKm, bike.durationSeconds)}</strong>
      </div>
    </div>
  );
}
