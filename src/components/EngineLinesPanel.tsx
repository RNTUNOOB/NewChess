import { useMemo } from 'react';
import { useAppStore } from '../store/appStore';

function formatMoveLine(moves: string[]) {
  return moves.join(' ');
}

function cpToEvalStr(cp: number): string {
  const val = cp / 100;
  return val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
}

function statusMessage(status: string, error: string | null): string {
  switch (status) {
    case 'initializing':
      return 'Initializing engine...';
    case 'analyzing':
      return 'Analyzing position...';
    case 'error':
      return error ? `Engine error: ${error}` : 'Engine error';
    case 'unavailable':
      return 'Engine unavailable; run the Tauri app for native analysis.';
    default:
      return 'No analysis available';
  }
}

export function EngineLinesPanel() {
  const { engineStatus, engineError, topLines, analysisDepth } = useAppStore((s) => ({
    engineStatus: s.engineStatus,
    engineError: s.engineError,
    topLines: s.topLines,
    analysisDepth: s.analysisDepth,
  }));

  const lines = useMemo(
    () => topLines.map((line, index) => ({
      label: `PV ${index + 1}`,
      display: formatMoveLine(line.moves),
      eval: cpToEvalStr(line.evalCp),
      depth: line.depth,
    })),
    [topLines]
  );

  const hasData = lines.length > 0 && analysisDepth > 0;

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '24px',
        padding: '18px',
        minWidth: '280px',
      }}
    >
      <div style={{ color: '#cbd5e1', marginBottom: '12px', display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.95rem' }}>Engine Lines</span>
        <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Depth {analysisDepth}</span>
      </div>
      <div style={{ display: 'grid', gap: '12px' }}>
        {!hasData ? (
          <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            {statusMessage(engineStatus, engineError)}
          </div>
        ) : (
          lines.map((line, idx) => (
            <div key={idx} style={{ background: '#020617', borderRadius: '18px', padding: '14px', border: '1px solid #1e293b' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>{line.label}</div>
              <div style={{ color: '#fff', fontSize: '0.95rem', marginBottom: '8px', overflowWrap: 'break-word', wordBreak: 'break-word' }}>{line.display}</div>
              <div style={{ color: '#38bdf8', fontSize: '0.85rem' }}>{line.eval}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
