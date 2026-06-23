import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { Chess } from 'chess.js';
import { detectGameResult, saveGameLocally, StoredGame } from '../services/gameStorage';
import { analyzeStoredGame } from '../services/blunderAnalyzer';
import type { UserProfile } from '../services/userStorage';

interface EngineResult {
  evalCp: number;
  topLines: {
    moves: string[];
    evalCp: number;
    depth: number;
  }[];
  analysisDepth: number;
  evalHistory: {
    ply: number;
    evalCp: number;
    san: string;
    isBlunder: boolean;
    isBrilliant: boolean;
  }[];
}

type EngineStatus = 'idle' | 'initializing' | 'loading' | 'ready' | 'analyzing' | 'unavailable' | 'error';

export interface BlindSpot {
  errorName: string;
  category: string;
  description: string | null;
  contextPattern: string;
  occurrenceCount: number;
  lastSeenPly: number;
}

export interface CoachMessage {
  role: 'system' | 'assistant' | 'user';
  content: string;
  timestamp: number;
}

interface AppStore {
  // Board state
  fen: string;
  pgn: string;
  moveHistory: string[];
  flipped: boolean;
  highlightMap: Record<string, 'invalid' | 'valid' | 'coach_hint'>;
  arrows: {
    from: string;
    to: string;
    color: string;
    width: number;
  }[];
  lastMove: { from: string; to: string } | null;

  // Engine analysis state
  engineStatus: EngineStatus;
  engineError: string | null;
  evalCp: number;
  topLines: {
    moves: string[];
    evalCp: number;
    depth: number;
  }[];
  analysisDepth: number;
  evalHistory: {
    ply: number;
    evalCp: number;
    san: string;
    isBlunder: boolean;
    isBrilliant: boolean;
  }[];

  // Opening recognition state
  openingName: string | null;
  openingEco: string | null;
  openingDepth: number;

  // Cognitive state
  blindSpots: BlindSpot[];
  cognitiveTags: string[];

  // LLM / Coach state
  coachMessages: CoachMessage[];
  isStreaming: boolean;
  isOllamaReady: boolean;
  activeModel: string;
  coachMode: 'playing' | 'learning';

  // Bot / game mode
  gameMode: 'analysis' | 'playBot';
  botColor: 'w' | 'b';
  botDifficulty: number;
  isBotThinking: boolean;

  // Game result
  gameResult: StoredGame['result'] | null;
  gameEndReason: string;
  gameEnded: boolean;

  // Replay mode
  replayMode: boolean;
  replayMoves: string[];
  replayIndex: number;

  // User state
  currentUser: UserProfile | null;

  // Training puzzle state
  trainingMode: boolean;
  trainingPuzzle: { playedMove: string; bestMove: string; fenBefore: string } | null;
  trainingResult: 'idle' | 'correct' | 'wrong';
  trainingWrongMove: string | null;

  // Blunder analysis
  blunderAnalysis: 'idle' | 'analyzing' | 'done';
  blunderCount: number;
  analysisProgress: { current: number; total: number } | null;

  // Actions
  applyMove: (san: string) => void;
  enterTrainingMode: (puzzle: { playedMove: string; bestMove: string; fenBefore: string }) => void;
  exitTrainingMode: () => void;
  loadPuzzlePosition: (fen: string) => void;
  setTrainingResult: (result: 'idle' | 'correct' | 'wrong', wrongMove?: string) => void;
  setHighlights: (map: Record<string, 'invalid' | 'valid' | 'coach_hint'>) => void;
  setOpeningMatch: (openingName: string | null, openingEco: string | null, openingDepth: number) => void;
  clearOpeningMatch: () => void;
  setArrows: (arrows: {
    from: string;
    to: string;
    color: string;
    width: number;
  }[]) => void;
  clearHighlights: () => void;
  clearArrows: () => void;
  setEngineResult: (result: EngineResult) => void;
  recordEvalSnapshot: () => void;
  setEngineStatus: (status: EngineStatus) => void;
  setEngineError: (error: string | null) => void;
  setBlindSpots: (spots: BlindSpot[]) => void;
  setCognitiveTags: (tags: string[]) => void;

  // LLM / Coach actions
  appendCoachToken: (token: string) => void;
  finalizeCoachMessage: () => void;
  setIsStreaming: (v: boolean) => void;
  setOllamaReady: (v: boolean) => void;
  switchModel: (model: string) => void;
  setCoachMode: (mode: 'playing' | 'learning') => void;
  clearCoachMessages: () => void;
  resetGame: () => void;
  undoMove: () => void;
  setFlipped: (v: boolean) => void;
  setCurrentUser: (user: UserProfile | null) => void;
  setGameMode: (mode: 'analysis' | 'playBot') => void;
  setBotColor: (color: 'w' | 'b') => void;
  setBotDifficulty: (d: number) => void;
  setIsBotThinking: (v: boolean) => void;
  setGameResult: (result: StoredGame['result'] | null, reason: string) => void;
  setReplayMode: (moves: string[], pgn: string) => void;
  exitReplayMode: () => void;
  replayStep: (direction: 1 | -1) => void;
  saveCurrentGame: () => void;
  triggerBlunderAnalysis: () => void;
  setBlunderAnalysis: (status: 'idle' | 'analyzing' | 'done', count?: number) => void;
}

export const useAppStore = create<AppStore>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      pgn: '',
      moveHistory: [],
      flipped: false,
      highlightMap: {},
      arrows: [],
      lastMove: null,
      engineStatus: 'idle' as const,
      engineError: null,
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
      openingName: null,
      openingEco: null,
      openingDepth: 0,
      blindSpots: [],
      cognitiveTags: [],
      coachMessages: [],
      isStreaming: false,
      isOllamaReady: false,
      activeModel: 'llama3.2:1b',
      coachMode: 'playing' as const,
      gameMode: 'analysis' as const,
      botColor: 'b' as const,
      botDifficulty: 3,
      isBotThinking: false,
      gameResult: null,
      gameEndReason: '',
      gameEnded: false,
      replayMode: false,
      replayMoves: [],
      replayIndex: 0,
      currentUser: null,

      trainingMode: false,
      trainingPuzzle: null,
      trainingResult: 'idle' as const,
      trainingWrongMove: null,

      blunderAnalysis: 'idle' as const,
      blunderCount: 0,
      analysisProgress: null,

      applyMove: (san: string) => {
        const state = get();
        if (state.trainingMode && state.trainingPuzzle) {
          const puzzle = state.trainingPuzzle;
          const chess = new Chess(puzzle.fenBefore);
          try {
            const move = chess.move(san);
            if (move) {
              const bmChess = new Chess(puzzle.fenBefore);
              const bestUci = puzzle.bestMove;
              const bm = bmChess.move({
                from: bestUci.slice(0, 2) as any,
                to: bestUci.slice(2, 4) as any,
                promotion: bestUci.length > 4 ? bestUci[4] as any : undefined,
              });
              if (bm && move.san === bm.san) {
                set({
                  fen: chess.fen(),
                  lastMove: { from: move.from, to: move.to },
                  trainingResult: 'correct',
                  arrows: [],
                  highlightMap: {},
                });
              } else {
                set({
                  fen: puzzle.fenBefore,
                  trainingResult: 'wrong',
                  trainingWrongMove: san,
                  lastMove: null,
                  arrows: [],
                  highlightMap: {},
                });
              }
            }
          } catch {}
          return;
        }

        try {
          const chess = new Chess(get().fen);
          const move = chess.move(san);

          if (move) {
            const newFen = chess.fen();
            const newPgn = chess.pgn();
            const newHistory = [...get().moveHistory, san];
            const update: Partial<AppStore> = {
              fen: newFen,
              pgn: newPgn,
              moveHistory: newHistory,
              highlightMap: {},
              arrows: [],
              lastMove: { from: move.from, to: move.to },
            };

            const { result, reason } = detectGameResult(newFen);
            if (result) {
              update.gameResult = result;
              update.gameEndReason = reason;
              update.gameEnded = true;
            }

            set(update);

            if (result) {
              const storedGame: StoredGame = {
                id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
                date: new Date().toISOString(),
                result,
                endReason: reason,
                pgn: newPgn,
                moveCount: newHistory.length,
                opponentDifficulty: get().gameMode === 'playBot' ? get().botDifficulty : null,
              };
              saveGameLocally(storedGame);
              setTimeout(() => get().triggerBlunderAnalysis(), 500);
            }
          }
        } catch (e) {
          console.warn('applyMove error:', e);
        }
      },

      enterTrainingMode: (puzzle: { playedMove: string; bestMove: string; fenBefore: string }) => {
        set({
          trainingMode: true,
          trainingPuzzle: puzzle,
          trainingResult: 'idle',
          trainingWrongMove: null,
        });
      },

      exitTrainingMode: () => {
        set({
          trainingMode: false,
          trainingPuzzle: null,
          trainingResult: 'idle',
          trainingWrongMove: null,
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          pgn: '',
          moveHistory: [],
          highlightMap: {},
          arrows: [],
          lastMove: null,
        });
      },

      loadPuzzlePosition: (fen: string) => {
        set({
          fen,
          pgn: '',
          moveHistory: [],
          highlightMap: {},
          arrows: [],
          lastMove: null,
          gameEnded: false,
          gameResult: null,
          gameEndReason: '',
        });
      },

      setTrainingResult: (result: 'idle' | 'correct' | 'wrong', wrongMove?: string) => {
        set({ trainingResult: result, trainingWrongMove: wrongMove ?? null });
      },

      setHighlights: (map: Record<string, 'invalid' | 'valid' | 'coach_hint'>) => {
        set({ highlightMap: map });
      },

      setOpeningMatch: (openingName: string | null, openingEco: string | null, openingDepth: number) => {
        set({ openingName, openingEco, openingDepth });
      },

      clearOpeningMatch: () => {
        set({ openingName: null, openingEco: null, openingDepth: 0 });
      },

      setArrows: (arrows: {
        from: string;
        to: string;
        color: string;
        width: number;
      }[]) => {
        set({ arrows });
      },

      clearHighlights: () => {
        set({ highlightMap: {} });
      },

      clearArrows: () => {
        set({ arrows: [] });
      },

      setEngineResult: (result: EngineResult) => {
        const prev = get();
        const ply = prev.moveHistory.length;
        const history = prev.evalHistory;
        let newHistory = history;
        if (ply > 0 && result.topLines.length > 0 && (history.length === 0 || history[history.length - 1].ply !== ply)) {
          const lastSan = prev.moveHistory[ply - 1] || '';
          const prevEval = history.length > 0 ? history[history.length - 1].evalCp : 0;
          const swing = Math.abs(result.evalCp - prevEval);
          newHistory = [
            ...history,
            { ply, evalCp: result.evalCp, san: lastSan, isBlunder: swing >= 200, isBrilliant: swing >= 200 && result.evalCp > prevEval },
          ];
        }
        set({
          evalCp: result.evalCp,
          topLines: result.topLines,
          analysisDepth: result.analysisDepth,
          evalHistory: result.evalHistory.length > 0 ? result.evalHistory : newHistory,
        });
      },

      recordEvalSnapshot: () => {
        const state = get();
        if (!state.evalCp && state.evalCp !== 0) return;
        const ply = state.moveHistory.length;
        if (ply === 0) return;
        const lastSan = state.moveHistory[ply - 1] || '';
        const history = state.evalHistory;
        if (history.length > 0 && history[history.length - 1].ply === ply) return;
        const prevEval = history.length > 0 ? history[history.length - 1].evalCp : 0;
        const swing = Math.abs(state.evalCp - prevEval);
        set({
          evalHistory: [
            ...history,
            { ply, evalCp: state.evalCp, san: lastSan, isBlunder: swing >= 200, isBrilliant: swing >= 200 && state.evalCp > prevEval },
          ],
        });
      },
      setEngineStatus: (status: AppStore['engineStatus']) => {
        set({ engineStatus: status });
      },
      setEngineError: (error: string | null) => {
        set({ engineError: error });
      },
      setBlindSpots: (spots: BlindSpot[]) => {
        set({ blindSpots: spots });
      },
      setCognitiveTags: (tags: string[]) => {
        set({ cognitiveTags: tags });
      },

      appendCoachToken: (token: string) => {
        const msgs = get().coachMessages;
        if (msgs.length === 0 || msgs[msgs.length - 1].role !== 'assistant') {
          set({
            coachMessages: [
              ...msgs,
              { role: 'assistant', content: token, timestamp: Date.now() },
            ],
          });
        } else {
          const updated = [...msgs];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: updated[updated.length - 1].content + token,
          };
          set({ coachMessages: updated });
        }
      },

      finalizeCoachMessage: () => {
        const msgs = get().coachMessages;
        if (msgs.length > 0) {
          const updated = [...msgs];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            timestamp: Date.now(),
          };
          set({ coachMessages: updated });
        }
      },

      setIsStreaming: (v: boolean) => {
        set({ isStreaming: v });
      },

      setOllamaReady: (v: boolean) => {
        set({ isOllamaReady: v });
      },

      switchModel: (model: string) => {
        set({ activeModel: model });
      },

      setCoachMode: (mode: 'playing' | 'learning') => {
        set({ coachMode: mode });
      },

      clearCoachMessages: () => {
        set({ coachMessages: [] });
      },

      setFlipped: (v: boolean) => {
        set({ flipped: v });
      },

      setCurrentUser: (user: UserProfile | null) => {
        set({ currentUser: user });
      },

      setGameMode: (mode: 'analysis' | 'playBot') => {
        set({ gameMode: mode });
      },

      setBotColor: (color: 'w' | 'b') => {
        set({ botColor: color });
      },

      setBotDifficulty: (d: number) => {
        set({ botDifficulty: Math.max(1, Math.min(5, d)) });
      },

      setIsBotThinking: (v: boolean) => {
        set({ isBotThinking: v });
      },

      setGameResult: (result: StoredGame['result'] | null, reason: string) => {
        set({ gameResult: result, gameEndReason: reason, gameEnded: result !== null });
      },

      setReplayMode: (moves: string[], pgn: string) => {
        const chess = new Chess();
        chess.loadPgn(pgn);
        const validMoves = moves.length > 0 ? moves : chess.history();
        set({
          replayMode: true,
          replayMoves: validMoves,
          replayIndex: 0,
          fen: chess.fen(),
          pgn,
          moveHistory: [],
          lastMove: null,
          gameEnded: false,
          gameResult: null,
          gameEndReason: '',
        });
      },

      exitReplayMode: () => {
        set({
          replayMode: false,
          replayMoves: [],
          replayIndex: 0,
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          pgn: '',
          moveHistory: [],
          lastMove: null,
          gameEnded: false,
          gameResult: null,
          gameEndReason: '',
          arrows: [],
          highlightMap: {},
        });
      },

      replayStep: (direction: 1 | -1) => {
        const { replayMoves, replayIndex } = get();
        const newIndex = replayIndex + direction;
        if (newIndex < 0 || newIndex > replayMoves.length) return;
        const chess = new Chess();
        for (let i = 0; i < newIndex; i++) {
          chess.move(replayMoves[i]);
        }
        const lastSan = newIndex > 0 ? replayMoves[newIndex - 1] : null;
        const lastMoveObj = lastSan ? chess.history({ verbose: true }).pop() : null;
        set({
          replayIndex: newIndex,
          fen: chess.fen(),
          pgn: chess.pgn(),
          moveHistory: replayMoves.slice(0, newIndex),
          lastMove: lastMoveObj ? { from: lastMoveObj.from, to: lastMoveObj.to } : null,
        });
      },

      saveCurrentGame: () => {
        try {
          const { pgn, moveHistory, gameMode, botDifficulty } = get();
          if (!pgn || moveHistory.length === 0) return;
          const chess = new Chess(get().fen);
          let result: StoredGame['result'];
          let reason: string;
          if (chess.isCheckmate()) {
            result = chess.turn() === 'w' ? '0-1' : '1-0';
            reason = 'Checkmate';
          } else {
            result = '1/2-1/2';
            reason = 'Draw';
          }
          const storedGame: StoredGame = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
            date: new Date().toISOString(),
            result,
            endReason: reason,
            pgn,
            moveCount: moveHistory.length,
            opponentDifficulty: gameMode === 'playBot' ? botDifficulty : null,
          };
          saveGameLocally(storedGame);
        } catch (e) {
          console.warn('saveCurrentGame error:', e);
        }
      },

      triggerBlunderAnalysis: () => {
        const { pgn, gameResult } = get();
        if (!pgn || !gameResult) return;
        const gameId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        set({ blunderAnalysis: 'analyzing', blunderCount: 0, analysisProgress: { current: 0, total: 0 } });
        analyzeStoredGame(pgn, gameId, (progress) => {
          if (progress.phase === 'done') {
            set({ blunderAnalysis: 'done', analysisProgress: null });
          } else {
            set({ analysisProgress: { current: progress.current, total: progress.total } });
          }
        }).catch(() => {
          set({ blunderAnalysis: 'idle', analysisProgress: null });
        });
      },

      setBlunderAnalysis: (status, count) => {
        set({ blunderAnalysis: status, blunderCount: count ?? get().blunderCount });
      },

      resetGame: () => {
        set({
          fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          pgn: '',
          moveHistory: [],
          highlightMap: {},
          arrows: [],
          lastMove: null,
          evalCp: 0,
          topLines: [],
          analysisDepth: 0,
          evalHistory: [],
          openingName: null,
          openingEco: null,
          openingDepth: 0,
          blindSpots: [],
          cognitiveTags: [],
          isBotThinking: false,
          gameResult: null,
          gameEndReason: '',
          gameEnded: false,
          replayMode: false,
          replayMoves: [],
          replayIndex: 0,
          trainingMode: false,
          trainingPuzzle: null,
          trainingResult: 'idle',
          trainingWrongMove: null,
          blunderAnalysis: 'idle',
          blunderCount: 0,
          analysisProgress: null,
        });
      },

      undoMove: () => {
        const chess = new Chess(get().fen);
        const move = chess.undo();
        if (move) {
          const history = get().moveHistory;
          set({
            fen: chess.fen(),
            pgn: chess.pgn(),
            moveHistory: history.slice(0, -1),
            highlightMap: {},
            arrows: [],
          });
        }
      },
    }))
  )
);
