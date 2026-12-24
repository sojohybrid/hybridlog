import { BikeData } from '../types';
import { formatBikeSpeed } from '../utils/format';
import { DurationFields } from './DurationFields';

interface BikeWorkoutEditorProps {
  bike: BikeData;
  onChange: (next: BikeData) => void;
}

/** Bici: solo distancia y tiempo; la velocidad media se calcula sola */
export function BikeWorkoutEditor({ bike, onChange }: BikeWorkoutEditorProps) {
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

      <DurationFields
        label="Tiempo total"
        seconds={bike.durationSeconds}
        onChange={(durationSeconds) => onChange({ ...bike, durationSeconds })}
      />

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
