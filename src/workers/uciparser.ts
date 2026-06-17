export function parseUCILine(line: string): {
  depth: number;
  seldepth: number;
  multipv: number;
  score: { type: 'cp' | 'mate'; value: number };
  pv: string[];
} | null {
  const cpMatch = line.match(/^info depth (\d+)(?: seldepth (\d+))?(?: multipv (\d+))? score cp (-?\d+).*? pv (.+)$/);
  if (cpMatch) {
    return {
      depth: parseInt(cpMatch[1], 10),
      seldepth: cpMatch[2] ? parseInt(cpMatch[2], 10) : 0,
      multipv: cpMatch[3] ? parseInt(cpMatch[3], 10) : 1,
      score: { type: 'cp', value: parseInt(cpMatch[4], 10) },
      pv: cpMatch[5].trim().split(/\s+/).slice(0, 5),
    };
  }

  const mateMatch = line.match(/^info depth (\d+)(?: seldepth (\d+))?(?: multipv (\d+))? score mate (-?\d+).*? pv (.+)$/);
  if (mateMatch) {
    return {
      depth: parseInt(mateMatch[1], 10),
      seldepth: mateMatch[2] ? parseInt(mateMatch[2], 10) : 0,
      multipv: mateMatch[3] ? parseInt(mateMatch[3], 10) : 1,
      score: { type: 'mate', value: parseInt(mateMatch[4], 10) },
      pv: mateMatch[5].trim().split(/\s+/).slice(0, 5),
    };
  }

  return null;
}
