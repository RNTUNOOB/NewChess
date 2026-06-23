import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store/appStore';

export function GameReplayBar() {
  const replayMoves = useAppStore((s) => s.replayMoves);
  const replayIndex = useAppStore((s) => s.replayIndex);
  const replayStep = useAppStore((s) => s.replayStep);
  const exitReplayMode = useAppStore((s) => s.exitReplayMode);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        replayStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        replayStep(-1);
      } else if (e.key === 'Escape') {
        exitReplayMode();
      }
    },
    [replayStep, exitReplayMode]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const movePairs: [number, string, string][] = [];
  for (let i = 0; i < replayMoves.length; i += 2) {
    const num = Math.floor(i / 2) + 1;
    const w = replayMoves[i];
    const b = replayMoves[i + 1] || '';
    movePairs.push([num, w, b]);
  }

  return (
    <div className="bg-slate-800/80 border border-slate-700/60 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/60">
        <span className="text-xs font-semibold text-slate-300">Game Replay</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500">
            Move {replayIndex} / {replayMoves.length}
          </span>
          <button
            onClick={() => replayStep(-1)}
            disabled={replayIndex === 0}
            className="text-xs px-2 py-1 rounded border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            ←
          </button>
          <button
            onClick={() => replayStep(1)}
            disabled={replayIndex >= replayMoves.length}
            className="text-xs px-2 py-1 rounded border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            →
          </button>
          <button
            onClick={exitReplayMode}
            className="text-[10px] px-2.5 py-1 rounded border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            Exit
          </button>
        </div>
      </div>
      <div
        className="overflow-x-auto p-3 flex gap-2"
        style={{ scrollBehavior: 'smooth' }}
      >
        {movePairs.map(([num, w, b]) => (
          <div key={num} className="flex items-center gap-1.5 text-xs whitespace-nowrap">
            <span className="text-slate-500 w-5 text-right">{num}.</span>
            <span
              className={`px-2 py-0.5 rounded ${
                replayIndex >= num * 2 - 1
                  ? 'bg-blue-500/20 text-blue-300 font-medium'
                  : 'text-slate-400'
              }`}
            >
              {w}
            </span>
            {b && (
              <span
                className={`px-2 py-0.5 rounded ${
                  replayIndex >= num * 2
                    ? 'bg-blue-500/20 text-blue-300 font-medium'
                    : 'text-slate-400'
                }`}
              >
                {b}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
