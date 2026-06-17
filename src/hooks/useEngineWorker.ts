import { useEffect } from 'react';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';
import { useWebEngine } from './useWebEngine';
import { initStockfish, analyzePosition, terminateStockfish } from '../workers/stockfishWorker';

export function useEngineWorker() {
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  // Always call hooks unconditionally
  useWebEngine();

  const { fen, engineStatus } = useAppStore(
    (s) => ({ fen: s.fen, engineStatus: s.engineStatus }),
    shallow
  );

  // In Tauri mode, also start the sidecar engine
  useEffect(() => {
    if (!isTauri) return;
    initStockfish();
    return () => { terminateStockfish(); };
  }, [isTauri]);

  useEffect(() => {
    if (!isTauri) return;
    if (engineStatus === 'ready' || engineStatus === 'analyzing') {
      analyzePosition(fen);
    }
  }, [fen, engineStatus, isTauri]);

  return null;
}
