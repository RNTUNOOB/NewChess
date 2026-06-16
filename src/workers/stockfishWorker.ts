import { Command } from '@tauri-apps/api/process';

// Path to the Stockfish binary (this should be set in tauri.conf.json)
const STOCKFISH_PATH = 'binaries/stockfish';

// Initialize Stockfish process
let stockfishProcess: Command | null = null;

// Initialize Stockfish with UCI and set options
export async function initStockfish(): Promise<void> {
  stockfishProcess = await Command.create(STOCKFISH_PATH, ['uci']);
  await stockfishProcess.stdout().then((data) => {
    console.log('Stockfish UCI output:', data);
  });

  // Set MultiPV to 3
  await stockfishProcess.write('setoption name MultiPV value 3\n');
  await stockfishProcess.write('isready\n');
}

// Send position and analyze command to Stockfish
export async function analyzePosition(fen: string, depth: number = 20): Promise<void> {
  if (!stockfishProcess) {
    await initStockfish();
  }

  await stockfishProcess.write(`position fen ${fen}\n`);
  await stockfishProcess.write(`go depth ${depth} multipv 3\n`);
}

// Handle Stockfish output and parse UCI info lines
export async function onStockfishOutput(): Promise<void> {
  if (!stockfishProcess) {
    await initStockfish();
  }

  const reader = stockfishProcess.stdout();
  for await (const line of reader) {
    const infoMatch = line.match(/info depth (\d+) seldepth (\d+) multipv (\d+) score cp (-?\d+) pv (.+)/);
    if (infoMatch) {
      const [_, depth, seldepth, multipv, score, pv] = infoMatch;
      const evalCp = parseInt(score, 10);
      const pvMoves = pv.split(' ').slice(0, 5); // Take first 5 moves of the PV

      // Store the result in the Zustand store
      useAppStore.getState().setEngineResult({
        evalCp,
        topLines: [
          {
            moves: pvMoves,
            evalCp,
            depth: parseInt(depth, 10),
          },
        ],
        analysisDepth: parseInt(depth, 10),
        evalHistory: [
          {
            ply: parseInt(multipv, 10),
            evalCp,
            san: pvMoves[0],
            isBlunder: false,
            isBrilliant: false,
          },
        ],
      });
    }
  }
}
