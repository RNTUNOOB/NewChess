export function parseUCILine(line: string): {
  depth: number;
  seldepth: number;
  multipv: number;
  score: number;
  pv: string[];
} | null {
  const infoMatch = line.match(/info depth (\d+) seldepth (\d+) multipv (\d+) score cp (-?\d+) pv (.+)/);
  if (infoMatch) {
    const [_, depth, seldepth, multipv, score, pv] = infoMatch;
    return {
      depth: parseInt(depth, 10),
      seldepth: parseInt(seldepth, 10),
      multipv: parseInt(multipv, 10),
      score: parseInt(score, 10),
      pv: pv.split(' ').slice(0, 5), // Take first 5 moves of the PV
    };
  }
  return null;
}
