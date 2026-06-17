import { useAppStore } from '../store/appStore';

const DECO_CLASS = 'coach-deco';
const ARROW_CLASS = 'coach-arrow';

function getOverlay(): SVGSVGElement | null {
  const panel = document.querySelector('#board-panel');
  if (!panel) return null;
  return panel.querySelector('svg') as SVGSVGElement | null;
}

function getBoardSize(): number {
  const panel = document.querySelector('#board-panel');
  if (!panel) return 600;
  return Math.floor(Math.min(panel.clientWidth, panel.clientHeight));
}

function toSvgCoords(sqName: string, flipped: boolean, size: number) {
  const sq = size / 8;
  const file = sqName.charCodeAt(0) - 97;
  const rank = 8 - parseInt(sqName[1]);
  return {
    x: (flipped ? 7 - file : file) * sq,
    y: (flipped ? 7 - rank : rank) * sq,
  };
}

function getFlipped(): boolean {
  return useAppStore.getState().flipped;
}

export function clearCoachDecorations() {
  const svg = getOverlay();
  if (!svg) return;
  svg.querySelectorAll(`.${DECO_CLASS}, .${ARROW_CLASS}, #coach-arrow-defs`).forEach((el) => el.remove());
}

export function highlightSquares(squares: string[], color = 'rgba(100, 180, 255, 0.45)') {
  clearCoachDecorations();
  const svg = getOverlay();
  if (!svg || squares.length === 0) return;

  const size = getBoardSize();
  const sq = size / 8;
  const flipped = getFlipped();
  const ns = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(ns, 'g');
  g.setAttribute('class', DECO_CLASS);

  for (const sqName of squares) {
    const { x, y } = toSvgCoords(sqName, flipped, size);
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String(y));
    r.setAttribute('width', String(sq));
    r.setAttribute('height', String(sq));
    r.setAttribute('fill', color);
    r.setAttribute('rx', '4');
    g.appendChild(r);
  }

  svg.appendChild(g);
}

export function drawCoachArrow(from: string, to: string, color = '#60a5fa', width = 4) {
  const svg = getOverlay();
  if (!svg) return;

  const size = getBoardSize();
  const sq = size / 8;
  const flipped = getFlipped();
  const ns = 'http://www.w3.org/2000/svg';
  const a = toSvgCoords(from, flipped, size);
  const b = toSvgCoords(to, flipped, size);

  if (!svg.querySelector('#coach-arrow-defs')) {
    const defs = document.createElementNS(ns, 'defs');
    defs.setAttribute('id', 'coach-arrow-defs');
    const marker = document.createElementNS(ns, 'marker');
    marker.setAttribute('id', 'coach-arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '7');
    marker.setAttribute('refX', '10');
    marker.setAttribute('refY', '3.5');
    marker.setAttribute('orient', 'auto');
    marker.setAttribute('markerUnits', 'strokeWidth');
    marker.innerHTML = '<path d="M0 0 L10 3.5 L0 7z" fill="currentColor"/>';
    defs.appendChild(marker);
    svg.appendChild(defs);
  }

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('class', ARROW_CLASS);
  path.setAttribute('d', `M${a.x + sq / 2} ${a.y + sq / 2} L${b.x + sq / 2} ${b.y + sq / 2}`);
  path.setAttribute('stroke', color);
  path.setAttribute('stroke-width', String(width));
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('marker-end', 'url(#coach-arrowhead)');
  svg.appendChild(path);
}

export function highlightWithArrow(from: string, to: string) {
  highlightSquares([to], 'rgba(100, 180, 255, 0.45)');
  drawCoachArrow(from, to);
}
