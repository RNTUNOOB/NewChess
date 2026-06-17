import { useState, useCallback, useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import {
  embedText,
  queryRAG,
  indexTheoryChunks,
  countTheoryChunks,
  ensureTheoryStore,
  TheoryChunkResult,
  TheoryRawChunk,
  RAGQueryOptions,
} from '../services/ragEngine';

interface RAGState {
  results: TheoryChunkResult[];
  isIndexed: boolean;
  isInitialized: boolean;
  chunkCount: number;
}

export function useRAG() {
  const [state, setState] = useState<RAGState>({
    results: [],
    isIndexed: false,
    isInitialized: false,
    chunkCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);

  const fen = useAppStore((s) => s.fen);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    (async () => {
      try {
        await ensureTheoryStore();
        const count = await countTheoryChunks();
        setState((prev) => ({
          ...prev,
          isInitialized: true,
          isIndexed: count > 0,
          chunkCount: count,
        }));
      } catch (e) {
        console.warn('RAG init error:', e);
        setState((prev) => ({ ...prev, isInitialized: true }));
      }
    })();
  }, []);

  const search = useCallback(
    async (query: string, options?: RAGQueryOptions) => {
      setLoading(true);
      setError(null);
      try {
        const results = await queryRAG(query, options);
        setState((prev) => ({ ...prev, results }));
        return results;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return [];
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const indexChunks = useCallback(
    async (chunks: TheoryRawChunk[]) => {
      setLoading(true);
      setError(null);
      try {
        const count = await indexTheoryChunks(chunks);
        setState((prev) => ({
          ...prev,
          isIndexed: true,
          chunkCount: prev.chunkCount + count,
        }));
        return count;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        return 0;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const buildBoardQuery = useCallback((): string => {
    const moveHistory = useAppStore.getState().moveHistory;
    const openingName = useAppStore.getState().openingName;
    const parts: string[] = [`FEN: ${fen}`];
    if (moveHistory.length > 0) {
      parts.push(`Moves: ${moveHistory.join(' ')}`);
    }
    if (openingName) {
      parts.push(`Opening: ${openingName}`);
    }
    return parts.join('\n');
  }, [fen]);

  const searchCurrentPosition = useCallback(
    async (options?: RAGQueryOptions) => {
      const query = buildBoardQuery();
      return search(query, options);
    },
    [buildBoardQuery, search]
  );

  return {
    results: state.results,
    isIndexed: state.isIndexed,
    isInitialized: state.isInitialized,
    chunkCount: state.chunkCount,
    loading,
    error,
    search,
    indexChunks,
    searchCurrentPosition,
    embedText,
  };
}
