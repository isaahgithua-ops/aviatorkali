
'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';

const COLORS = {
  bg: '#06080d',
  bgTop: '#0c1220',
  green: '#ff2d55',
  red: '#ff2147',
  yellow: '#f3a60c',
  white: '#ff335f',
  dimWhite: 'rgba(255,255,255,0.65)',
  gridLine: 'rgba(255,255,255,0.04)',
  pathGlow: 'rgba(255,33,71,0.42)',
};

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const phase = useGameStore((s) => s.phase);
  const multiplier = useGameStore((s) => s.multiplier);
  const crashPoint = useGameStore((s) => s.crashPoint);
  const bettingDuration = useGameStore((s) => s.bettingDuration);
  const bettingStartedAt = useGameStore((s) => s.bettingStartedAt);
  const serverSeed = useGameStore((s) => s.serverSeed);
  const nonce = useGameStore((s) => s.nonce);

  // Compute bezier progress (0..1) from multiplier
  // multiplier grows from 1.00 upward; map to a visual progress
  const getFlightProgress = useCallback((m: number) => {
    // Use logarithmic scale so early growth is visible
    const raw = Math.log(Math.max(m, 1)) / Math.log(50); // 50x = full width
    return Math.min(raw, 1);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // --- Background gradient ---
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, COLORS.bgTop);
    grad.addColorStop(1, COLORS.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative radial rays
    ctx.save();
    ctx.translate(0, H);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.015)';
      const a1 = (-Math.PI / 2.1) + (i * Math.PI) / 24;
      const a2 = (-Math.PI / 2.1) + ((i + 1) * Math.PI) / 24;
      ctx.lineTo(Math.cos(a1) * W * 1.8, Math.sin(a1) * H * 2);
      ctx.lineTo(Math.cos(a2) * W * 1.8, Math.sin(a2) * H * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // --- Grid lines ---
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Header strip
    ctx.fillStyle = 'rgba(243,166,12,0.86)';
    ctx.fillRect(0, 0, W, 22);
    ctx.fillStyle = '#fff6d5';
    ctx.font = `bold ${Math.round(W * 0.022)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FUN MODE', W / 2, 11);

    if (phase === 'betting' || phase === 'idle') {
      drawBettingPhase(ctx, W, H);
    } else if (phase === 'flying') {
      drawFlyingPhase(ctx, W, H);
    } else if (phase === 'crashed') {
      drawCrashedPhase(ctx, W, H);
    }
  }, [phase, multiplier, crashPoint, bettingDuration, bettingStartedAt, serverSeed, nonce]); // eslint-disable-line

  function drawBettingPhase(ctx: CanvasRenderingContext2D, W: number, H: number) {
    // Countdown timer
    let countdown = 0;
    if (bettingStartedAt !== null) {
      const elapsed = Date.now() - bettingStartedAt;
      countdown = Math.max(0, (bettingDuration - elapsed) / 1000);
    } else {
      countdown = bettingDuration / 1000;
    }

    // Plane sitting at origin
    drawPlane(ctx, 60, H - 52, 0);

    // "Starting in X.Xs"
    ctx.fillStyle = COLORS.yellow;
    ctx.font = `bold ${Math.round(W * 0.045)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Starting in ${countdown.toFixed(1)}s`, W / 2, H / 2 + 10);

    ctx.fillStyle = COLORS.dimWhite;
    ctx.font = `${Math.round(W * 0.022)}px monospace`;
    ctx.fillText('Place your bets!', W / 2, H / 2 + Math.round(W * 0.055) + 10);
  }

  function drawFlyingPhase(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const progress = getFlightProgress(multiplier);

    // Bezier control points: start bottom-left, curve up-right
    const startX = 60;
    const startY = H - 52;
    const cp1X = W * 0.3;
    const cp1Y = H - 52;
    const cp2X = W * 0.7;
    const cp2Y = H * 0.32;
    const endX = W - 60;
    const endY = 76;

    // Build sampled points once for stroke + area fill.
    const steps = 70;
    const pts: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * progress;
      pts.push(cubicBezier(t, startX, startY, cp1X, cp1Y, cp2X, cp2Y, endX, endY));
    }

    // Red flight area under curve.
    const last = pts[pts.length - 1];
    const area = ctx.createLinearGradient(0, startY, 0, 0);
    area.addColorStop(0, 'rgba(195,0,35,0.62)');
    area.addColorStop(1, 'rgba(255,33,71,0.14)');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(last.x, startY);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();
    ctx.restore();

    // Draw flight path up to current progress.
    ctx.save();
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.pathGlow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.stroke();
    ctx.restore();

    // Current plane position.
    const planePos = pts[pts.length - 1];
    const prevPos = pts[Math.max(0, pts.length - 3)];
    const angle = Math.atan2(planePos.y - prevPos.y, planePos.x - prevPos.x);
    drawPlane(ctx, planePos.x, planePos.y, angle);

    // Multiplier display.
    ctx.fillStyle = '#f3f6ff';
    ctx.font = `bold ${Math.round(W * 0.09)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(149,95,255,0.8)';
    ctx.shadowBlur = 26;
    ctx.fillText(`${multiplier.toFixed(2)}x`, W / 2, H / 2 + 14);
    ctx.shadowBlur = 0;
  }

  function drawCrashedPhase(ctx: CanvasRenderingContext2D, W: number, H: number) {
    // Red overlay
    ctx.fillStyle = 'rgba(239,68,68,0.15)';
    ctx.fillRect(0, 0, W, H);

    // "FLEW AWAY!" text
    ctx.fillStyle = COLORS.red;
    ctx.font = `bold ${Math.round(W * 0.07)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.red;
    ctx.shadowBlur = 24;
    ctx.fillText('FLEW AWAY!', W / 2, H / 2 - Math.round(H * 0.12) + 8);
    ctx.shadowBlur = 0;

    // Final crash point
    const cp = crashPoint ?? 0;
    ctx.fillStyle = COLORS.red;
    ctx.font = `bold ${Math.round(W * 0.1)}px monospace`;
    ctx.fillText(`${cp.toFixed(2)}x`, W / 2, H / 2 + 12);

    // Provably fair info
    if (serverSeed !== null && nonce !== null) {
      ctx.fillStyle = COLORS.dimWhite;
      ctx.font = `${Math.round(W * 0.018)}px monospace`;
      ctx.fillText(`Seed: ${serverSeed}`, W / 2, H / 2 + Math.round(H * 0.14) + 12);
      ctx.fillText(`Nonce: ${nonce}`, W / 2, H / 2 + Math.round(H * 0.14) + Math.round(W * 0.025) + 12);
    }
  }

  function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const size = 30;
    ctx.fillStyle = COLORS.white;
    ctx.strokeStyle = '#3e0010';
    ctx.lineWidth = 1.2;
    ctx.shadowColor = COLORS.green;
    ctx.shadowBlur = 14;

    // Body
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.62, -size * 0.28);
    ctx.lineTo(-size * 0.38, 0);
    ctx.lineTo(-size * 0.62, size * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.18, -size * 0.68);
    ctx.lineTo(-size * 0.48, -size * 0.68);
    ctx.lineTo(-size * 0.38, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail
    ctx.beginPath();
    ctx.moveTo(-size * 0.4, 0);
    ctx.lineTo(-size * 0.56, -size * 0.38);
    ctx.lineTo(-size * 0.6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function cubicBezier(
    t: number,
    x0: number, y0: number,
    x1: number, y1: number,
    x2: number, y2: number,
    x3: number, y3: number
  ) {
    const mt = 1 - t;
    const x = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
    const y = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
    return { x, y };
  }

  // Animation loop
  useEffect(() => {
    let running = true;

    const loop = () => {
      if (!running) return;
      draw();
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [draw]);

  // ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        canvas.width = width;
        canvas.height = 400;
      }
    });

    observer.observe(container);

    // Initial size
    canvas.width = container.clientWidth;
    canvas.height = 400;

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-xl overflow-hidden"
      style={{ height: 400, border: '1px solid #2a3448', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.02)' }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '400px' }}
      />
    </div>
  );
}
