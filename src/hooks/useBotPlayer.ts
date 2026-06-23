import { useEffect, useRef } from 'react';
import { Chess } from 'chess.js';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';

function uciToSan(fen: string, uci: string): string | null {
  const chess = new Chess(fen);
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length === 5 ? uci[4] : undefined;
  try {
    const move = chess.move({ from: from as any, to: to as any, promotion });
    return move ? move.san : null;
  } catch {
    return null;
  }
}

function getRandomLegalMove(fen: string): string | null {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: false });
    if (moves.length === 0) return null;
    return moves[Math.floor(Math.random() * moves.length)];
  } catch {
    return null;
  }
}

const DIFFICULTY_CONFIG = [
  { bestMoveChance: 0.4, thinkTimeMs: 800 },
  { bestMoveChance: 0.6, thinkTimeMs: 1200 },
  { bestMoveChance: 0.8, thinkTimeMs: 1800 },
  { bestMoveChance: 0.95, thinkTimeMs: 2500 },
  { bestMoveChance: 1.0, thinkTimeMs: 3500 },
];

export function useBotPlayer() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMoveCount = useRef(-1);
  const prevGameMode = useRef<'analysis' | 'playBot'>('analysis');

  const {
    gameMode,
    botColor,
    botDifficulty,
    fen,
    moveHistory,
    applyMove,
    setIsBotThinking,
  } = useAppStore(
    (s) => ({
      gameMode: s.gameMode,
      botColor: s.botColor,
      botDifficulty: s.botDifficulty,
      fen: s.fen,
      moveHistory: s.moveHistory,
      applyMove: s.applyMove,
      setIsBotThinking: s.setIsBotThinking,
    }),
    shallow
  );

  useEffect(() => {
    if (gameMode !== 'playBot') {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (useAppStore.getState().isBotThinking) setIsBotThinking(false);
      return;
    }

    const chess = new Chess(fen);
    if (chess.isGameOver()) {
      setIsBotThinking(false);
      return;
    }

    const turn = chess.turn();
    if (turn !== botColor) {
      setIsBotThinking(false);
      return;
    }

    if (useAppStore.getState().isBotThinking) return;

    if (prevGameMode.current !== 'playBot') {
      prevGameMode.current = 'playBot';
      lastMoveCount.current = -1;
    }

    if (moveHistory.length === lastMoveCount.current) return;
    lastMoveCount.current = moveHistory.length;

    setIsBotThinking(true);

    const config = DIFFICULTY_CONFIG[botDifficulty - 1] || DIFFICULTY_CONFIG[2];

    timerRef.current = setTimeout(() => {
      timerRef.current = null;

      const state = useAppStore.getState();
      const currentTopLines = state.topLines;
      const currentFen = state.fen;

      let selectedSan: string | null = null;
      const bestUci = currentTopLines[0]?.moves[0];

      if (bestUci) {
        const bestSan = uciToSan(currentFen, bestUci);
        if (bestSan) {
          const roll = Math.random();
          if (roll < config.bestMoveChance) {
            selectedSan = bestSan;
          } else if (currentTopLines.length > 1) {
            const altIdx = 1 + Math.floor(Math.random() * (currentTopLines.length - 1));
            const altUci = currentTopLines[altIdx]?.moves[0];
            if (altUci) {
              selectedSan = uciToSan(currentFen, altUci);
            }
          }
        }
      }

      if (!selectedSan) {
        selectedSan = getRandomLegalMove(currentFen);
      }

      if (selectedSan) {
        try {
          applyMove(selectedSan);
        } catch (e) {
          console.warn('Bot move failed:', e);
        }
      }

      setIsBotThinking(false);
    }, config.thinkTimeMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameMode, botColor, fen, moveHistory.length]);

  return null;
}
