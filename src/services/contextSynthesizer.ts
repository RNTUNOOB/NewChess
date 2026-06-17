import type { TheoryChunkResult } from './ragEngine';
import { buildMemoryContext, collectProfile } from './memoryInjector';
import type { BlindSpot } from '../store/appStore';

const BLUNDER_THRESHOLD = 200;
const MODERATE_THRESHOLD = 50;

export interface PVLine {
  moves: string[];
  evalCp: number;
  depth: number;
}

export interface EngineTelemetry {
  fen: string;
  pgn: string;
  evalCp: number;
  topLines: PVLine[];
  bestMove: string;
}

export interface SynthesizeParams {
  prevTelemetry: EngineTelemetry;
  currTelemetry: EngineTelemetry;
  userMove: string;
  blindSpots: BlindSpot[];
  cognitiveTags: string[];
  openingName: string | null;
  openingEco: string | null;
  ragChunks: TheoryChunkResult[];
}

export interface SynthesizedContext {
  delta: number;
  isBlunder: boolean;
  isModerate: boolean;
  stateBefore: {
    fen: string;
    evalCp: number;
    bestMove: string;
  };
  stateAfter: {
    fen: string;
    evalCp: number;
    userMove: string;
  };
  pgn: string;
  topLines: PVLine[];
  ragContext: string;
  userProfile: string;
}

export function synthesizeContext(params: SynthesizeParams): SynthesizedContext | null {
  const delta = params.currTelemetry.evalCp - params.prevTelemetry.evalCp;

  if (Math.abs(delta) < MODERATE_THRESHOLD) return null;

  const isBlunder = Math.abs(delta) >= BLUNDER_THRESHOLD;

  const ragContext = params.ragChunks
    .map((c, i) => `[Theory ${i + 1} — ${c.opening_name ?? c.concept_tag}]\n${c.text}`)
    .join('\n\n');

  const profile = collectProfile(
    params.blindSpots,
    params.cognitiveTags,
    params.openingName,
    params.openingEco,
    0
  );
  const userProfile = buildMemoryContext(profile);

  return {
    delta,
    isBlunder,
    isModerate: !isBlunder,
    stateBefore: {
      fen: params.prevTelemetry.fen,
      evalCp: params.prevTelemetry.evalCp,
      bestMove: params.prevTelemetry.bestMove,
    },
    stateAfter: {
      fen: params.currTelemetry.fen,
      evalCp: params.currTelemetry.evalCp,
      userMove: params.userMove,
    },
    pgn: params.currTelemetry.pgn,
    topLines: params.currTelemetry.topLines,
    ragContext,
    userProfile,
  };
}
