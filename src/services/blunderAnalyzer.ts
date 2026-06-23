import { Chess } from 'chess.js';
import { parseUCILine } from '../workers/uciparser';
import type { BlunderRecord } from './blunderStorage';

const EVAL_TIME_MS = 1500;
const BLUNDER_THRESHOLD_CP = 200;

function scoreToCp(score: { type: 'cp' | 'mate'; value: number }): number {
  if (score.type === 'cp') return score.value;
  if (score.type === 'mate') return score.value > 0 ? 30000 : -30000;
  return 0;
}

interface EvalResult {
  evalCp: number;
  bestMove: string | null;
}

function createAnalyzerWorker(): Promise<Worker> {
  return new Promise((resolve, reject) => {
    try {
      const worker = new Worker('/stockfish/stockfish-18-lite-single.js');
      worker.onmessage = (e: MessageEvent) => {
        const line = String(e.data).trim();
        if (line === 'readyok') resolve(worker);
      };
      worker.onerror = () => reject(new Error('Stockfish worker failed to load'));
      worker.postMessage('uci');
      worker.postMessage('isready');
    } catch (err) {
      reject(err);
    }
  });
}

function evaluatePosition(worker: Worker, fen: string): Promise<EvalResult> {
  return new Promise((resolve) => {
    const onMessage = (e: MessageEvent) => {
      const line = String(e.data).trim();
      if (line.startsWith('bestmove')) {
        worker.removeEventListener('message', onMessage);
        return;
      }
      if (!line.startsWith('info')) return;
      const info = parseUCILine(line);
      if (!info || !info.score || !info.pv || info.pv.length === 0) return;
      resolve({
        evalCp: scoreToCp(info.score),
        bestMove: info.pv[0],
      });
    };
    worker.addEventListener('message', onMessage);
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go movetime ${EVAL_TIME_MS}`);
  });
}

export interface AnalysisProgress {
  current: number;
  total: number;
  phase: 'evaluating' | 'done';
}

export async function analyzeGameForBlunders(
  pgn: string,
  gameId: string,
  playerColor: 'w' | 'b',
  onProgress?: (progress: AnalysisProgress) => void
): Promise<BlunderRecord[]> {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const allMoves = chess.history({ verbose: true });
  if (allMoves.length === 0) return [];

  const blunders: BlunderRecord[] = [];
  const playerMoves = allMoves.filter((_, i) =>
    playerColor === 'w' ? i % 2 === 0 : i % 2 === 1
  );
  const totalToEval = playerMoves.length * 2;

  if (totalToEval === 0) return [];

  let worker: Worker | null = null;
  try {
    worker = await createAnalyzerWorker();
    const replay = new Chess();
    let evaluated = 0;

    for (let i = 0; i < allMoves.length; i++) {
      const isPlayerMove = playerColor === 'w' ? i % 2 === 0 : i % 2 === 1;

      if (isPlayerMove) {
        const fenBefore = replay.fen();
        onProgress?.({ current: evaluated, total: totalToEval, phase: 'evaluating' });
        const before = await evaluatePosition(worker, fenBefore);
        evaluated++;

        replay.move(allMoves[i].san);
        const fenAfter = replay.fen();

        onProgress?.({ current: evaluated, total: totalToEval, phase: 'evaluating' });
        const after = await evaluatePosition(worker, fenAfter);
        evaluated++;

        const drop = playerColor === 'w'
          ? before.evalCp - after.evalCp
          : after.evalCp - before.evalCp;

        if (drop > BLUNDER_THRESHOLD_CP) {
          blunders.push({
            id: `${gameId}-b${i}`,
            gameId,
            moveNumber: Math.floor(i / 2) + 1,
            fenBefore,
            fenAfter,
            playedMove: allMoves[i].san,
            bestMove: before.bestMove || '',
            evalBefore: before.evalCp,
            evalAfter: after.evalCp,
            evalDrop: Math.round(drop),
          });
        }
      } else {
        replay.move(allMoves[i].san);
      }
    }
  } finally {
    worker?.postMessage('quit');
    worker?.terminate();
  }

  onProgress?.({ current: totalToEval, total: totalToEval, phase: 'done' });
  return blunders;
}

export async function analyzeStoredGame(
  pgn: string,
  gameId: string,
  onProgress?: (progress: AnalysisProgress) => void
): Promise<BlunderRecord[]> {
  const { saveBlunders } = await import('./blunderStorage');
  const blunders = await analyzeGameForBlunders(pgn, gameId, 'w', onProgress);
  if (blunders.length > 0) saveBlunders(blunders);
  return blunders;
}
