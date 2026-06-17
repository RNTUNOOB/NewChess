import { useMemo } from 'react';
import { useAppStore } from '../store/appStore';

function formatMoveLine(moves: string[]) {
  return moves.join(' ');
}

export function EngineLinesPanel() {
  const { topLines, analysisDepth } = useAppStore((s) => ({
    topLines: s.topLines,
    analysisDepth: s.analysisDepth,
  }));

  const lines = useMemo(
    () => topLines.map((line, index) => ({
      label: `PV ${index + 1}`,
      display: formatMoveLine(line.moves),
      eval: line.evalCp >= 0 ? `+${(line.evalCp / 100).toFixed(2)}` : `${(line.evalCp / 100).toFixed(2)}`,
      depth: line.depth,
    })),
    [topLines]
  );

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
        {lines.length === 0 ? (
          <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
            Engine unavailable in browser preview; run the Tauri app for native analysis.
          </div>
        ) : (
          lines.map((line, idx) => (
            <div key={idx} style={{ background: '#020617', borderRadius: '18px', padding: '14px', border: '1px solid #1e293b' }}>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>{line.label}</div>
              <div style={{ color: '#fff', fontSize: '0.95rem', marginBottom: '8px' }}>{line.display}</div>
              <div style={{ color: '#38bdf8', fontSize: '0.85rem' }}>{line.eval}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
