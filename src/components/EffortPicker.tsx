interface EffortPickerProps {
  value: number | undefined;
  onChange: (next: number | undefined) => void;
}

/** Sensaciones / Esfuerzo (1–10): solo en Correr y en Hyrox suelto. Tocar el mismo número lo quita */
export function EffortPicker({ value, onChange }: EffortPickerProps) {
  return (
    <div>
      <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
        Sensaciones / Esfuerzo (1–10)
      </span>
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
          <button
            key={val}
            type="button"
            aria-pressed={value === val}
            className={`pill tabular ${value === val ? 'active' : ''}`}
            style={{ minWidth: 36, justifyContent: 'center', padding: '6px 8px' }}
            onClick={() => onChange(value === val ? undefined : val)}
          >
            {val}
          </button>
        ))}
      </div>
    </div>
  );
}
