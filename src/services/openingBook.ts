export interface OpeningEntry {
  name: string;
  eco: string | null;
  moves: string[];
}

// ~50 most common chess openings
const BOOK: OpeningEntry[] = [
  { name: 'King\'s Pawn Opening', eco: 'B00', moves: ['e4'] },
  { name: 'Queen\'s Pawn Opening', eco: 'D00', moves: ['d4'] },
  { name: 'Italian Game', eco: 'C50', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] },
  { name: 'Italian Game: Two Knights Defense', eco: 'C55', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'] },
  { name: 'Ruy Lopez', eco: 'C60', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] },
  { name: 'Ruy Lopez: Morphy Defense', eco: 'C65', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'] },
  { name: 'Ruy Lopez: Closed', eco: 'C66', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'] },
  { name: 'Scotch Game', eco: 'C45', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'] },
  { name: 'King\'s Gambit', eco: 'C30', moves: ['e4', 'e5', 'f4'] },
  { name: 'Caro-Kann Defense', eco: 'B10', moves: ['e4', 'c6'] },
  { name: 'Caro-Kann: Advance', eco: 'B12', moves: ['e4', 'c6', 'd4', 'd5', 'e5'] },
  { name: 'Sicilian Defense', eco: 'B20', moves: ['e4', 'c5'] },
  { name: 'Sicilian: Open', eco: 'B33', moves: ['e4', 'c5', 'Nf3'] },
  { name: 'Sicilian: Najdorf', eco: 'B90', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'] },
  { name: 'Sicilian: Dragon', eco: 'B70', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'] },
  { name: 'French Defense', eco: 'C00', moves: ['e4', 'e6'] },
  { name: 'French: Advance', eco: 'C02', moves: ['e4', 'e6', 'd4', 'd5', 'e5'] },
  { name: 'French: Winawer', eco: 'C15', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4'] },
  { name: 'Pirc Defense', eco: 'B07', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'] },
  { name: 'Alekhine\'s Defense', eco: 'B02', moves: ['e4', 'Nf6'] },
  { name: 'Scandinavian Defense', eco: 'B01', moves: ['e4', 'd5'] },
  { name: 'Modern Defense', eco: 'B06', moves: ['e4', 'g6'] },
  { name: 'Queen\'s Gambit', eco: 'D06', moves: ['d4', 'd5', 'c4'] },
  { name: 'Queen\'s Gambit Declined', eco: 'D30', moves: ['d4', 'd5', 'c4', 'e6'] },
  { name: 'Queen\'s Gambit Accepted', eco: 'D20', moves: ['d4', 'd5', 'c4', 'dxc4'] },
  { name: 'Slav Defense', eco: 'D10', moves: ['d4', 'd5', 'c4', 'c6'] },
  { name: 'King\'s Indian Defense', eco: 'E60', moves: ['d4', 'Nf6', 'c4', 'g6'] },
  { name: 'King\'s Indian: Classical', eco: 'E90', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'] },
  { name: 'Grünfeld Defense', eco: 'D80', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'] },
  { name: 'Nimzo-Indian Defense', eco: 'E20', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'] },
  { name: 'Queen\'s Indian Defense', eco: 'E12', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6'] },
  { name: 'Bogo-Indian Defense', eco: 'E11', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'Bb4+'] },
  { name: 'Catalan Opening', eco: 'E01', moves: ['d4', 'Nf6', 'c4', 'e6', 'g3'] },
  { name: 'English Opening', eco: 'A10', moves: ['c4'] },
  { name: 'English: Symmetrical', eco: 'A30', moves: ['c4', 'c5'] },
  { name: 'English: King\'s English', eco: 'A20', moves: ['c4', 'e5'] },
  { name: 'Reti Opening', eco: 'A04', moves: ['Nf3'] },
  { name: 'King\'s Indian Attack', eco: 'A07', moves: ['Nf3', 'd5', 'g3'] },
  { name: 'Dutch Defense', eco: 'A80', moves: ['d4', 'f5'] },
  { name: 'Benoni Defense', eco: 'A56', moves: ['d4', 'Nf6', 'c4', 'c5'] },
  { name: 'Modern Benoni', eco: 'A60', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6'] },
  { name: 'Budapest Gambit', eco: 'A51', moves: ['d4', 'Nf6', 'c4', 'e5'] },
  { name: 'Albin Countergambit', eco: 'D08', moves: ['d4', 'd5', 'c4', 'e5'] },
  { name: 'London System', eco: 'D02', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'] },
  { name: 'Colle System', eco: 'D04', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'e3'] },
  { name: 'Stonewall Attack', eco: 'D00', moves: ['d4', 'd5', 'e3', 'Nf6', 'Bd3', 'c5', 'c3'] },
  { name: 'Bird\'s Opening', eco: 'A02', moves: ['f4'] },
  { name: 'Sokolsky Opening', eco: 'A00', moves: ['b4'] },
  { name: 'Giuoco Piano', eco: 'C50', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'] },
  { name: 'Four Knights Game', eco: 'C47', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6'] },
];

export function matchOpening(moves: string[]): { name: string; eco: string | null; depth: number } | null {
  const seq = moves.map((m) => m.toLowerCase());

  let best: { name: string; eco: string | null; depth: number } | null = null;

  for (const entry of BOOK) {
    const bookSeq = entry.moves.map((m) => m.toLowerCase());
    let matched = 0;
    for (let i = 0; i < Math.min(seq.length, bookSeq.length); i++) {
      if (seq[i] === bookSeq[i]) {
        matched++;
      } else {
        break;
      }
    }
    if (matched > 0 && matched >= bookSeq.length) {
      if (!best || matched > best.depth) {
        best = { name: entry.name, eco: entry.eco, depth: matched };
      }
    }
  }

  return best;
}
