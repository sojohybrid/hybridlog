import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { formatDuration } from '../utils/format';

const PRESETS = [60, 90, 120, 180];

export function RestTimer() {
  const [secondsLeft, setSecondsLeft] = useState(90);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            navigator.vibrate([180, 80, 180]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const startPreset = (sec: number) => {
    setSecondsLeft(sec);
    setRunning(true);
  };

  return (
    <div className="card" style={{ padding: '10px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}
        >
          <Timer size={18} color={running ? '#34d399' : '#38bdf8'} />
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Descanso</span>
          <span
            className="tabular"
            style={{
              fontSize: '1.05rem',
              fontWeight: 700,
              color: secondsLeft === 0 ? '#f87171' : running ? '#34d399' : '#f3f6fc',
            }}
          >
            {formatDuration(secondsLeft)}
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="pill"
            style={{ padding: '6px 10px' }}
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pausar descanso' : 'Iniciar descanso'}
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            type="button"
            className="pill"
            style={{ padding: '6px 10px' }}
            onClick={() => {
              setRunning(false);
              setSecondsLeft(90);
            }}
            aria-label="Reiniciar descanso"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          {PRESETS.map((sec) => (
            <button
              key={sec}
              type="button"
              className={`pill ${secondsLeft === sec && running ? 'active' : ''}`}
              onClick={() => startPreset(sec)}
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            className="pill"
            onClick={() => setSecondsLeft((s) => s + 15)}
          >
            +15s
          </button>
        </div>
      )}
    </div>
  );
}
