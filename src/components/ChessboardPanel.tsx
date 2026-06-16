import { useEffect, useRef, useState, useCallback } from 'react';
import shallow from 'zustand/shallow';
import { Chess } from 'chess.js';
import { useAppStore } from '../store/appStore';

const BOARD_SIZE = 480; // px

export function ChessboardPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const chess = useRef(new Chess());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const dragState = useRef<{
    fromSquare: string;
    piece: string;
    startX: number;
    startY: number;
  } | null>(null);

  const {
    fen,
    highlightMap,
    arrows,
    applyMove,
    setHighlights,
    setArrows,
    clearHighlights,
    clearArrows,
  } = useAppStore(
    (s) => ({
      fen: s.fen,
      highlightMap: s.highlightMap,
      arrows: s.arrows,
      applyMove: s.applyMove,
      setHighlights: s.setHighlights,
      setArrows: s.setArrows,
      clearHighlights: s.clearHighlights,
      clearArrows: s.clearArrows,
    }),
    shallow
  );

  // Initialize chess board
  useEffect(() => {
    chess.current = new Chess(fen);
  }, [fen]);

  // Render board when state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;

    if (!canvas || !overlay) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    overlay.innerHTML = '';

    // Clear canvas
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Draw board
    drawBoard(ctx, BOARD_SIZE);

    // Draw highlights
    drawHighlights(ctx, highlightMap, BOARD_SIZE);

    // Draw pieces
    drawPieces(ctx, fen, BOARD_SIZE);

    // Draw arrows
    drawArrows(overlay, arrows, BOARD_SIZE);
  }, [fen, highlightMap, arrows]);

  const tryMove = useCallback(
    (fromSquare: string, toSquare: string) => {
      chess.current = new Chess(fen);
      const move = chess.current.move({
        from: fromSquare as any,
        to: toSquare as any,
        promotion: 'q',
      });

      if (move) {
        applyMove(move.san);
        clearHighlights();
        clearArrows();
      } else {
        setHighlights({ [fromSquare]: 'invalid' });
      }
    },
    [applyMove, clearArrows, clearHighlights, fen, setHighlights]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const square = pixelToSquare(e.clientX, e.clientY, canvasRef.current!, BOARD_SIZE);
      const piece = chess.current.get(square as any);

      if (!piece) {
        setSelectedSquare(null);
        return;
      }

      setSelectedSquare(square);
      dragState.current = {
        fromSquare: square,
        piece: piece.type,
        startX: e.clientX,
        startY: e.clientY,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (dragState.current) {
        (e.currentTarget as HTMLElement).style.cursor = 'grabbing';
      }
    },
    []
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const toSquare = pixelToSquare(e.clientX, e.clientY, canvasRef.current!, BOARD_SIZE);
      const fromSquare = dragState.current?.fromSquare || selectedSquare;

      if (!fromSquare) {
        setSelectedSquare(null);
        dragState.current = null;
        (e.currentTarget as HTMLElement).style.cursor = 'grab';
        return;
      }

      dragState.current = null;
      setSelectedSquare(null);
      (e.currentTarget as HTMLElement).style.cursor = 'grab';

      if (fromSquare !== toSquare) {
        tryMove(fromSquare, toSquare);
      }
    },
    [selectedSquare, tryMove]
  );

  return (
    <section
      id="board-panel"
      style={{
        position: 'relative',
        width: `${BOARD_SIZE}px`,
        height: `${BOARD_SIZE}px`,
        borderRadius: '28px',
        overflow: 'hidden',
        boxShadow: '0 24px 90px rgba(7, 89, 133, 0.24)',
        background: '#0f172a',
        cursor: 'grab',
        userSelect: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
    >
      <canvas
        ref={canvasRef}
        width={BOARD_SIZE}
        height={BOARD_SIZE}
        style={{ touchAction: 'none', display: 'block' }}
      />
      <svg
        ref={overlayRef}
        className="overlay-layer"
        width={BOARD_SIZE}
        height={BOARD_SIZE}
        style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
      />
    </section>
  );
}

// Helper functions for rendering
function drawBoard(ctx: CanvasRenderingContext2D, size: number) {
  const squareSize = size / 8;
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const isLight = (rank + file) % 2 === 0;
      ctx.fillStyle = isLight ? '#D4C89A' : '#5D7A4E';
      ctx.fillRect(file * squareSize, rank * squareSize, squareSize, squareSize);
    }
  }
}

function drawHighlights(ctx: CanvasRenderingContext2D, highlights: Record<string, string>, size: number) {
  const squareSize = size / 8;
  for (const [square, type] of Object.entries(highlights)) {
    const [file, rank] = square.split('');
    const x = parseInt(file, 36) * squareSize;
    const y = (7 - parseInt(rank, 36)) * squareSize;
    
    if (type === 'invalid') {
      ctx.fillStyle = 'rgba(200, 40, 40, 0.65)';
    } else if (type === 'valid') {
      ctx.fillStyle = 'rgba(255, 220, 60, 0.55)';
    } else if (type === 'coach_hint') {
      ctx.fillStyle = 'rgba(100, 180, 255, 0.55)';
    }
    
    ctx.fillRect(x, y, squareSize, squareSize);
  }
}

function drawPieces(ctx: CanvasRenderingContext2D, fen: string, size: number) {
  const squareSize = size / 8;
  const boardPart = fen.split(' ')[0];
  const ranks = boardPart.split('/');
  
  const pieceSymbols: Record<string, string> = {
    'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
    'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔',
  };

  ranks.forEach((rank, rankIdx) => {
    let fileIdx = 0;
    for (const char of rank) {
      if (/\d/.test(char)) {
        fileIdx += parseInt(char, 10);
      } else if (/[prnbqkPRNBQK]/.test(char)) {
        const x = fileIdx * squareSize + squareSize / 2;
        const y = (7 - rankIdx) * squareSize + squareSize / 2;
        
        ctx.font = '40px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = char === char.toUpperCase() ? '#FF4500' : '#FFD700';
        ctx.fillText(pieceSymbols[char], x, y);
        
        fileIdx++;
      }
    }
  });
}

function drawArrows(
  svg: SVGSVGElement,
  arrows: {
    from: string;
    to: string;
    color: string;
    width: number;
  }[],
  size: number
) {
  const squareSize = size / 8;
  const svgNS = 'http://www.w3.org/2000/svg';
  
  arrows.forEach((arrow) => {
    const [fromFile, fromRank] = arrow.from.split('');
    const [toFile, toRank] = arrow.to.split('');
    
    const fromX = parseInt(fromFile, 36) * squareSize;
    const fromY = (7 - parseInt(fromRank, 36)) * squareSize;
    
    const toX = parseInt(toFile, 36) * squareSize;
    const toY = (7 - parseInt(toRank, 36)) * squareSize;
    
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', `M ${fromX} ${fromY} L ${toX} ${toY}`);
    path.setAttribute('stroke', arrow.color);
    path.setAttribute('stroke-width', `${arrow.width}`);
    path.setAttribute('marker-end', 'url(#arrowhead)');
    
    svg.appendChild(path);
  });
  
  // Define arrowhead marker
  const marker = document.createElementNS(svgNS, 'defs');
  const markerPath = document.createElementNS(svgNS, 'marker');
  markerPath.setAttribute('id', 'arrowhead');
  markerPath.setAttribute('markerWidth', '10');
  markerPath.setAttribute('markerHeight', '7');
  markerPath.setAttribute('refX', '10');
  markerPath.setAttribute('refY', '3.5');
  markerPath.setAttribute('orient', 'auto');
  markerPath.setAttribute('markerUnits', 'strokeWidth');
  markerPath.innerHTML = '<path d="M 0 0 L 10 3.5 L 0 7 z" fill="black" />';
  
  marker.appendChild(markerPath);
  svg.appendChild(marker);
}

function pixelToSquare(x: number, y: number, canvas: HTMLCanvasElement, size: number): string {
  const rect = canvas.getBoundingClientRect();
  const canvasX = x - rect.left;
  const canvasY = y - rect.top;
  
  const squareSize = size / 8;
  const file = Math.floor((canvasX / size) * 8);
  const rank = Math.floor((canvasY / size) * 8);
  
  // Clamp to valid range
  const validFile = Math.max(0, Math.min(7, file));
  const validRank = Math.max(0, Math.min(7, rank));
  
  return `${String.fromCharCode(97 + validFile)}${8 - validRank}`;
}
