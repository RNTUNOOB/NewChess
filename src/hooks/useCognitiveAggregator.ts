import { useEffect, useCallback } from 'react';
import { runCognitiveAggregation } from '../services/cognitiveAggregator';

export function useCognitiveAggregator() {
  useEffect(() => {
    runCognitiveAggregation().catch(console.warn);
  }, []);

  const refresh = useCallback(() => {
    runCognitiveAggregation().catch(console.warn);
  }, []);

  return { refresh };
}
