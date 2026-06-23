import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import shallow from 'zustand/shallow';
import { Chess } from 'chess.js';
import { useAppStore } from '../store/appStore';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const LABEL_SIZE = 18;

const PIECE_SYMBOLS: Record<string, string> = {
  p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚',
  P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔',
};

const PROMO_PIECES: { key: string; symbol: string; label: string }[] = [
  { key: 'q', symbol: '♛', label: 'Queen' },
  { key: 'r', symbol: '♜', label: 'Rook' },
  { key: 'b', symbol: '♝', label: 'Bishop' },
  { key: 'n', symbol: '♞', label: 'Knight' },
];

function toCanvasCoords(square: string, flipped: boolean, sq: number) {
  const file = square.charCodeAt(0) - 97;
  const rank = 8 - parseInt(square[1]);
  return {
    fx: (flipped ? 7 - file : file) * sq,
    ry: (flipped ? 7 - rank : rank) * sq,
  };
}

function fromCanvasCoords(fileIdx: number, rankIdx: number, flipped: boolean): string {
  const fenFile = flipped ? 7 - fileIdx : fileIdx;
  const fenRank = flipped ? 7 - rankIdx : rankIdx;
  return `${String.fromCharCode(97 + fenFile)}${8 - fenRank}`;
}

export function ChessBoard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const chess = useRef(new Chess());
  const [boardSize, setBoardSize] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [promotionMove, setPromotionMove] = useState<{ from: string; to: string } | null>(null);
  const dragState = useRef<{ fromSquare: string; piece: string; startX: number; startY: number } | null>(null);

  const isBotThinking = useAppStore((s) => s.isBotThinking);
  const replayMode = useAppStore((s) => s.replayMode);
  const gameEnded = useAppStore((s) => s.gameEnded);
  const gameResult = useAppStore((s) => s.gameResult);
  const gameEndReason = useAppStore((s) => s.gameEndReason);
  const trainingMode = useAppStore((s) => s.trainingMode);
  const resetGame = useAppStore((s) => s.resetGame);

  const {
    fen,
    flipped,
    highlightMap,
    arrows,
    lastMove,
    moveHistory,
    applyMove,
    setHighlights,
    clearHighlights,
    clearArrows,
  } = useAppStore(
    (s) => ({
      fen: s.fen,
      flipped: s.flipped,
      highlightMap: s.highlightMap,
      arrows: s.arrows,
      lastMove: s.lastMove,
      moveHistory: s.moveHistory,
      applyMove: s.applyMove,
      setHighlights: s.setHighlights,
      clearHighlights: s.clearHighlights,
      clearArrows: s.clearArrows,
    }),
    shallow
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      const size = Math.floor(Math.min(width - LABEL_SIZE, height));
      if (size > 0) setBoardSize(size);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const SQ = boardSize / 8;

  useEffect(() => {
    chess.current = new Chess(fen);
  }, [fen]);

  const legalMoves = useMemo(() => {
    if (!selectedSquare) return [];
    try {
      return chess.current.moves({ square: selectedSquare as any, verbose: true });
    } catch {
      return [];
    }
  }, [fen, selectedSquare]);

  const kingInCheck = useMemo(() => {
    try {
      const c = new Chess(fen);
      if (c.isCheck()) {
        const kingColor = c.turn() === 'w' ? 'K' : 'k';
        const board = c.board();
        for (const row of board) {
          for (const sq of row) {
            if (sq && sq.type === 'k' && sq.color === (c.turn() === 'w' ? 'w' : 'b')) {
              return sq.square;
            }
          }
        }
      }
    } catch {}
    return null;
  }, [fen]);

  useEffect(() => {
    if (!boardSize) return;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !overlay) return;

    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = boardSize * dpr;
    canvas.height = boardSize * dpr;
    canvas.style.width = `${boardSize}px`;
    canvas.style.height = `${boardSize}px`;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, boardSize, boardSize);
    drawBoard(ctx, boardSize, flipped);
    drawHighlights(ctx, highlightMap, selectedSquare, lastMove, boardSize, flipped);
    drawLegalMoves(ctx, legalMoves, boardSize, flipped);
    if (kingInCheck) {
      drawCheckIndicator(ctx, kingInCheck, boardSize, flipped);
    }
    drawPieces(ctx, fen, boardSize, flipped, selectedSquare);

    overlay.innerHTML = '';
    drawArrows(overlay, arrows, boardSize, flipped);
  }, [fen, flipped, highlightMap, arrows, selectedSquare, lastMove, boardSize, legalMoves, kingInCheck]);

  const completeMove = useCallback(
    (fromSquare: string, toSquare: string, promotion?: string) => {
      chess.current = new Chess(fen);
      try {
        const move = chess.current.move({
          from: fromSquare as any,
          to: toSquare as any,
          promotion: promotion as any,
        });
        if (move) {
          applyMove(move.san);
          clearHighlights();
          clearArrows();
          return true;
        }
      } catch {}
      return false;
    },
    [applyMove, clearArrows, clearHighlights, fen]
  );

  const tryMove = useCallback(
    (fromSquare: string, toSquare: string) => {
      const piece = chess.current.get(fromSquare as any);
      const targetRank = parseInt(toSquare[1]);
      const isPromotion = piece && piece.type === 'p' && (targetRank === 1 || targetRank === 8);
      if (isPromotion) {
        setPromotionMove({ from: fromSquare, to: toSquare });
        return;
      }
      if (!completeMove(fromSquare, toSquare)) {
        setHighlights({ [fromSquare]: 'invalid' });
      }
    },
    [completeMove, setHighlights]
  );

  const handlePromotion = useCallback(
    (promoPiece: string) => {
      if (!promotionMove) return;
      const { from, to } = promotionMove;
      setPromotionMove(null);
      setSelectedSquare(null);
      if (!completeMove(from, to, promoPiece)) {
        setHighlights({ [from]: 'invalid' });
      }
    },
    [promotionMove, completeMove, setHighlights]
  );

  const pixelToSquareFn = useCallback(
    (clientX: number, clientY: number, canvas: HTMLCanvasElement): string => {
      const rect = canvas.getBoundingClientRect();
      const file = Math.floor(((clientX - rect.left) / boardSize) * 8);
      const rank = Math.floor(((clientY - rect.top) / boardSize) * 8);
      return fromCanvasCoords(
        Math.max(0, Math.min(7, file)),
        Math.max(0, Math.min(7, rank)),
        flipped
      );
    },
    [flipped, boardSize]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!boardSize || replayMode) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const square = pixelToSquareFn(e.clientX, e.clientY, canvas);
      const piece = chess.current.get(square as any);
      if (piece) {
        setSelectedSquare(square);
        dragState.current = { fromSquare: square, piece: piece.type, startX: e.clientX, startY: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      if (selectedSquare) {
        tryMove(selectedSquare, square);
        setSelectedSquare(null);
      } else {
        setSelectedSquare(null);
      }
    },
    [flipped, selectedSquare, tryMove, pixelToSquareFn, boardSize]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!boardSize) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const toSquare = pixelToSquareFn(e.clientX, e.clientY, canvas);
      const fromSquare = dragState.current?.fromSquare || selectedSquare;

      if (dragState.current) {
        const startSquare = dragState.current.fromSquare;
        dragState.current = null;
        if (startSquare !== toSquare) {
          tryMove(startSquare, toSquare);
          setSelectedSquare(null);
        } else {
          setSelectedSquare(startSquare);
        }
      } else if (selectedSquare && selectedSquare !== toSquare) {
        tryMove(selectedSquare, toSquare);
        setSelectedSquare(null);
      }
      e.currentTarget.releasePointerCapture(e.pointerId);
    },
    [flipped, selectedSquare, tryMove, pixelToSquareFn, boardSize]
  );

  const promoColor = fen.split(' ')[1] === 'w' ? 'w' : 'b';

  const rankLabels = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const fileLabels = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : FILES;

  return (
    <div
      ref={containerRef}
      className="select-none"
      style={{
        width: '100%',
        height: '100%',
    maxWidth: 'min(100%, 800px)',
    maxHeight: 'min(100%, 800px)',
    display: 'grid',
        gridTemplateColumns: `${LABEL_SIZE}px 1fr`,
        gridTemplateRows: '1fr auto',
        alignItems: 'stretch',
        justifyItems: 'stretch',
      }}
    >
      <div
        style={{
          gridRow: '1 / 2',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          alignItems: 'center',
          fontSize: '11px',
          fontWeight: 600,
          color: '#94a3b8',
          paddingRight: '2px',
          userSelect: 'none',
        }}
      >
        {rankLabels.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>

      <div
        id="board-panel"
        style={{
          gridRow: '1 / 2',
          position: 'relative',
          aspectRatio: '1 / 1',
          width: '100%',
          borderRadius: '6px',
          overflow: 'hidden',
          boxShadow: '0 4px 24px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.3)',
          border: '1px solid rgba(148, 163, 184, 0.15)',
          userSelect: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragState.current = null; setSelectedSquare(null); }}
          style={{
            touchAction: 'none',
            display: 'block',
            width: '100%',
            height: '100%',
            cursor: replayMode ? 'default' : 'grab',
          }}
        />
        <svg
          ref={overlayRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />

        {isBotThinking && (
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
            style={{ background: 'rgba(0,0,0,0.35)' }}>
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ background: 'rgba(30, 41, 59, 0.9)', backdropFilter: 'blur(8px)', border: '1px solid rgba(96, 165, 250, 0.3)' }}>
              <span className="flex gap-1">
                <span className="w-[7px] h-[7px] rounded-full bg-blue-400 animate-[pulse_1.4s_0s_infinite]" />
                <span className="w-[7px] h-[7px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.15s_infinite]" />
                <span className="w-[7px] h-[7px] rounded-full bg-blue-400 animate-[pulse_1.4s_0.3s_infinite]" />
              </span>
              <span className="text-sm text-blue-300 font-medium">Bot is thinking...</span>
            </div>
          </div>
        )}

        {promotionMove && (
          <div className="absolute inset-0 flex items-center justify-center z-10"
            style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}>
            <div className="flex gap-2 p-3 rounded-2xl"
              style={{ background: '#1e293b', boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}>
              {PROMO_PIECES.map((p) => (
                <button
                  key={p.key}
                  onClick={() => handlePromotion(p.key)}
                  className="flex items-center justify-center p-0 rounded-lg transition-all duration-150 hover:scale-110"
                  style={{
                    width: `${SQ}px`,
                    height: `${SQ}px`,
                    fontSize: `${SQ * 0.68}px`,
                    cursor: 'pointer',
                    border: '2px solid #475569',
                    background: promoColor === 'w' ? '#f0f0f0' : '#2d2d2d',
                    color: promoColor === 'w' ? '#1a1a1a' : '#ffffff',
                    lineHeight: 1,
                  }}
                  title={p.label}
                >
                  {p.symbol}
                </button>
              ))}
            </div>
          </div>
        )}

        {gameEnded && !replayMode && !trainingMode && (
          <div className="absolute inset-0 flex items-center justify-center z-10"
            style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}>
            <div className="flex flex-col items-center gap-4 p-6 rounded-2xl animate-[fadeIn_0.3s_ease-out]"
              style={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(148, 163, 184, 0.15)', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' }}>
              <span className="text-sm font-semibold tracking-wide uppercase text-slate-400">Game Over</span>
              <span className={`text-2xl font-bold ${gameResult === '1-0' ? 'text-emerald-400' : gameResult === '0-1' ? 'text-rose-400' : 'text-amber-400'}`}>
                {gameResult === '1-0' ? 'White Wins!' : gameResult === '0-1' ? 'Black Wins!' : 'Draw'}
              </span>
              <span className="text-xs text-slate-400">{gameEndReason}</span>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={resetGame}
                  className="text-xs px-4 py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors font-medium"
                >
                  ✦ New Game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          gridColumn: '2 / 3',
          display: 'flex',
          justifyContent: 'space-around',
          fontSize: '11px',
          fontWeight: 600,
          color: '#94a3b8',
          paddingTop: '2px',
          userSelect: 'none',
        }}
      >
        {fileLabels.map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </div>
  );
}

function drawBoard(ctx: CanvasRenderingContext2D, size: number, flipped: boolean) {
  const sq = size / 8;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const br = flipped ? 7 - r : r;
      const bf = flipped ? 7 - f : f;
      ctx.fillStyle = (br + bf) % 2 === 0 ? '#ebecd0' : '#739552';
      ctx.fillRect(f * sq, r * sq, sq, sq);
    }
  }
}

function drawHighlights(
  ctx: CanvasRenderingContext2D,
  highlights: Record<string, string>,
  selectedSquare: string | null,
  lastMove: { from: string; to: string } | null,
  size: number,
  flipped: boolean
) {
  const sq = size / 8;

  if (lastMove) {
    for (const sqName of [lastMove.from, lastMove.to]) {
      const { fx, ry } = toCanvasCoords(sqName, flipped, sq);
      ctx.fillStyle = 'rgba(255, 255, 100, 0.28)';
      ctx.fillRect(fx, ry, sq, sq);
    }
  }

  if (selectedSquare) {
    const { fx, ry } = toCanvasCoords(selectedSquare, flipped, sq);
    ctx.fillStyle = 'rgba(20, 85, 30, 0.45)';
    ctx.fillRect(fx, ry, sq, sq);
  }

  for (const [square, type] of Object.entries(highlights)) {
    const { fx, ry } = toCanvasCoords(square, flipped, sq);
    if (type === 'invalid') {
      ctx.fillStyle = 'rgba(220, 50, 50, 0.45)';
    } else if (type === 'valid') {
      ctx.fillStyle = 'rgba(255, 220, 60, 0.4)';
    } else if (type === 'coach_hint') {
      ctx.fillStyle = 'rgba(100, 180, 255, 0.4)';
    }
    ctx.fillRect(fx, ry, sq, sq);
  }
}

function drawCheckIndicator(
  ctx: CanvasRenderingContext2D,
  kingSquare: string,
  size: number,
  flipped: boolean
) {
  const sq = size / 8;
  const { fx, ry } = toCanvasCoords(kingSquare, flipped, sq);
  const cx = fx + sq / 2;
  const cy = ry + sq / 2;
  const radius = sq * 0.7;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  gradient.addColorStop(0, 'rgba(255, 60, 60, 0.5)');
  gradient.addColorStop(0.7, 'rgba(255, 30, 30, 0.25)');
  gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(fx, ry, sq, sq);
}

function drawLegalMoves(
  ctx: CanvasRenderingContext2D,
  moves: { from: string; to: string; captured?: string; flags: string }[],
  size: number,
  flipped: boolean
) {
  const sq = size / 8;
  for (const move of moves) {
    const { fx, ry } = toCanvasCoords(move.to, flipped, sq);
    const cx = fx + sq / 2;
    const cy = ry + sq / 2;
    if (move.captured) {
      ctx.beginPath();
      ctx.arc(cx, cy, sq * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, sq * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, sq * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, sq * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fill();
    }
  }
}

function drawPieces(
  ctx: CanvasRenderingContext2D,
  fen: string,
  size: number,
  flipped: boolean,
  selectedSquare: string | null
) {
  const sq = size / 8;
  const ranks = fen.split(' ')[0].split('/');
  const pieceFontSize = Math.round(sq * 0.72);
  const selectedFontSize = Math.round(sq * 0.82);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ranks.forEach((rank, rankIdx) => {
    let fileIdx = 0;
    for (const char of rank) {
      if (/\d/.test(char)) {
        fileIdx += parseInt(char, 10);
      } else if (/[prnbqkPRNBQK]/.test(char)) {
        const square = `${String.fromCharCode(97 + (flipped ? 7 - fileIdx : fileIdx))}${8 - (flipped ? 7 - rankIdx : rankIdx)}`;
        const x = (flipped ? 7 - fileIdx : fileIdx) * sq + sq / 2;
        const y = (flipped ? 7 - rankIdx : rankIdx) * sq + sq / 2;
        const isWhite = char === char.toUpperCase();
        const isSelected = square === selectedSquare;

        const fontSize = isSelected ? selectedFontSize : pieceFontSize;
        ctx.font = `600 ${fontSize}px serif`;

        ctx.save();
        if (isSelected) {
          ctx.shadowColor = 'rgba(255, 255, 100, 0.3)';
          ctx.shadowBlur = 12;
        }
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = isSelected ? 12 : 6;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 2;

        if (isWhite) {
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 3;
          ctx.strokeText(PIECE_SYMBOLS[char], x, y);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(PIECE_SYMBOLS[char], x, y);
        } else {
          ctx.fillStyle = '#1a1a1a';
          ctx.fillText(PIECE_SYMBOLS[char], x, y);
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1;
          ctx.strokeText(PIECE_SYMBOLS[char], x, y);
        }

        ctx.restore();
        fileIdx++;
      }
    }
  });
}

function drawArrows(
  svg: SVGSVGElement,
  arrows: { from: string; to: string; color: string; width: number }[],
  size: number,
  flipped: boolean
) {
  if (arrows.length === 0) return;
  const sq = size / 8;
  const ns = 'http://www.w3.org/2000/svg';

  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', 'arrowhead');
  marker.setAttribute('markerWidth', '10');
  marker.setAttribute('markerHeight', '7');
  marker.setAttribute('refX', '10');
  marker.setAttribute('refY', '3.5');
  marker.setAttribute('orient', 'auto');
  marker.setAttribute('markerUnits', 'strokeWidth');
  marker.innerHTML = '<path d="M 0 0 L 10 3.5 L 0 7 z" fill="currentColor" />';
  defs.appendChild(marker);
  svg.appendChild(defs);

  for (const arrow of arrows) {
    const from = toCanvasCoords(arrow.from, flipped, sq);
    const to = toCanvasCoords(arrow.to, flipped, sq);
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', `M ${from.fx + sq / 2} ${from.ry + sq / 2} L ${to.fx + sq / 2} ${to.ry + sq / 2}`);
    path.setAttribute('stroke', arrow.color);
    path.setAttribute('stroke-width', `${arrow.width}`);
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('marker-end', 'url(#arrowhead)');
    svg.appendChild(path);
  }
}
