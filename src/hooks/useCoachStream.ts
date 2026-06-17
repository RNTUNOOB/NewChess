import { useCallback, useEffect, useRef } from 'react';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';
import {
  checkHealth,
  streamChat,
  resolveModel,
  isModelAvailable,
  PRIMARY_MODEL,
  FALLBACK_MODEL,
  type OllamaChatMessage,
} from '../services/ollamaClient';

export function useCoachStream() {
  const abortRef = useRef<AbortController | null>(null);
  const healthChecked = useRef(false);

  const {
    activeModel,
    isOllamaReady,
    appendCoachToken,
    finalizeCoachMessage,
    setIsStreaming,
    setOllamaReady,
    switchModel,
  } = useAppStore(
    (s) => ({
      activeModel: s.activeModel,
      isOllamaReady: s.isOllamaReady,
      appendCoachToken: s.appendCoachToken,
      finalizeCoachMessage: s.finalizeCoachMessage,
      setIsStreaming: s.setIsStreaming,
      setOllamaReady: s.setOllamaReady,
      switchModel: s.switchModel,
    }),
    shallow
  );

  useEffect(() => {
    if (healthChecked.current) return;
    healthChecked.current = true;

    (async () => {
      const result = await checkHealth();
      setOllamaReady(result.ok);

      if (result.ok) {
        const availablePrimary = result.models.some(
          (m) => m.name === PRIMARY_MODEL || m.name.startsWith(PRIMARY_MODEL)
        );
        const availableFallback = result.models.some(
          (m) => m.name === FALLBACK_MODEL || m.name.startsWith(FALLBACK_MODEL)
        );

        if (availablePrimary) {
          switchModel(PRIMARY_MODEL);
        } else if (availableFallback) {
          switchModel(FALLBACK_MODEL);
        }
      }
    })();
  }, [setOllamaReady, switchModel]);

  const streamCoach = useCallback(
    async (messages: OllamaChatMessage[]) => {
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setIsStreaming(true);

      try {
        const model = await resolveModel();
        for await (const token of streamChat(messages, model, abortRef.current.signal)) {
          appendCoachToken(token);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Coach stream error:', err);
        }
      } finally {
        finalizeCoachMessage();
        setIsStreaming(false);
      }
    },
    [appendCoachToken, finalizeCoachMessage, setIsStreaming]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const refreshHealth = useCallback(async () => {
    const result = await checkHealth();
    setOllamaReady(result.ok);

    if (result.ok) {
      const resolved = await resolveModel();
      switchModel(resolved);
    }

    return result;
  }, [setOllamaReady, switchModel]);

  const checkModelAvailable = useCallback(
    async (modelName: string): Promise<boolean> => {
      return isModelAvailable(modelName);
    },
    []
  );

  return {
    streamCoach,
    cancel,
    refreshHealth,
    checkModelAvailable,
    isOllamaReady,
    activeModel,
  };
}
