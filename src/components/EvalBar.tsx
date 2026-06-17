import { useMemo } from 'react';
import { useAppStore } from '../store/appStore';

export function EvalBar() {
  const evalCp = useAppStore((s) => s.evalCp);

  const displayValue = useMemo(() => {
    if (evalCp === 0) return '0.00';
    return `${evalCp > 0 ? '+' : ''}${(evalCp / 100).toFixed(2)}`;
  }, [evalCp]);

  const normalized = Math.max(-1, Math.min(1, evalCp / 2500));
  const width = Math.abs(normalized) * 100;
  const left = normalized >= 0 ? 50 : 50 - width;
  const fillColor = evalCp >= 0 ? '#22c55e' : '#f97316';

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '24px',
        padding: '18px',
        minWidth: '120px',
        width: '100%',
        maxWidth: '100%',
        height: 'fit-content',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          color: '#cbd5e1',
        }}
      >
        <span style={{ fontSize: '0.95rem' }}>Evaluation</span>
        <span style={{ fontSize: '1rem', fontWeight: 700, color: '#fff' }}>{displayValue}</span>
      </div>
      <div
        style={{
          position: 'relative',
          height: '16px',
          borderRadius: '999px',
          background: '#1e293b',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            width: '2px',
            height: '100%',
            background: '#475569',
            transform: 'translateX(-50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: `${left}%`,
            width: `${width}%`,
            height: '100%',
            background: fillColor,
            borderRadius: '999px',
            transform: evalCp >= 0 ? 'translateX(0)' : 'translateX(-100%)',
          }}
        />
      </div>
    </section>
  );
}
