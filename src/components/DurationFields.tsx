interface DurationFieldsProps {
  label: string;
  seconds: number | '' | undefined;
  onChange: (next: number | '') => void;
  /** Segundos que se enseñan en gris cuando está vacío */
  hintSeconds?: number;
}

const split = (total: number) => [Math.floor(total / 3600), Math.floor((total % 3600) / 60), Math.round(total % 60)];

/** Tiempo total en horas : min : seg, igual en todos los entrenos */
export function DurationFields({ label, seconds, onChange, hintSeconds }: DurationFieldsProps) {
  const parts = split(typeof seconds === 'number' ? Math.round(seconds) : 0);
  const hints = split(hintSeconds || 4500);
  const names = ['Horas', 'Min', 'Seg'];

  const update = (idx: number, raw: string) => {
    const next = parts.map((p, i) => (i === idx ? Math.max(0, Math.floor(Number(raw) || 0)) : p));
    const sum = next[0] * 3600 + next[1] * 60 + next[2];
    onChange(sum > 0 ? sum : '');
  };

  return (
    <div>
      <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
        {label}
      </span>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {names.map((name, i) => (
          <label key={name}>
            <span className="muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 3 }}>
              {name}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder={String(hints[i])}
              className="input input-compact tabular"
              value={parts[i] || ''}
              onChange={(e) => update(i, e.target.value)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
