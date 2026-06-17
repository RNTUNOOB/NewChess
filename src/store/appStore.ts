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
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
      openingName: null,
      openingEco: null,
      openingDepth: 0,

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
    }))
  )
);
