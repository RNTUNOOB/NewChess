import { useEffect, useRef, useCallback } from 'react';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';
import { annotateText } from '../services/coordAnnotator';
import { saveMessages, loadMessages, clearMessages } from '../services/chatStorage';
import { useCoachStream } from '../hooks/useCoachStream';
import { useTokenBuffer } from '../hooks/useTokenBuffer';
import { highlightSquares, drawCoachArrow, clearCoachDecorations, highlightWithArrow } from '../services/boardDecorator';
import { CoordSpan } from './CoordSpan';
import type { CoachMessage } from '../store/appStore';

function MessageBubble({ message }: { message: CoachMessage }) {
  const isAssistant = message.role === 'assistant';
  const spans = annotateText(message.content);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
          {isAssistant ? 'Coach' : 'System'}
        </span>
        <span style={{ fontSize: '0.7rem', color: '#475569' }}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <div
        style={{
          background: isAssistant ? '#1e293b' : '#0f172a',
          border: `1px solid ${isAssistant ? '#334155' : '#1e293b'}`,
          borderRadius: '16px',
          padding: '12px 14px',
          fontSize: '0.88rem',
          lineHeight: 1.6,
          color: '#e2e8f0',
          maxWidth: '100%',
          wordBreak: 'break-word',
        }}
      >
        {spans.length > 0 ? <CoordSpan spans={spans} /> : message.content}
      </div>
    </div>
  );
}

function StreamingIndicator() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '12px 14px',
        color: '#60a5fa',
        fontSize: '0.88rem',
      }}
    >
      <span style={{ display: 'flex', gap: '3px' }}>
        <span style={dotStyle(0)} />
        <span style={dotStyle(0.15)} />
        <span style={dotStyle(0.3)} />
      </span>
      <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Coach is thinking...</span>
    </div>
  );
}

const dotStyle = (delay: number): React.CSSProperties => ({
  width: '7px',
  height: '7px',
  borderRadius: '50%',
  background: '#60a5fa',
  animation: `pulse 1.4s ${delay}s infinite`,
});

export function CoachChatbox() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const hoveredRef = useRef<string | null | undefined>(null);
  const lastMoveCount = useRef(0);

  const {
    coachMessages,
    isStreaming,
    isOllamaReady,
    activeModel,
    fen,
    moveHistory,
    appendCoachToken,
    finalizeCoachMessage,
    setIsStreaming,
    clearCoachMessages: clearStoreMessages,
  } = useAppStore(
    (s) => ({
      coachMessages: s.coachMessages,
      isStreaming: s.isStreaming,
      isOllamaReady: s.isOllamaReady,
      activeModel: s.activeModel,
      fen: s.fen,
      moveHistory: s.moveHistory,
      appendCoachToken: s.appendCoachToken,
      finalizeCoachMessage: s.finalizeCoachMessage,
      setIsStreaming: s.setIsStreaming,
      clearCoachMessages: s.clearCoachMessages,
    }),
    shallow
  );

  const { streamCoach, cancel, refreshHealth } = useCoachStream();
  const bufferedAppend = useTokenBuffer(appendCoachToken);

  // Persist messages on change
  const prevLengthRef = useRef(coachMessages.length);
  useEffect(() => {
    if (coachMessages.length !== prevLengthRef.current) {
      prevLengthRef.current = coachMessages.length;
      saveMessages(coachMessages);
    }
  }, [coachMessages]);

  // Restore messages on mount
  useEffect(() => {
    const saved = loadMessages();
    if (saved.length > 0 && coachMessages.length === 0) {
      saved.forEach((m) => appendCoachToken(m.content));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll
  useEffect(() => {
    if (autoScrollRef.current && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [coachMessages, isStreaming]);

  // Auto-trigger coach on move
  useEffect(() => {
    if (!isOllamaReady) return;
    if (moveHistory.length === 0) return;
    if (moveHistory.length <= lastMoveCount.current) return;
    lastMoveCount.current = moveHistory.length;

    const lastMove = moveHistory[moveHistory.length - 1];
    const pgn = moveHistory.join(' ');

    const sysMsg = 'You are a chess tutor. Give brief feedback (1-2 sentences) on the last move. Use algebraic notation. Do not calculate — just comment.';
    const userMsg = `Position FEN: ${fen}\nMoves so far: ${pgn}\nLast move: ${lastMove}`;

    streamCoach([
      { role: 'system', content: sysMsg },
      { role: 'user', content: userMsg },
    ]);
  }, [moveHistory, isOllamaReady, fen, streamCoach]);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    autoScrollRef.current = atBottom;
  }, []);

  const handleClear = useCallback(() => {
    clearStoreMessages();
    clearMessages();
    clearCoachDecorations();
    lastMoveCount.current = 0;
  }, [clearStoreMessages]);

  const handleRetry = useCallback(async () => {
    await refreshHealth();
    if (coachMessages.length > 1) {
      const lastUserIdx = coachMessages.map((m, i) => (m.role === 'user' ? i : -1)).filter((i) => i >= 0).pop();
      if (lastUserIdx !== undefined) {
        const msgs = coachMessages.slice(0, lastUserIdx + 1).map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        }));
        await streamCoach(msgs);
      }
    }
  }, [coachMessages, refreshHealth, streamCoach]);

  // ── Event delegation: board decorations ──
  const handleContainerEvent = useCallback(
    (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
      const coordEl = (e.target as HTMLElement).closest<HTMLElement>('[data-coord]');
      const squaresAttr = coordEl?.getAttribute('data-squares');
      const squares = squaresAttr ? squaresAttr.split(',') : [];

      if (e.type === 'pointerenter' && squares.length > 0) {
        hoveredRef.current = squaresAttr;
        if (squares.length === 1) {
          highlightSquares(squares);
        } else if (squares.length >= 2) {
          highlightWithArrow(squares[0], squares[squares.length - 1]);
        }
      } else if (e.type === 'pointerleave') {
        const related = (e as React.PointerEvent).relatedTarget as HTMLElement | null;
        if (related?.closest('[data-coord]')) return;
        hoveredRef.current = null;
        clearCoachDecorations();
      } else if (e.type === 'click' && squares.length >= 2) {
        drawCoachArrow(squares[0], squares[squares.length - 1]);
      }
    },
    []
  );

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '24px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        height: '100%',
      }}
    >
      <style>{`
        @keyframes pulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.85); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px 14px',
          borderBottom: '1px solid #1e293b',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#cbd5e1', fontSize: '0.9rem', fontWeight: 600 }}>Coach</span>
          <span
            style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: isOllamaReady ? '#22c55e' : '#ef4444',
              display: 'inline-block',
            }}
            title={isOllamaReady ? 'Ollama connected' : 'Ollama disconnected'}
          />
          <span style={{ color: '#64748b', fontSize: '0.7rem' }}>{activeModel}</span>
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {isStreaming ? (
            <button onClick={cancel} style={buttonStyle('#ef4444')}>Stop</button>
          ) : (
            <button onClick={handleRetry} style={buttonStyle('#475569')} disabled={isStreaming}>Retry</button>
          )}
          <button
            onClick={handleClear}
            style={{ ...buttonStyle('#475569'), opacity: coachMessages.length === 0 ? 0.4 : 1 }}
            disabled={coachMessages.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onPointerEnter={handleContainerEvent}
        onPointerLeave={handleContainerEvent}
        onClick={handleContainerEvent}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: 0,
        }}
      >
        {coachMessages.length === 0 && !isStreaming && (
          <div
            style={{
              color: '#475569', fontSize: '0.8rem', textAlign: 'center',
              marginTop: '24px', lineHeight: 1.6,
            }}
          >
            {isOllamaReady
              ? 'Make a move to get coaching advice.'
              : 'Ollama not detected. Install Ollama and pull a model to enable the coach.'}
          </div>
        )}

        {coachMessages.map((msg, i) => (
          <MessageBubble key={msg.timestamp + '-' + i} message={msg} />
        ))}

        {isStreaming && <StreamingIndicator />}

        <div ref={messagesEndRef} />
      </div>
    </section>
  );
}

function buttonStyle(color: string): React.CSSProperties {
  return {
    background: 'transparent',
    border: `1px solid ${color}`,
    borderRadius: '6px',
    color: '#cbd5e1',
    fontSize: '0.72rem',
    padding: '3px 10px',
    cursor: 'pointer',
    lineHeight: 1.5,
  };
}
