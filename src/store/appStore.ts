import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { Chess } from 'chess.js';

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

  // Actions
  applyMove: (san: string) => void;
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
  clearCoachMessages: () => void;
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
      activeModel: 'qwen3:14b',

      applyMove: (san: string) => {
        const chess = new Chess(get().fen);
        const move = chess.move(san);

        if (move) {
          set({
            fen: chess.fen(),
            pgn: chess.pgn(),
            moveHistory: [...get().moveHistory, san],
            highlightMap: {},
            arrows: [],
            lastMove: { from: move.from, to: move.to },
          });
        }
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
        set({
          evalCp: result.evalCp,
          topLines: result.topLines,
          analysisDepth: result.analysisDepth,
          evalHistory: result.evalHistory,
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

      clearCoachMessages: () => {
        set({ coachMessages: [] });
      },
    }))
  )
);
