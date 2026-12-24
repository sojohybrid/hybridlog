import { EmomWallBallsConfig } from '../types';

interface EmomFieldsProps {
  emom: EmomWallBallsConfig;
  onChange: (patch: Partial<EmomWallBallsConfig>) => void;
}

type EmomNumberKey = 'minutes' | 'evenReps' | 'evenWeightKg' | 'oddReps' | 'oddWeightKg';

/** Campos del EMOM de wall balls (minutos pares / impares); lo usan Hyrox y los entrenos de fuerza */
export function EmomFields({ emom, onChange }: EmomFieldsProps) {
  const field = (label: string, key: EmomNumberKey, placeholder: string, isKg = false) => (
    <div>
      <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
        {label}
      </span>
      <input
        type="number"
        inputMode={isKg ? 'decimal' : 'numeric'}
        step={isKg ? '0.5' : undefined}
        placeholder={placeholder}
        className="input input-compact"
        value={emom[key]}
        onChange={(e) => onChange({ [key]: e.target.value === '' ? '' : Number(e.target.value) })}
      />
    </div>
  );

  const minuteBlock = (title: string, repsKey: EmomNumberKey, kgKey: EmomNumberKey, kgPlaceholder: string) => (
    <div style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 12 }}>
      <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>
        {title}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {field('Wall balls', repsKey, '15')}
        {field('Kg', kgKey, kgPlaceholder, true)}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {field('Duración EMOM (minutos)', 'minutes', '10')}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {minuteBlock('MINUTOS PARES', 'evenReps', 'evenWeightKg', '9')}
        {minuteBlock('MINUTOS IMPARES', 'oddReps', 'oddWeightKg', '6')}
      </div>
    </div>
  );
}