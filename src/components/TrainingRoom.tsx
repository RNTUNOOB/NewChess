import { useState, useEffect, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { useAppStore } from '../store/appStore';
import { loadBlunders, type BlunderRecord } from '../services/blunderStorage';
import { ChessBoard } from './ChessBoard';
import { EvalBar } from './EvalBar';
import { AICoachPanel } from './AICoachPanel';
import { streamChat, resolveModel, type OllamaChatMessage } from '../services/ollamaClient';

interface TrainingRoomProps {
  onBack: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function TrainingRoom({ onBack }: TrainingRoomProps) {
  const [blunders, setBlunders] = useState<BlunderRecord[]>([]);
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [noBlunders, setNoBlunders] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const trainingResult = useAppStore((s) => s.trainingResult);
  const trainingPuzzle = useAppStore((s) => s.trainingPuzzle);
  const trainingWrongMove = useAppStore((s) => s.trainingWrongMove);
  const fen = useAppStore((s) => s.fen);

  const loadPuzzle = useCallback((blunder: BlunderRecord) => {
    const store = useAppStore.getState();
    store.loadPuzzlePosition(blunder.fenBefore);
    store.enterTrainingMode({
      playedMove: blunder.playedMove,
      bestMove: blunder.bestMove,
      fenBefore: blunder.fenBefore,
    });
  }, []);

  useEffect(() => {
    const all = loadBlunders();
    if (all.length === 0) {
      setNoBlunders(true);
      return;
    }
    const shuffled = shuffle(all);
    setBlunders(shuffled);
    setPuzzleIndex(0);
    loadPuzzle(shuffled[0]);

    return () => {
      abortRef.current?.abort();
      useAppStore.getState().exitTrainingMode();
    };
  }, [loadPuzzle]);

  const handleNext = useCallback(() => {
    if (blunders.length === 0) return;
    const nextIdx = (puzzleIndex + 1) % blunders.length;
    setPuzzleIndex(nextIdx);
    loadPuzzle(blunders[nextIdx]);
  }, [blunders, puzzleIndex, loadPuzzle]);

  const handleTryAgain = useCallback(() => {
    if (!trainingPuzzle) return;
    useAppStore.getState().loadPuzzlePosition(trainingPuzzle.fenBefore);
    useAppStore.getState().setTrainingResult('idle');
  }, [trainingPuzzle]);

  const handleAskCoach = useCallback(async () => {
    const store = useAppStore.getState();
    if (!store.trainingPuzzle) return;

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const wrongMove = store.trainingWrongMove || 'unknown';
    const bestMoveUci = store.trainingPuzzle.bestMove;
    const puzzleFen = store.trainingPuzzle.fenBefore;

    const chess = new Chess(puzzleFen);
    let bestMoveSan = bestMoveUci;
    try {
      const bm = chess.move({
        from: bestMoveUci.slice(0, 2) as any,
        to: bestMoveUci.slice(2, 4) as any,
        promotion: bestMoveUci.length > 4 ? bestMoveUci[4] as any : undefined,
      });
      if (bm) bestMoveSan = bm.san;
    } catch {}

    const sysMsg: OllamaChatMessage = {
      role: 'system',
      content: 'You are a supportive chess coach. Explain in 2-4 concise sentences why the user\'s move is worse than the best move in this training puzzle. Use algebraic notation. Do not calculate variations — focus on strategic or tactical concepts.',
    };

    const userMsg: OllamaChatMessage = {
      role: 'user',
      content: `Training puzzle position FEN: ${puzzleFen}\nMy move: ${wrongMove}\nBest move: ${bestMoveSan}\n\nWhy is my move worse than the best move?`,
    };

    store.setIsStreaming(true);
    try {
      const model = await resolveModel();
      for await (const token of streamChat([sysMsg, userMsg], model, abortRef.current.signal)) {
        store.appendCoachToken(token);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        store.appendCoachToken('\n\n*Coach failed to respond. Check Ollama connection.*');
      }
    } finally {
      store.finalizeCoachMessage();
      store.setIsStreaming(false);
    }
  }, []);

  if (noBlunders) {
    return (
      <div className="h-screen w-screen overflow-hidden bg-slate-900 text-slate-200 flex flex-col">
        <header className="flex items-center gap-3 px-5 py-3 border-b border-slate-800/60 flex-shrink-0">
          <button
            onClick={onBack}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            ← Back
          </button>
          <h1 className="text-lg font-bold tracking-tight text-white">Personalized Training Room</h1>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-slate-500">
            <span className="text-5xl block mb-4 opacity-30">♟</span>
            <p className="text-sm">No blunders found yet.</p>
            <p className="text-xs mt-2">Play some games and blunders will be detected automatically.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-900 text-slate-200 flex flex-col">
      <header className="flex items-center justify-between px-5 py-3 border-b border-slate-800/60 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            ← Back
          </button>
          <span className="text-lg font-bold tracking-tight text-white">♚ Training Room</span>
          <span className="text-xs text-slate-500">
            Puzzle {puzzleIndex + 1}/{blunders.length}
          </span>
        </div>
      </header>

      <div className="flex-1 flex gap-3 p-3 min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col items-center gap-3 min-w-0">
          {trainingPuzzle && trainingResult === 'idle' && (
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl px-5 py-3 text-center w-full max-w-lg">
              <p className="text-sm text-slate-300">
                You played{' '}
                <span className="font-bold text-rose-400">{trainingPuzzle.playedMove}</span>
                {' '}here in a past game, which lost your advantage. Can you find the correct move?
              </p>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center gap-3 min-h-0 w-full relative">
            <div className="flex items-center justify-center flex-1 min-w-0 min-h-0 max-w-[580px]">
              <ChessBoard />

              {trainingResult === 'correct' && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                  <div className="flex flex-col items-center gap-3 p-6 rounded-2xl animate-[fadeIn_0.3s_ease-out] pointer-events-auto"
                    style={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(52, 211, 153, 0.3)', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' }}>
                    <span className="text-4xl">🎉</span>
                    <span className="text-xl font-bold text-emerald-400">Success!</span>
                    <span className="text-xs text-slate-400">You found the correct move.</span>
                    <button
                      onClick={handleNext}
                      className="mt-2 text-xs px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors font-medium"
                    >
                      Next Puzzle →
                    </button>
                  </div>
                </div>
              )}

              {trainingResult === 'wrong' && (
                <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                  <div className="flex flex-col items-center gap-3 p-6 rounded-2xl animate-[fadeIn_0.2s_ease-out] pointer-events-auto"
                    style={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(251, 113, 133, 0.3)', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' }}>
                    <span className="text-xl font-bold text-rose-400">Not quite</span>
                    <span className="text-xs text-slate-400">Try a different move or get a hint from the coach.</span>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={handleTryAgain}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors font-medium"
                      >
                        Try Again
                      </button>
                      <button
                        onClick={handleAskCoach}
                        className="text-xs px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors font-medium"
                      >
                        Ask Coach
                      </button>
                      <button
                        onClick={handleNext}
                        className="text-xs px-3 py-1.5 rounded-lg border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <EvalBar />
          </div>
        </div>

        <AICoachPanel />
      </div>
    </div>
  );
}
