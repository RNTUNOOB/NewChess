// Blueprint patterns: standalone squares, castling, algebraic moves
const SQ = /[a-h][1-8]/;
const SQ_CAPTURE = new RegExp(`^${SQ.source}$`);
const CASTLE = /O-O(?:-O)?[+#]?/;
const MOVE = new RegExp(
  `[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?`
);
const TOKEN = new RegExp(
  `(${CASTLE.source})|(${MOVE.source})`,
  'gi'
);

export interface CoordSegment {
  text: string;
  isCoord: boolean;
  squares: string[];
}

export interface AnnotatedSpan {
  key: number;
  segment: CoordSegment;
}

function extractSquaresFromMatch(matched: string): string[] {
  const t = matched.trim();
  if (CASTLE.test(t)) return [];
  const hits = t.toLowerCase().match(/[a-h][1-8]/g);
  return hits ?? [];
}

export function parseCoords(text: string): CoordSegment[] {
  const segments: CoordSegment[] = [];
  const words = text.split(/(\s+)/);

  for (const word of words) {
    if (word.trim().length === 0) {
      segments.push({ text: word, isCoord: false, squares: [] });
      continue;
    }

    const re = new RegExp(TOKEN.source, 'gi');
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = re.exec(word)) !== null) {
      if (match.index > lastIndex) {
        segments.push({
          text: word.slice(lastIndex, match.index),
          isCoord: false,
          squares: [],
        });
      }

      const matched = match[0];
      segments.push({
        text: matched,
        isCoord: true,
        squares: extractSquaresFromMatch(matched),
      });

      lastIndex = re.lastIndex;
    }

    if (lastIndex < word.length) {
      segments.push({
        text: word.slice(lastIndex),
        isCoord: false,
        squares: [],
      });
    }
  }

  return segments;
}

export function annotateText(text: string): AnnotatedSpan[] {
  return parseCoords(text).map((segment, i) => ({ key: i, segment }));
}

// Re-export for use in other modules
export { SQ as SQUARE_RE };
