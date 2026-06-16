import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import { analyzePosition, onStockfishOutput } from '../workers/stockfishWorker';

export function useEngineWorker() {
  const { fen, setEngineResult } = useAppStore(
    (s) => ({
      fen: s.fen,
      setEngineResult: s.setEngineResult,
    }),
    shallow
  );

  // Initialize Stockfish worker on component mount
  useEffect(() => {
    analyzePosition(fen);
    onStockfishOutput();
  }, [fen]);

  // Re-analyze whenever FEN changes
  useEffect(() => {
    analyzePosition(fen);
  }, [fen]);

  return null;
}
