import { useEffect, useCallback } from 'react';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';
import { initStockfish, analyzePosition, terminateStockfish } from '../workers/stockfishWorker';

export function useEngineWorker() {
  const { fen } = useAppStore(
    (s) => ({
      fen: s.fen,
    }),
    shallow
  );

  // Initialize Stockfish worker on component mount
  useEffect(() => {
    const setup = async () => {
      try {
        await initStockfish();
      } catch (error) {
        console.error('Failed to initialize engine worker:', error);
      }
    };
    setup();

    // Cleanup on unmount
    return () => {
      terminateStockfish().catch(console.error);
    };
  }, []);

  // Re-analyze whenever FEN changes
  useEffect(() => {
    analyzePosition(fen).catch(console.error);
  }, [fen]);

  return null;
}
