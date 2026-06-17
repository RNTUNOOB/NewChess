import type { SynthesizedContext } from './contextSynthesizer';

export interface PromptPair {
  systemPrompt: string;
  userMessage: string;
}

function buildEngineJSON(ctx: SynthesizedContext): unknown {
  return {
    state_before: {
      fen: ctx.stateBefore.fen,
      eval_cp: ctx.stateBefore.evalCp,
      best_move: ctx.stateBefore.bestMove,
    },
    state_after: {
      fen: ctx.stateAfter.fen,
      eval_cp: ctx.stateAfter.evalCp,
      user_move: ctx.stateAfter.userMove,
    },
    pgn: ctx.pgn,
    top_lines: ctx.topLines.map((l) => ({
      moves: l.moves.slice(0, 5),
      eval_cp: l.evalCp,
    })),
  };
}

function buildContextualRules(ctx: SynthesizedContext): string {
  const rules: string[] = [];

  if (ctx.isBlunder) {
    rules.push(
      'The engine detected a significant evaluation swing. Compare the user\'s move to the engine\'s best move explicitly.'
    );
  } else {
    rules.push('Comment on the positional significance of the move using engine data.');
  }

  return rules.join('\n');
}

export function buildCoachPrompt(ctx: SynthesizedContext): PromptPair {
  const engineJSON = buildEngineJSON(ctx);

  const systemPrompt = `You are a chess tutor AI. You will receive a JSON payload containing engine analysis of the current position. Your role is to explain — never to calculate.

CHESS CALCULATION IS FORBIDDEN:
- Never evaluate a position yourself. The engine's eval_cp is the sole evaluation.
- Never suggest moves not present in the engine's top_lines or the game PGN.
- Never output chess analysis that requires calculation (e.g. "if ... then ..." lines).
- Never provide move recommendations. The engine already computes best moves.

YOUR ONLY TASK IS TO TRANSLATE:
- Translate the engine's centipawn score to plain language.
- Call out blunders when the engine flags them (delta >= 200cp).
- Restate the engine's best line if the user blundered.
- Use correct algebraic notation when referring to moves in the provided data.

RULES:
1. Only reference moves that appear in the JSON payload or game PGN. Never invent moves.
2. Translate centipawns: +0.50 = "White is up half a pawn", -1.25 = "Black is up 1¼ pawns".
3. ${ctx.isBlunder ? 'The user\'s move caused a large evaluation drop. State the engine\'s best move and explain the difference in plain terms.' : 'The move caused a moderate shift. Describe how the position changed using engine data.'}
4. ${buildContextualRules(ctx)}
5. Keep your response under 120 words. Output ONE paragraph only. Never output JSON or code.

${ctx.userProfile}

RETRIEVED THEORY:
${ctx.ragContext || '(No directly relevant theory retrieved.)'}`;

  const userMessage = `Engine analysis:\n\`\`\`json\n${JSON.stringify(engineJSON, null, 2)}\n\`\`\``;

  return { systemPrompt, userMessage };
}
