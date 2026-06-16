import { useAppStore } from '../store/appStore';
import { parseUCILine } from './uciparser';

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

let isInitialized = false;
let stockfishPath = '';
const MAX_PV_LINES = 3;

export async function initStockfish(stockfishPathOverride?: string): Promise<void> {
  if (isInitialized) {
    return;
  }

  try {
    // Try to use Tauri invoke if available
    const invoke = (window as any).__TAURI__?.invoke;
    if (invoke) {
      stockfishPath = stockfishPathOverride || (await invoke('get_stockfish_path'));
    } else {
      console.warn('Tauri not available; running in dev mode without engine');
      stockfishPath = '';
    }
    isInitialized = true;
  } catch (error) {
    console.warn('Engine initialization skipped (dev mode):', error);
    isInitialized = true; // Still mark as initialized to avoid repeated attempts
  }
}

export async function analyzePosition(fen: string, depth: number = 20): Promise<void> {
  if (!isInitialized) {
    await initStockfish();
  }

  if (!stockfishPath) {
    useAppStore.getState().setEngineResult({
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
    });
    return;
  }

  try {
    const invoke = (window as any).__TAURI__?.invoke;
    if (!invoke) {
      useAppStore.getState().setEngineResult({
        evalCp: 0,
        topLines: [],
        analysisDepth: 0,
        evalHistory: [],
      });
      return;
    }

    const response = await invoke('analyze_position', { fen, depth });
    const lines = response.split(/\r?\n/);
    const topLines = new Map<number, { moves: string[]; evalCp: number; depth: number }>();
    let maxDepth = 0;
    const evalHistory: EngineResult['evalHistory'] = [];

    for (const line of lines) {
      const info = parseUCILine(line);
      if (!info || !info.score || !info.pv) continue;

      const multipv = info.multipv || 1;
      if (multipv > MAX_PV_LINES) continue;

      const evalCp = info.score.type === 'cp'
        ? info.score.value
        : info.score.type === 'mate'
        ? info.score.value > 0
          ? 30000
          : -30000
        : 0;

      topLines.set(multipv, {
        moves: info.pv.slice(0, 5),
        evalCp,
        depth: info.depth,
      });

      if (info.depth > maxDepth) {
        maxDepth = info.depth;
      }

      if (multipv === 1) {
        evalHistory.push({
          ply: info.pv.length,
          evalCp,
          san: info.pv.join(' '),
          isBlunder: false,
          isBrilliant: false,
        });
      }
    }

    useAppStore.getState().setEngineResult({
      evalCp: topLines.get(1)?.evalCp ?? 0,
      topLines: Array.from(topLines.values()).slice(0, MAX_PV_LINES),
      analysisDepth: maxDepth,
      evalHistory,
    });
  } catch (error) {
    console.warn('Engine analysis skipped:', error);
    useAppStore.getState().setEngineResult({
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
    });
  }
}

export async function terminateStockfish(): Promise<void> {
  isInitialized = false;
}
