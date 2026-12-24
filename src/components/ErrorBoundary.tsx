import { Component, ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Si algo falla al pintar, en vez de la pantalla en blanco: el error y cómo guardar los datos */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  /** Copia en bruto de todo lo de la app que hay en el móvil (aunque la app no arranque) */
  private downloadRaw = () => {
    const data: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('hybridlog_')) continue;
      const raw = localStorage.getItem(key);
      try {
        data[key] = raw ? JSON.parse(raw) : raw;
      } catch {
        data[key] = raw;
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hybridlog-rescate-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, color: '#e5e7eb' }}>
        <h2 style={{ margin: 0 }}>La app ha fallado</h2>
        <p style={{ margin: 0 }}>Tus datos siguen guardados en el móvil. Haz una captura de esto y pásasela a quien te arregla la app.</p>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontSize: '0.75rem',
            background: '#111827',
            padding: 10,
            borderRadius: 8,
            maxHeight: 260,
            overflow: 'auto',
          }}
        >
          {String(error.message)}
          {'\n'}
          {(error.stack ?? '').split('\n').slice(0, 6).join('\n')}
        </pre>
        <button type="button" className="btn" onClick={this.downloadRaw}>
          Descargar copia de mis datos
        </button>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Volver a cargar
        </button>
      </div>
    );
  }
}
