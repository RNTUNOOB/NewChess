import { useEffect, useMemo, useRef } from 'react';
import { useAppStore } from '../store/appStore';

export function TacticalVolatilityGraph() {
  const evalHistory = useAppStore((s) => s.evalHistory);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const points = useMemo(
    () => evalHistory.map((entry) => ({ x: entry.ply, y: entry.evalCp / 100 })),
    [evalHistory]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (points.length < 2) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px Arial';
      ctx.fillText('Waiting for evaluation...', 14, 24);
      return;
    }

    const xMin = Math.min(...points.map((p) => p.x));
    const xMax = Math.max(...points.map((p) => p.x));
    const yMin = Math.min(...points.map((p) => p.y));
    const yMax = Math.max(...points.map((p) => p.y));
    const padding = 20;

    const normalizeX = (x: number) =>
      padding + ((x - xMin) / Math.max(1, xMax - xMin)) * (width - padding * 2);
    const normalizeY = (y: number) =>
      height - padding - ((y - yMin) / Math.max(1, yMax - yMin)) * (height - padding * 2);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((point, index) => {
      const px = normalizeX(point.x);
      const py = normalizeY(point.y);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '12px Arial';
    ctx.fillText(`Ply ${points[points.length - 1].x}`, 12, 18);
    ctx.fillText(`Eval ${(points[points.length - 1].y).toFixed(2)}`, 12, 34);
  }, [points]);

  return (
    <section
      style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '24px',
        padding: '18px',
        minWidth: '280px',
      }}
    >
      <div style={{ color: '#cbd5e1', marginBottom: '12px', fontSize: '0.95rem' }}>
        Tactical Volatility
      </div>
      <canvas ref={canvasRef} width={360} height={200} style={{ width: '100%', borderRadius: '18px', background: '#020617' }} />
    </section>
  );
}
