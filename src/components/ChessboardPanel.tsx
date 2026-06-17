import { useEffect, useRef, useState, useCallback } from 'react';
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

export function ChessboardPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const chess = useRef(new Chess());
  const [boardSize, setBoardSize] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [promotionMove, setPromotionMove] = useState<{ from: string; to: string } | null>(null);
  const dragState = useRef<{ fromSquare: string; piece: string; startX: number; startY: number } | null>(null);

  const {
    fen,
    flipped,
    highlightMap,
    arrows,
    lastMove,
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
      applyMove: s.applyMove,
      setHighlights: s.setHighlights,
      clearHighlights: s.clearHighlights,
      clearArrows: s.clearArrows,
    }),
    shallow
  );

  // ResizeObserver → dynamic board size
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      const size = Math.floor(Math.min(width, height));
      if (size > 0) setBoardSize(size);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const SQ = boardSize / 8;

  useEffect(() => {
    chess.current = new Chess(fen);
  }, [fen]);

  // Draw board
  useEffect(() => {
    if (!boardSize) return;
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !overlay) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = boardSize;
    canvas.height = boardSize;

    ctx.clearRect(0, 0, boardSize, boardSize);
    drawBoard(ctx, boardSize, flipped);
    drawHighlights(ctx, highlightMap, selectedSquare, lastMove, boardSize, flipped);
    drawPieces(ctx, fen, boardSize, flipped);

    overlay.innerHTML = '';
    drawArrows(overlay, arrows, boardSize, flipped);
  }, [fen, flipped, highlightMap, arrows, selectedSquare, lastMove, boardSize]);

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
      } catch { /* invalid */ }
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
      if (!boardSize) return;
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

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragState.current) {
      (e.currentTarget as HTMLCanvasElement).style.cursor = 'grabbing';
    }
  }, []);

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

      (e.currentTarget as HTMLCanvasElement).style.cursor = 'grab';
      e.currentTarget.releasePointerCapture(e.pointerId);
    },
    [flipped, selectedSquare, tryMove, pixelToSquareFn, boardSize]
  );

  const handlePointerCancel = useCallback(() => {
    dragState.current = null;
    setSelectedSquare(null);
  }, []);

  const promoColor = fen.split(' ')[1] === 'w' ? 'w' : 'b';

  // Build rank list based on flip
  const rankLabels = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const fileLabels = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : FILES;

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        maxWidth: 'min(100%, 640px)',
        maxHeight: 'min(100%, 640px)',
        display: 'inline-grid',
        gridTemplateColumns: `${LABEL_SIZE}px 1fr`,
        gridTemplateRows: '1fr auto',
        alignItems: 'stretch',
        justifyItems: 'stretch',
      }}
    >
      {/* Rank labels */}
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

      {/* Board + overlay */}
      <div
        id="board-panel"
        style={{
          gridRow: '1 / 2',
          position: 'relative',
          aspectRatio: '1 / 1',
          width: '100%',
          borderRadius: '4px',
          overflow: 'hidden',
          boxShadow: '0 4px 30px rgba(0,0,0,0.5)',
          userSelect: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerMove={handlePointerMove}
          onPointerCancel={handlePointerCancel}
          style={{
            touchAction: 'none',
            display: 'block',
            width: '100%',
            height: '100%',
            cursor: 'grab',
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

        {promotionMove && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.6)',
              zIndex: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: '4px',
                background: '#1e293b',
                padding: '8px',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              }}
            >
              {PROMO_PIECES.map((p) => (
                <button
                  key={p.key}
                  onClick={() => handlePromotion(p.key)}
                  style={{
                    width: `${SQ}px`,
                    height: `${SQ}px`,
                    fontSize: `${SQ * 0.68}px`,
                    cursor: 'pointer',
                    border: '2px solid #475569',
                    borderRadius: '8px',
                    background: promoColor === 'w' ? '#f0f0f0' : '#2d2d2d',
                    color: promoColor === 'w' ? '#1a1a1a' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1,
                    padding: 0,
                    transition: 'transform 0.1s, border-color 0.1s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1)'; e.currentTarget.style.borderColor = '#60a5fa'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.borderColor = '#475569'; }}
                  title={p.label}
                >
                  {p.symbol}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* File labels */}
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
      ctx.fillStyle = (br + bf) % 2 === 0 ? '#ebecd0' : '#779556';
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
      ctx.fillStyle = 'rgba(255, 255, 100, 0.35)';
      ctx.fillRect(fx, ry, sq, sq);
    }
  }

  if (selectedSquare) {
    const { fx, ry } = toCanvasCoords(selectedSquare, flipped, sq);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(fx, ry, sq, sq);
  }

  for (const [square, type] of Object.entries(highlights)) {
    const { fx, ry } = toCanvasCoords(square, flipped, sq);
    if (type === 'invalid') ctx.fillStyle = 'rgba(200, 40, 40, 0.65)';
    else if (type === 'valid') ctx.fillStyle = 'rgba(255, 220, 60, 0.55)';
    else if (type === 'coach_hint') ctx.fillStyle = 'rgba(100, 180, 255, 0.55)';
    ctx.fillRect(fx, ry, sq, sq);
  }
}

function drawPieces(ctx: CanvasRenderingContext2D, fen: string, size: number, flipped: boolean) {
  const sq = size / 8;
  const ranks = fen.split(' ')[0].split('/');
  const pieceFontSize = Math.round(sq * 0.68);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ranks.forEach((rank, rankIdx) => {
    let fileIdx = 0;
    for (const char of rank) {
      if (/\d/.test(char)) {
        fileIdx += parseInt(char, 10);
      } else if (/[prnbqkPRNBQK]/.test(char)) {
        const x = (flipped ? 7 - fileIdx : fileIdx) * sq + sq / 2;
        const y = (flipped ? 7 - rankIdx : rankIdx) * sq + sq / 2;
        const isWhite = char === char.toUpperCase();
        ctx.font = `${pieceFontSize}px serif`;

        if (isWhite) {
          ctx.shadowColor = 'rgba(0,0,0,0.3)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 1;
          ctx.shadowOffsetY = 1;
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 2.5;
          ctx.strokeText(PIECE_SYMBOLS[char], x, y);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(PIECE_SYMBOLS[char], x, y);
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.4)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 1;
          ctx.shadowOffsetY = 1;
          ctx.fillStyle = '#1a1a1a';
          ctx.fillText(PIECE_SYMBOLS[char], x, y);
        }
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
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
}
