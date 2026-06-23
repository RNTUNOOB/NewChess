export interface BlunderRecord {
  id: string;
  gameId: string;
  moveNumber: number;
  fenBefore: string;
  fenAfter: string;
  playedMove: string;
  bestMove: string;
  evalBefore: number;
  evalAfter: number;
  evalDrop: number;
}

const STORAGE_KEY = 'chess_trainer_blunders';

export function loadBlunders(): BlunderRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as BlunderRecord[];
  } catch {
    return [];
  }
}

export function saveBlunders(blunders: BlunderRecord[]): void {
  try {
    const all = loadBlunders();
    all.push(...blunders);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (e) {
    console.warn('Failed to save blunders to localStorage:', e);
  }
}

export function getBlundersForGame(gameId: string): BlunderRecord[] {
  return loadBlunders().filter((b) => b.gameId === gameId);
}

export function getBlunderStats() {
  const all = loadBlunders();
  return { total: all.length, gameCount: new Set(all.map((b) => b.gameId)).size };
}

export function clearBlunders(): void {
  localStorage.removeItem(STORAGE_KEY);
}
