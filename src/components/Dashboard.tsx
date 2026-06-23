import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { loadGames, getStats, deleteGame, StoredGame } from '../services/gameStorage';
import { getBlunderStats, getBlundersForGame, loadBlunders } from '../services/blunderStorage';
import { useAppStore } from '../store/appStore';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function resultBadge(result: StoredGame['result']) {
  switch (result) {
    case '1-0': return { label: 'Win', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
    case '0-1': return { label: 'Loss', cls: 'bg-rose-500/20 text-rose-400 border-rose-500/30' };
    case '1/2-1/2': return { label: 'Draw', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/30' };
  }
}

interface DashboardProps {
  onBack: () => void;
}

export function Dashboard({ onBack }: DashboardProps) {
  const [games, setGames] = useState<StoredGame[]>(() => loadGames());
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const setReplayMode = useAppStore((s) => s.setReplayMode);

  const stats = useMemo(() => getStats(), [games]);
  const blunderStats = useMemo(() => {
    const all = loadBlunders();
    const perGame = new Map<string, number>();
    for (const b of all) perGame.set(b.gameId, (perGame.get(b.gameId) || 0) + 1);
    return { total: all.length, perGame };
  }, [games]);

  const sorted = useMemo(() => {
    const copy = [...games];
    copy.sort((a, b) => {
      const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortOrder === 'newest' ? -diff : diff;
    });
    return copy;
  }, [games, sortOrder]);

  const handleReplay = (game: StoredGame) => {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    setReplayMode(chess.history(), game.pgn);
    onBack();
  };

  const handleDelete = (id: string) => {
    deleteGame(id);
    setGames(loadGames());
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-900 text-slate-200 flex flex-col">
      <header className="flex items-center gap-3 px-5 py-3 border-b border-slate-800/60 flex-shrink-0">
        <button
          onClick={onBack}
          className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
        >
          ← Back to Board
        </button>
        <h1 className="text-lg font-bold tracking-tight text-white">Game History</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {games.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <span className="text-4xl mb-3 opacity-30">♟</span>
            <p className="text-sm">No completed games yet.</p>
            <p className="text-xs mt-1">Games are saved automatically after checkmate or draw.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-4 mb-6">
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-white">{stats.total}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">Total</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-emerald-400">{stats.wins}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">Wins</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-rose-400">{stats.losses}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">Losses</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-amber-400">{stats.draws}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">Draws</div>
              </div>
              <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
                <div className="text-2xl font-bold text-blue-400">{blunderStats.total}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">Blunders</div>
              </div>
            </div>

            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-slate-300">Recent Games</span>
              <button
                onClick={() => setSortOrder((o) => o === 'newest' ? 'oldest' : 'newest')}
                className="text-[10px] px-2 py-1 rounded border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors"
              >
                {sortOrder === 'newest' ? '↓ Newest' : '↑ Oldest'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {sorted.map((game) => {
                const badge = resultBadge(game.result);
                return (
                  <div
                    key={game.id}
                    className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-3 flex items-center gap-3 hover:bg-slate-700/30 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge!.cls}`}>
                          {badge!.label}
                        </span>
                        {game.opponentDifficulty && (
                          <span className="text-[10px] text-slate-500">
                            vs Bot Lv.{game.opponentDifficulty}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500 ml-auto">{formatDate(game.date)}</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {game.endReason} · {game.moveCount} move{game.moveCount !== 1 ? 's' : ''}
                        {blunderStats.perGame.has(game.id) && (
                          <span className="ml-2 text-rose-400 font-medium">
                            · {blunderStats.perGame.get(game.id)} blunder{blunderStats.perGame.get(game.id)! > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleReplay(game)}
                        className="text-[10px] px-2.5 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30 transition-colors"
                      >
                        Replay
                      </button>
                      <button
                        onClick={() => handleDelete(game.id)}
                        className="text-[10px] px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
