import { useState } from 'react';
import { formatPaceInput } from '../utils/format';

export interface WarmUpValue {
  warmUpDistanceKm?: number | '';
  warmUpSeconds?: number | '';
  warmUpPace?: string;
}

interface WarmUpFieldsProps {
  value: WarmUpValue;
  onChange: (next: WarmUpValue) => void;
  /** Estilo de las etiquetas pequeñas (cada editor tiene el suyo) */
  labelStyle?: React.CSSProperties;
}

const defaultLabel: React.CSSProperties = { fontSize: '0.68rem', display: 'block', marginBottom: 3 };

/** Warm up: por km + ritmo o por tiempo + ritmo (al cambiar de modo se borra el otro dato) */
export function WarmUpFields({ value, onChange, labelStyle = defaultLabel }: WarmUpFieldsProps) {
  const [mode, setMode] = useState<'km' | 'tiempo'>(value.warmUpSeconds ? 'tiempo' : 'km');
  const total = typeof value.warmUpSeconds === 'number' ? value.warmUpSeconds : 0;
  const min = Math.floor(total / 60);
  const sec = total % 60;
  const setTime = (m: number, s: number) => {
    const next = Math.max(0, m) * 60 + Math.max(0, s);
    onChange({ ...value, warmUpSeconds: next > 0 ? next : '' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {(['km', 'tiempo'] as const).map((m) => (
          <button
            key={m}
            type="button"
            className={`pill ${mode === m ? 'active' : ''}`}
            style={{ justifyContent: 'center', fontSize: '0.78rem' }}
            onClick={() => {
              setMode(m);
              onChange(m === 'km' ? { ...value, warmUpSeconds: '' } : { ...value, warmUpDistanceKm: '' });
            }}
          >
            {m === 'km' ? 'Km' : 'Tiempo'}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: mode === 'km' ? '1fr 1fr' : '1fr 1fr 1fr', gap: 8 }}>
        {mode === 'km' ? (
          <div>
            <span className="muted" style={labelStyle}>
              Distancia (km)
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              placeholder="2"
              className="input input-compact tabular"
              value={value.warmUpDistanceKm ?? ''}
              onChange={(e) => onChange({ ...value, warmUpDistanceKm: e.target.value === '' ? '' : Number(e.target.value) })}
            />
          </div>
        ) : (
          <>
            <div>
              <span className="muted" style={labelStyle}>
                Min
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="10"
                className="input input-compact tabular"
                value={min || ''}
                onChange={(e) => setTime(Number(e.target.value || 0), sec)}
              />
            </div>
            <div>
              <span className="muted" style={labelStyle}>
                Seg
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                placeholder="0"
                className="input input-compact tabular"
                value={sec || ''}
                onChange={(e) => setTime(min, Number(e.target.value || 0))}
              />
            </div>
          </>
        )}
        <div>
          <span className="muted" style={labelStyle}>
            Ritmo
          </span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            placeholder="5:15"
            className="input input-compact tabular"
            value={value.warmUpPace ?? ''}
            onChange={(e) => onChange({ ...value, warmUpPace: formatPaceInput(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
}
