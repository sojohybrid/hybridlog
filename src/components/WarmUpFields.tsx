import { useState } from 'react';
import { formatPaceInput } from '../utils/format';

export interface WarmUpValue {
  warmUpDistanceKm?: number | '';
  warmUpSeconds?: number | '';
  warmUpPace?: string;
}

export interface CoolDownValue {
  coolDownDistanceKm?: number | '';
  coolDownSeconds?: number | '';
  coolDownPace?: string;
}

type Kind = 'warmUp' | 'coolDown';
type AnyValue = WarmUpValue & CoolDownValue;

interface WarmUpFieldsProps {
  /** warmUp (por defecto) o coolDown: mismos campos con otro nombre */
  kind?: Kind;
  value: AnyValue;
  onChange: (next: AnyValue) => void;
  /** Estilo de las etiquetas pequeñas (cada editor tiene el suyo) */
  labelStyle?: React.CSSProperties;
}

const defaultLabel: React.CSSProperties = { fontSize: '0.68rem', display: 'block', marginBottom: 3 };

/** Warm up / cool down: por km + ritmo o por tiempo + ritmo (al cambiar de modo se borra el otro dato) */
export function WarmUpFields({ kind = 'warmUp', value, onChange, labelStyle = defaultLabel }: WarmUpFieldsProps) {
  const kmKey = `${kind}DistanceKm` as const;
  const secKey = `${kind}Seconds` as const;
  const paceKey = `${kind}Pace` as const;
  const [mode, setMode] = useState<'km' | 'tiempo'>(value[secKey] ? 'tiempo' : 'km');
  const total = typeof value[secKey] === 'number' ? (value[secKey] as number) : 0;
  const min = Math.floor(total / 60);
  const sec = total % 60;
  const setTime = (m: number, s: number) => {
    const next = Math.max(0, m) * 60 + Math.max(0, s);
    onChange({ ...value, [secKey]: next > 0 ? next : '' });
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
              onChange(m === 'km' ? { ...value, [secKey]: '' } : { ...value, [kmKey]: '' });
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
              value={value[kmKey] ?? ''}
              onChange={(e) => onChange({ ...value, [kmKey]: e.target.value === '' ? '' : Number(e.target.value) })}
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
            value={value[paceKey] ?? ''}
            onChange={(e) => onChange({ ...value, [paceKey]: formatPaceInput(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
}
