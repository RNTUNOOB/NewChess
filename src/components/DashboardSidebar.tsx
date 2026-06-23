import { useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import { EngineLinesPanel } from './EngineLinesPanel';
import { OpeningPanel } from './OpeningPanel';
import { TacticalVolatilityGraph } from './TacticalVolatilityGraph';
import { BotControls } from './BotControls';

export function DashboardSidebar({ collapsed }: { collapsed?: boolean }) {
  const engineStatus = useAppStore((s) => s.engineStatus);
  const flipped = useAppStore((s) => s.flipped);
  const moveHistory = useAppStore((s) => s.moveHistory);

  const setFlipped = useAppStore((s) => s.setFlipped);
  const resetGame = useAppStore((s) => s.resetGame);
  const undoMove = useAppStore((s) => s.undoMove);

  const statusColor = useCallback(() => {
    switch (engineStatus) {
      case 'ready':
      case 'analyzing':
        return 'bg-emerald-500';
      case 'loading':
      case 'initializing':
        return 'bg-amber-500';
      case 'error':
      case 'unavailable':
        return 'bg-red-500';
      default:
        return 'bg-slate-500';
    }
  }, [engineStatus]);

  if (collapsed) {
    return (
      <aside className="flex flex-col items-center gap-3 overflow-y-auto pt-2">
        <button
          onClick={() => setFlipped(!flipped)}
          className="text-xs p-2 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          title="Flip board"
        >
          ↻
        </button>
        <button
          onClick={resetGame}
          className="text-xs p-2 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          title="New Game"
        >
          ✦
        </button>
        <button
          onClick={undoMove}
          disabled={moveHistory.length === 0}
          className="text-xs p-2 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title="Undo"
        >
          ↩
        </button>
        <div className={`w-2 h-2 rounded-full ${statusColor()}`} title={engineStatus} />
      </aside>
    );
  }

  return (
    <aside className="flex flex-col gap-3 overflow-y-auto w-full">
      <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-slate-300">Game Controls</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFlipped(!flipped)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            {flipped ? '↻ White' : '↻ Black'}
          </button>
          <button
            onClick={resetGame}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            ✦ New Game
          </button>
          <button
            onClick={undoMove}
            disabled={moveHistory.length === 0}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ↩ Undo
          </button>
        </div>
      </div>

      <BotControls />

      <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <span className={`w-2 h-2 rounded-full ${statusColor()}`} />
          <span className="text-sm font-semibold text-slate-300">Engine</span>
          <span className="text-[10px] text-slate-500 uppercase ml-auto">
            {engineStatus}
          </span>
        </div>
        <EngineLinesPanel />
      </div>

      <OpeningPanel />

      <TacticalVolatilityGraph />
    </aside>
  );
}
