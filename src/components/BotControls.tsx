import { useAppStore } from '../store/appStore';

const DIFFICULTY_LABELS = ['Beginner', 'Casual', 'Intermediate', 'Advanced', 'Expert'];
const DIFFICULTY_COLORS = [
  'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'bg-sky-500/20 text-sky-400 border-sky-500/30',
  'bg-violet-500/20 text-violet-400 border-violet-500/30',
  'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'bg-rose-500/20 text-rose-400 border-rose-500/30',
];

export function BotControls() {
  const gameMode = useAppStore((s) => s.gameMode);
  const botColor = useAppStore((s) => s.botColor);
  const botDifficulty = useAppStore((s) => s.botDifficulty);
  const isBotThinking = useAppStore((s) => s.isBotThinking);
  const moveHistory = useAppStore((s) => s.moveHistory);

  const setGameMode = useAppStore((s) => s.setGameMode);
  const setBotColor = useAppStore((s) => s.setBotColor);
  const setBotDifficulty = useAppStore((s) => s.setBotDifficulty);
  const resetGame = useAppStore((s) => s.resetGame);

  const isActive = gameMode === 'playBot';

  const handleToggle = () => {
    if (isActive) {
      setGameMode('analysis');
    } else {
      resetGame();
      setGameMode('playBot');
    }
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-slate-300">Bot Opponent</span>
        <button
          onClick={handleToggle}
          className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
            isActive
              ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30'
          }`}
        >
          {isActive ? 'Stop Bot' : 'Play Bot'}
        </button>
      </div>

      {isActive && (
        <div className="flex flex-col gap-4 animate-[slideUp_0.2s_ease-out]">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Play as</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setBotColor('w')}
                className={`flex-1 text-xs py-1.5 rounded-lg border transition-colors ${
                  botColor === 'w'
                    ? 'bg-slate-700 border-slate-500 text-white'
                    : 'border-slate-600 text-slate-400 hover:bg-slate-700/50'
                }`}
              >
                ♔ White
              </button>
              <button
                onClick={() => setBotColor('b')}
                className={`flex-1 text-xs py-1.5 rounded-lg border transition-colors ${
                  botColor === 'b'
                    ? 'bg-slate-700 border-slate-500 text-white'
                    : 'border-slate-600 text-slate-400 hover:bg-slate-700/50'
                }`}
              >
                ♚ Black
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Difficulty</span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  DIFFICULTY_COLORS[botDifficulty - 1]
                }`}
              >
                {DIFFICULTY_LABELS[botDifficulty - 1]}
              </span>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((level) => (
                <button
                  key={level}
                  onClick={() => setBotDifficulty(level)}
                  className={`flex-1 text-[10px] font-bold py-2 rounded-lg border transition-all ${
                    botDifficulty >= level
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                      : 'border-slate-600 text-slate-500 hover:border-slate-500'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {isBotThinking && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <span className="flex gap-1">
                <span className="w-[5px] h-[5px] rounded-full bg-blue-400 animate-[pulse_1.4s_0s_infinite]" />
                <span className="w-[5px] h-[5px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.15s_infinite]" />
                <span className="w-[5px] h-[5px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.3s_infinite]" />
              </span>
              <span className="text-xs text-blue-300">Bot thinking...</span>
            </div>
          )}

          {moveHistory.length === 0 && !isBotThinking && (
            <div className="text-[10px] text-slate-500 text-center">
              {botColor === 'w' ? 'Bot moves first' : 'You move first'}
            </div>
          )}
        </div>
      )}

      {!isActive && (
        <div className="text-[10px] text-slate-500 leading-relaxed">
          Play against Stockfish with adjustable difficulty.
        </div>
      )}
    </div>
  );
}
