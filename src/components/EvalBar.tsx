import { useMemo } from 'react';
import { useAppStore } from '../store/appStore';

export function EvalBar() {
  const evalCp = useAppStore((s) => s.evalCp);

  const displayValue = useMemo(() => {
    if (evalCp === 0) return '0.00';
    return `${evalCp > 0 ? '+' : ''}${(evalCp / 100).toFixed(2)}`;
  }, [evalCp]);

  const whitePercent = useMemo(() => {
    const clamped = Math.max(-500, Math.min(500, evalCp));
    return 50 + (clamped / 1000) * 50;
  }, [evalCp]);

  return (
    <div className="flex flex-col items-center gap-2 h-full" style={{ minWidth: 44, maxWidth: 44 }}>
      <div className="text-[10px] font-semibold text-slate-400 tracking-wide uppercase">White</div>
      <div
        className="relative flex-1 w-full rounded-full overflow-hidden"
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          minHeight: 0,
        }}
      >
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-500 ease-in-out"
          style={{
            height: `${Math.max(0, Math.min(100, whitePercent))}%`,
            background: 'linear-gradient(to top, #22c55e, #16a34a)',
            borderRadius: '0 0 999px 999px',
          }}
        />
        <div
          className="absolute top-0 left-0 right-0 transition-all duration-500 ease-in-out"
          style={{
            height: `${Math.max(0, Math.min(100, 100 - whitePercent))}%`,
            background: 'linear-gradient(to bottom, #f97316, #ea580c)',
            borderRadius: '999px 999px 0 0',
          }}
        />
        <div
          className="absolute left-0 right-0 w-full h-[2px] bg-slate-400"
          style={{ top: '50%', transform: 'translateY(-50%)' }}
        />
      </div>
      <div className="text-xs font-bold text-white tabular-nums">{displayValue}</div>
      <div className="text-[10px] font-semibold text-slate-400 tracking-wide uppercase">Black</div>
    </div>
  );
}
