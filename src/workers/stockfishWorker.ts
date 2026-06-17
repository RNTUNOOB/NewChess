import { Command, type Child } from '@tauri-apps/plugin-shell';
import { useAppStore } from '../store/appStore';
import { parseUCILine } from './uciparser';

let child: Child | null = null;
let engineAvailable = false;
let isRunning = false;
let currentFen = '';
let currentDepth = 20;
const MAX_PV_LINES = 3;

const latestInfo = new Map<number, { moves: string[]; evalCp: number; depth: number }>();
let bestDepth = 0;

export async function initStockfish(): Promise<void> {
  if (isRunning) return;
  isRunning = true;

  if (!('__TAURI_INTERNALS__' in window)) {
    console.warn('Tauri IPC not available; running in web mode without engine');
    useAppStore.getState().setEngineStatus('unavailable');
    useAppStore.getState().setEngineError('Tauri backend not available');
    isRunning = false;
    return;
  }

  try {
    useAppStore.getState().setEngineStatus('initializing');
    useAppStore.getState().setEngineError(null);

    const command = Command.sidecar('binaries/stockfish');

    command.stdout.on('data', (line: string) => {
      handleEngineLine(line.trim());
    });

    command.stderr.on('data', (line: string) => {
      console.warn('[stockfish stderr]', line.trim());
    });

    command.on('error', (error: string) => {
      console.error('[stockfish error]', error);
      useAppStore.getState().setEngineStatus('error');
      useAppStore.getState().setEngineError(error);
      engineAvailable = false;
      child = null;
    });

    command.on('close', (data) => {
      console.log('[stockfish closed] code=%s signal=%s', data.code, data.signal);
      engineAvailable = false;
      child = null;
      useAppStore.getState().setEngineStatus('unavailable');
    });

    child = await command.spawn();
    engineAvailable = true;

    await child.write('uci\n');
    await child.write('setoption name MultiPV value 3\n');
    await child.write('isready\n');

    useAppStore.getState().setEngineStatus('ready');

    // Analyze the current position from the store
    const storeFen = useAppStore.getState().fen;
    if (storeFen) {
      await analyzePosition(storeFen, currentDepth);
    }
  } catch (error) {
    console.error('[stockfish] init failed:', error);
    useAppStore.getState().setEngineStatus('unavailable');
    useAppStore.getState().setEngineError(String(error));
    engineAvailable = false;
    isRunning = false;
  }
}

export async function analyzePosition(fen: string, depth: number = 20): Promise<void> {
  currentFen = fen;
  currentDepth = depth;

  if (!engineAvailable || !child) {
    useAppStore.getState().setEngineStatus('unavailable');
    return;
  }

  try {
    latestInfo.clear();
    bestDepth = 0;

    useAppStore.getState().setEngineStatus('analyzing');
    useAppStore.getState().setEngineResult({
      evalCp: 0,
      topLines: [],
      analysisDepth: 0,
      evalHistory: [],
    });

    await child.write(`position fen ${fen}\n`);
    await child.write(`go depth ${depth}\n`);
  } catch (error) {
    console.error('[stockfish] analyze failed:', error);
    useAppStore.getState().setEngineError(String(error));
    useAppStore.getState().setEngineStatus('error');
  }
}

function handleEngineLine(line: string): void {
  if (line.startsWith('bestmove')) {
    useAppStore.getState().setEngineStatus('ready');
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

  if (info.depth > (latestInfo.get(multipv)?.depth ?? -1)) {
    latestInfo.set(multipv, {
      moves: info.pv.slice(0, 5),
      evalCp,
      depth: info.depth,
    });
  }

  if (info.depth > bestDepth) {
    bestDepth = info.depth;
  }

  useAppStore.getState().setEngineResult({
    evalCp: latestInfo.get(1)?.evalCp ?? 0,
    topLines: Array.from(latestInfo.values()),
    analysisDepth: bestDepth,
    evalHistory: [],
  });
}

export async function terminateStockfish(): Promise<void> {
  if (child) {
    try {
      await child.write('quit\n');
      await child.kill();
    } catch {}
  }
  child = null;
  engineAvailable = false;
  isRunning = false;
  latestInfo.clear();
  bestDepth = 0;
  useAppStore.getState().setEngineStatus('idle');
}
