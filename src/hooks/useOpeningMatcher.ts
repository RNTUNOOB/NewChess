import { useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppStore } from '../store/appStore';
import { matchOpening } from '../services/openingBook';

interface OpeningMatch {
  opening_id: number;
  name: string;
  eco_code: string | null;
  moves_sequence: string;
  depth_matched: number;
}

export function useOpeningMatcher() {
  const moveHistory = useAppStore((s) => s.moveHistory);
  const lastSequenceRef = useRef('');

  useEffect(() => {
    const sequence = moveHistory.join(' ');
    if (!sequence || sequence === lastSequenceRef.current) return;
    lastSequenceRef.current = sequence;

    let cancelled = false;

    const run = async () => {
      if ('__TAURI_INTERNALS__' in window) {
        // Tauri mode: Rust backend
        try {
          const result: OpeningMatch | null = await invoke('find_deepest_opening_match', {
            movesSequence: sequence,
          });
          if (cancelled) return;
          if (result) {
            useAppStore.getState().setOpeningMatch(
              result.name,
              result.eco_code,
              result.depth_matched
            );
          } else {
            useAppStore.getState().clearOpeningMatch();
          }
        } catch {
          if (!cancelled) useAppStore.getState().clearOpeningMatch();
        }
      } else {
        // Web mode: client-side opening book
        const result = matchOpening(moveHistory);
        if (cancelled) return;
        if (result) {
          useAppStore.getState().setOpeningMatch(result.name, result.eco, result.depth);
        } else {
          useAppStore.getState().clearOpeningMatch();
        }
      }
    };

    run();

    return () => { cancelled = true; };
  }, [moveHistory]);
}
