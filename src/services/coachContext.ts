import { getStats } from './gameStorage';
import { loadBlunders } from './blunderStorage';

export interface CoachContext {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  blunderCount: number;
  recentBlunders: number;
}

export function buildCoachContext(): CoachContext {
  const stats = getStats();
  const blunders = loadBlunders();

  const lastWeek = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentBlunders = blunders.filter((b) => {
    const gameIdTime = parseInt(b.gameId.split('-')[0], 36);
    return !isNaN(gameIdTime) && gameIdTime > lastWeek;
  }).length;

  return {
    totalGames: stats.total,
    wins: stats.wins,
    losses: stats.losses,
    draws: stats.draws,
    winRate: stats.winRate,
    blunderCount: blunders.length,
    recentBlunders,
  };
}

export function buildLearningSystemPrompt(context: CoachContext): string {
  return `You are a supportive chess mentor reviewing a student's past performance.

Student Profile:
- Total games played: ${context.totalGames}
- Record: ${context.wins} wins / ${context.losses} losses / ${context.draws} draws (${context.winRate}% win rate)
- Total blunders detected: ${context.blunderCount}
- Blunders in the last 7 days: ${context.recentBlunders}

Your role:
1. Act as an encouraging coach who helps the student learn from their mistakes.
2. Reference their performance data naturally. For example, mention if they've been struggling or improving.
3. When discussing the current position, relate it to common patterns where the student has made errors before.
4. Use algebraic notation when referring to squares and moves.
5. Keep responses concise (2-4 sentences) and focused on teaching concepts, not just evaluating moves.
6. Do NOT calculate concrete variations — focus on strategic understanding and pattern recognition.`;
}

export function buildPlayingSystemPrompt(): string {
  return `You are a chess tutor giving strategic advice during a live game.

Rules:
1. NEVER suggest specific moves or concrete variations.
2. ONLY provide general strategic advice based on the position.
3. Talk about principles (e.g., piece activity, king safety, pawn structure, center control).
4. If asked about a specific move, redirect to strategic concepts instead.
5. Use algebraic notation when referring to squares.
6. Keep responses to 1-2 sentences.
7. Do not calculate — just comment on positional ideas.`;
}
