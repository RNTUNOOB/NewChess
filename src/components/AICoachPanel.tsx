import { useState, useEffect, useRef, useCallback } from 'react';
import shallow from 'zustand/shallow';
import { useAppStore } from '../store/appStore';
import { annotateText } from '../services/coordAnnotator';
import { saveMessages, loadMessages, clearMessages } from '../services/chatStorage';
import { useCoachStream } from '../hooks/useCoachStream';
import { useTokenBuffer } from '../hooks/useTokenBuffer';
import { highlightSquares, drawCoachArrow, clearCoachDecorations, highlightWithArrow } from '../services/boardDecorator';
import { CoordSpan } from './CoordSpan';
import { buildCoachContext, buildLearningSystemPrompt, buildPlayingSystemPrompt } from '../services/coachContext';
import type { CoachMessage } from '../store/appStore';

type Tab = 'coach' | 'moves';

function MessageBubble({ message }: { message: CoachMessage }) {
  const isAssistant = message.role === 'assistant';
  const spans = annotateText(message.content);

  return (
    <div className="flex flex-col gap-1 animate-[slideUp_0.2s_ease-out]">
      <div className="flex justify-between items-center">
        <span className="text-xs font-semibold text-slate-500">
          {isAssistant ? 'Coach' : 'System'}
        </span>
        <span className="text-[10px] text-slate-600">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <div
        className="rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed max-w-full break-words"
        style={{
          background: isAssistant ? '#1e293b' : '#0f172a',
          border: `1px solid ${isAssistant ? '#334155' : '#1e293b'}`,
          color: '#e2e8f0',
        }}
      >
        {spans.length > 0 ? <CoordSpan spans={spans} /> : message.content}
      </div>
    </div>
  );
}

function StreamingIndicator() {
  return (
    <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm">
      <span className="flex gap-1">
        <span className="w-[6px] h-[6px] rounded-full bg-blue-400 animate-[pulse_1.4s_0s_infinite]" />
        <span className="w-[6px] h-[6px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.15s_infinite]" />
        <span className="w-[6px] h-[6px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.3s_infinite]" />
      </span>
      <span className="text-xs text-slate-500">Coach is thinking...</span>
    </div>
  );
}

function MoveHistoryTab() {
  const moveHistory = useAppStore((s) => s.moveHistory);
  const pgn = useAppStore((s) => s.pgn);

  const pairs: [number, string, string][] = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const white = moveHistory[i];
    const black = moveHistory[i + 1] || '';
    pairs.push([moveNum, white, black]);
  }

  return (
    <div className="flex-1 overflow-y-auto p-3">
      {moveHistory.length === 0 ? (
        <div className="text-xs text-slate-500 text-center mt-8">
          No moves played yet
        </div>
      ) : (
        <div className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 text-sm">
          <div className="text-[10px] text-slate-500 uppercase font-semibold pb-1">#</div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold pb-1">White</div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold pb-1">Black</div>
          {pairs.map(([num, w, b]) => (
            <>
              <span key={`n-${num}`} className="text-slate-500 text-xs">{num}.</span>
              <span key={`w-${num}`} className="text-slate-200 font-medium">{w}</span>
              <span key={`b-${num}`} className="text-slate-200 font-medium">{b}</span>
            </>
          ))}
        </div>
      )}
      {pgn && (
        <div className="mt-4 pt-3 border-t border-slate-800">
          <div className="text-[10px] text-slate-500 uppercase font-semibold mb-1">PGN</div>
          <div className="text-xs text-slate-400 font-mono break-all leading-relaxed">{pgn}</div>
        </div>
      )}
    </div>
  );
}

export function AICoachPanel({ collapsed }: { collapsed?: boolean }) {
  const [activeTab, setActiveTab] = useState<Tab>('coach');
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
    coachMode,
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
      coachMode: s.coachMode,
      fen: s.fen,
      moveHistory: s.moveHistory,
      appendCoachToken: s.appendCoachToken,
      finalizeCoachMessage: s.finalizeCoachMessage,
      setIsStreaming: s.setIsStreaming,
      clearCoachMessages: s.clearCoachMessages,
    }),
    shallow
  );

  const setCoachMode = useAppStore((s) => s.setCoachMode);

  const { streamCoach, cancel, refreshHealth } = useCoachStream();
  const bufferedAppend = useTokenBuffer(appendCoachToken);

  const prevLengthRef = useRef(coachMessages.length);
  useEffect(() => {
    if (coachMessages.length !== prevLengthRef.current) {
      prevLengthRef.current = coachMessages.length;
      saveMessages(coachMessages);
    }
  }, [coachMessages]);

  useEffect(() => {
    const saved = loadMessages();
    if (saved.length > 0 && coachMessages.length === 0) {
      saved.forEach((m) => appendCoachToken(m.content));
    }
  }, []);

  useEffect(() => {
    if (autoScrollRef.current && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [coachMessages, isStreaming]);

  useEffect(() => {
    if (!isOllamaReady) return;
    if (moveHistory.length === 0) return;
    if (moveHistory.length <= lastMoveCount.current) return;
    lastMoveCount.current = moveHistory.length;

    const lastMove = moveHistory[moveHistory.length - 1];
    const pgn = moveHistory.join(' ');

    const sysMsg = coachMode === 'learning'
      ? buildLearningSystemPrompt(buildCoachContext())
      : buildPlayingSystemPrompt();

    const userMsg = coachMode === 'learning'
      ? `Current position FEN: ${fen}\nMoves so far: ${pgn}\nLast move: ${lastMove}\n\nPlease review my last move and help me improve.`
      : `Position FEN: ${fen}\nMoves so far: ${pgn}\nLast move: ${lastMove}`;

    streamCoach([
      { role: 'system', content: sysMsg },
      { role: 'user', content: userMsg },
    ]);
  }, [moveHistory, isOllamaReady, fen, streamCoach, coachMode]);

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

  const tabs: { id: Tab; label: string }[] = [
    { id: 'coach', label: 'Coach Chat' },
    { id: 'moves', label: 'Move History' },
  ];

  if (collapsed) {
    return (
      <aside className="flex flex-col items-center gap-3 py-3">
        <span className={`w-2 h-2 rounded-full ${isOllamaReady ? 'bg-emerald-500' : 'bg-red-500'}`}
          title={isOllamaReady ? 'Ollama connected' : 'Ollama disconnected'} />
        <span className="text-[10px] text-slate-500 [writing-mode:vertical-lr] rotate-180 tracking-widest">
          Coach
        </span>
      </aside>
    );
  }

  return (
    <aside className="flex flex-col bg-slate-800/50 border border-slate-700/60 rounded-2xl overflow-hidden w-full">

      <div className="flex border-b border-slate-700/60">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 text-xs font-semibold py-2.5 px-3 transition-colors ${
              activeTab === tab.id
                ? 'text-white border-b-2 border-blue-400'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'coach' && (
        <>
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-300">Coach</span>
              <span
                className={`w-2 h-2 rounded-full ${isOllamaReady ? 'bg-emerald-500' : 'bg-red-500'}`}
                title={isOllamaReady ? 'Ollama connected' : 'Ollama disconnected'}
              />
              <span className="text-[10px] text-slate-500">{activeModel}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCoachMode(coachMode === 'playing' ? 'learning' : 'playing')}
                className={`text-[10px] font-semibold px-2 py-1 rounded-lg border transition-colors ${
                  coachMode === 'learning'
                    ? 'bg-violet-500/20 text-violet-400 border-violet-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                }`}
              >
                {coachMode === 'playing' ? '🎯 Playing' : '📚 Learning'}
              </button>
              {isStreaming ? (
                <button onClick={cancel} className="text-[10px] px-2.5 py-1 rounded border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors">
                  Stop
                </button>
              ) : (
                <button onClick={handleRetry} className="text-[10px] px-2.5 py-1 rounded border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors" disabled={isStreaming}>
                  Retry
                </button>
              )}
              <button
                onClick={handleClear}
                className="text-[10px] px-2.5 py-1 rounded border border-slate-600 text-slate-400 hover:bg-slate-700 transition-colors disabled:opacity-40"
                disabled={coachMessages.length === 0}
              >
                Clear
              </button>
            </div>
          </div>

          <div
            ref={containerRef}
            onScroll={handleScroll}
            onPointerEnter={handleContainerEvent}
            onPointerLeave={handleContainerEvent}
            onClick={handleContainerEvent}
            className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-2 min-h-0"
          >
            {coachMessages.length === 0 && !isStreaming && (
              <div className="text-xs text-slate-500 text-center mt-8 leading-relaxed">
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
        </>
      )}

      {activeTab === 'moves' && <MoveHistoryTab />}
    </aside>
  );
}
