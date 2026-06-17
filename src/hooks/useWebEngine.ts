import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import { parseUCILine } from '../workers/uciparser';

const MAX_PV_LINES = 3;
const ANALYSIS_TIME = 3000;

interface AnalysisState {
  lines: Map<number, { moves: string[]; evalCp: number; depth: number }>;
  bestDepth: number;
}

export function useWebEngine() {
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  const workerRef = useRef<Worker | null>(null);
  const stateRef = useRef<AnalysisState>({ lines: new Map(), bestDepth: 0 });
  const readyRef = useRef(false);
  const pendingFenRef = useRef<string | null>(null);

  const fen = useAppStore((s) => s.fen);

  useEffect(() => {
    if (isTauri) return;
    if (typeof Worker === 'undefined') {
      useAppStore.getState().setEngineStatus('unavailable');
      useAppStore.getState().setEngineError('Web Workers not supported');
      return;
    }

    try {
      const worker = new Worker('/stockfish/stockfish-18-lite-single.js');
      const st = stateRef.current;

      worker.onmessage = (e: MessageEvent) => {
        const line = String(e.data).trim();

        if (line === 'readyok') {
          readyRef.current = true;
          useAppStore.getState().setEngineStatus('idle');
          if (pendingFenRef.current) {
            const f = pendingFenRef.current;
            pendingFenRef.current = null;
            worker.postMessage(`position fen ${f}`);
            worker.postMessage(`go movetime ${ANALYSIS_TIME}`);
            useAppStore.getState().setEngineStatus('analyzing');
          }
          return;
        }

        if (line.startsWith('bestmove')) {
          useAppStore.getState().setEngineStatus('idle');
          return;
        }

        if (line.startsWith('info string') || line.startsWith('option') || line.startsWith('id')) {
          return;
        }

        if (!line.startsWith('info')) return;

        const info = parseUCILine(line);
        if (!info || !info.score || !info.pv || info.pv.length === 0) return;

        const multipv = info.multipv || 1;
        if (multipv > MAX_PV_LINES) return;

        const evalCp = info.score.type === 'cp'
          ? info.score.value
          : info.score.type === 'mate'
            ? info.score.value > 0 ? 30000 : -30000
            : 0;

        if (info.depth > (st.lines.get(multipv)?.depth ?? -1)) {
          st.lines.set(multipv, {
            moves: info.pv.slice(0, 5),
            evalCp,
            depth: info.depth,
          });
        }

        if (info.depth > st.bestDepth) {
          st.bestDepth = info.depth;
        }

        useAppStore.getState().setEngineResult({
          evalCp: st.lines.get(1)?.evalCp ?? 0,
          topLines: Array.from(st.lines.values()),
          analysisDepth: st.bestDepth,
          evalHistory: [],
        });
      };

      worker.onerror = (err) => {
        console.error('[webStockfish] Worker error:', err);
        useAppStore.getState().setEngineStatus('error');
        useAppStore.getState().setEngineError(String(err));
      };

      worker.postMessage('uci');
      worker.postMessage('isready');

      workerRef.current = worker;
      useAppStore.getState().setEngineStatus('loading');
    } catch (err) {
      console.error('[webStockfish] init failed:', err);
      useAppStore.getState().setEngineStatus('unavailable');
      useAppStore.getState().setEngineError(String(err));
    }

    return () => {
      readyRef.current = false;
      workerRef.current?.postMessage('quit');
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isTauri) return;
    const worker = workerRef.current;
    if (!worker) return;

    if (!readyRef.current) {
      pendingFenRef.current = fen;
      return;
    }

    const st = stateRef.current;
    st.lines.clear();
    st.bestDepth = 0;

    useAppStore.getState().setEngineStatus('analyzing');
    useAppStore.getState().setEngineResult({
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
    });

    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go movetime ${ANALYSIS_TIME}`);
  }, [fen]);

  return null;
}
