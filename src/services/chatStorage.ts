import type { CoachMessage } from '../store/appStore';

const STORAGE_KEY = 'chess_trainer_coach_messages';
const MAX_MESSAGES = 100;

export function saveMessages(messages: CoachMessage[]): void {
  try {
    const trimmed = messages.slice(-MAX_MESSAGES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // storage full or unavailable
  }
}

export function loadMessages(): CoachMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m: unknown): m is CoachMessage =>
        typeof m === 'object' &&
        m !== null &&
        ['system', 'assistant', 'user'].includes((m as any).role) &&
        typeof (m as any).content === 'string' &&
        typeof (m as any).timestamp === 'number'
    );
  } catch {
    return [];
  }
}

export function clearMessages(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // unavailable
  }
}
