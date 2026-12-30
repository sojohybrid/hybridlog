import { useState } from 'react';
import { Plus } from 'lucide-react';

interface AddStationPanelProps {
  title: string;
  names: string[];
  onAdd: (name: string) => void;
}

/** «Añadir al circuito» plegado: el «+» de la derecha despliega las estaciones (y las vuelve a plegar) */
export function AddStationPanel({ title, names, onAdd }: AddStationPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          width: '100%',
          textAlign: 'left',
          padding: 0,
        }}
      >
        <span className="muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
          {title}
        </span>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 999,
            background: 'rgba(249, 115, 22, 0.16)',
            color: '#f97316',
          }}
        >
          <Plus size={20} style={{ transform: open ? 'rotate(45deg)' : 'none', transition: 'transform 0.15s' }} />
        </span>
      </button>
      {open && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {names.map((name) => (
            <button key={name} type="button" className="pill" onClick={() => onAdd(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
