import { Chess } from 'chess.js';

export interface StoredGame {
  id: string;
  date: string;
  result: '1-0' | '0-1' | '1/2-1/2';
  endReason: string;
  pgn: string;
  moveCount: number;
  opponentDifficulty: number | null;
}

const STORAGE_KEY = 'chess_trainer_games';
const MAX_GAMES = 100;

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function loadGames(): StoredGame[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StoredGame[];
  } catch {
    return [];
  }
}

export function saveGameLocally(game: StoredGame): void {
  try {
    const games = loadGames();
    games.unshift(game);
    const trimmed = games.slice(0, MAX_GAMES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.warn('Failed to save game to localStorage:', e);
  }
}

export function deleteGame(id: string): void {
  try {
    const games = loadGames().filter((g) => g.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
  } catch (e) {
    console.warn('Failed to delete game from localStorage:', e);
  }
}

export function getStats() {
  const games = loadGames();
  const wins = games.filter((g) => g.result === '1-0').length;
  const losses = games.filter((g) => g.result === '0-1').length;
  const draws = games.filter((g) => g.result === '1/2-1/2').length;
  return { total: games.length, wins, losses, draws, winRate: games.length > 0 ? Math.round((wins / games.length) * 100) : 0 };
}

export function detectGameResult(fen: string): {
  result: StoredGame['result'] | null;
  reason: string;
} {
  try {
    const chess = new Chess(fen);

    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? '0-1' : '1-0';
      return { result: winner as StoredGame['result'], reason: 'Checkmate' };
    }
    if (chess.isStalemate()) {
      return { result: '1/2-1/2', reason: 'Stalemate' };
    }
    if (chess.isDraw()) {
      return { result: '1/2-1/2', reason: 'Draw' };
    }
    if (chess.isThreefoldRepetition()) {
      return { result: '1/2-1/2', reason: 'Threefold Repetition' };
    }
    if (chess.isInsufficientMaterial()) {
      return { result: '1/2-1/2', reason: 'Insufficient Material' };
    }
  } catch {}
  return { result: null, reason: '' };
}
