export function parseUCILine(line: string): {
  depth: number;
  seldepth: number;
  multipv: number;
  score: { type: 'cp' | 'mate'; value: number };
  pv: string[];
} | null {
  const cpMatch = line.match(/info depth (\d+) seldepth (\d+) multipv (\d+) score cp (-?\d+) pv (.+)/);
  if (cpMatch) {
    const [_, depth, seldepth, multipv, score, pv] = cpMatch;
    return {
      depth: parseInt(depth, 10),
      seldepth: parseInt(seldepth, 10),
      multipv: parseInt(multipv, 10),
      score: { type: 'cp', value: parseInt(score, 10) },
      pv: pv.split(' ').slice(0, 5),
    };
  }

  const mateMatch = line.match(/info depth (\d+) seldepth (\d+) multipv (\d+) score mate (-?\d+) pv (.+)/);
  if (mateMatch) {
    const [_, depth, seldepth, multipv, score, pv] = mateMatch;
    return {
      depth: parseInt(depth, 10),
      seldepth: parseInt(seldepth, 10),
      multipv: parseInt(multipv, 10),
      score: { type: 'mate', value: parseInt(score, 10) },
      pv: pv.split(' ').slice(0, 5),
    };
  }

  return null;
}
