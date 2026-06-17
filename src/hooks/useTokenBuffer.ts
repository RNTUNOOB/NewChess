import { useRef, useCallback, useEffect } from 'react';

export function useTokenBuffer(appendFn: (token: string) => void) {
  const bufferRef = useRef('');
  const rafId = useRef<number | null>(null);
  const appendFnRef = useRef(appendFn);
  appendFnRef.current = appendFn;

  const flush = useCallback(() => {
    rafId.current = null;
    const content = bufferRef.current;
    if (content) {
      bufferRef.current = '';
      appendFnRef.current(content);
    }
  }, []);

  const append = useCallback(
    (token: string) => {
      bufferRef.current += token;
      if (rafId.current === null) {
        rafId.current = requestAnimationFrame(flush);
      }
    },
    [flush]
  );

  useEffect(() => {
    return () => {
      if (rafId.current !== null) {
        cancelAnimationFrame(rafId.current);
        flush();
      }
    };
  }, [flush]);

  return { append, flush };
}
