
'use client';

import { useEffect, useRef } from 'react';
import { useGameStore } from '@/store/gameStore';

type FlightPoint = { x: number; y: number };

export default function GameCanvasNew() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const smoothMultiplierRef = useRef(1);
  const planePosRef = useRef({ x: 0, y: 0 });
  const planeAngleRef = useRef(-0.12);
  const initializedFlightRef = useRef(false);

  const planeSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const propAnchorRef = useRef<{ x: number; y: number; radius: number }>({ x: 0.92, y: 0.5, radius: 0.18 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    let propAngle = 0;
    let raysRotation = 0;

    // Load the hand-drawn plane sketch, tint to pink/red, knock out white background.
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/plane-sketch.png';
    img.onerror = () => {
      console.warn('[Aviator] plane-sketch.png failed to load; using fallback silhouette');
      planeSpriteRef.current = buildFallbackSprite();
    };
    img.onload = () => {
      try {
        const work = document.createElement('canvas');
        work.width = img.width;
        work.height = img.height;
        const wctx = work.getContext('2d');
        if (!wctx) {
          planeSpriteRef.current = buildFallbackSprite();
          return;
        }
        wctx.drawImage(img, 0, 0);
        const data = wctx.getImageData(0, 0, work.width, work.height);
        const px = data.data;
      let minX = work.width, minY = work.height, maxX = 0, maxY = 0;
      for (let y = 0; y < work.height; y++) {
        for (let x = 0; x < work.width; x++) {
          const i = (y * work.width + x) * 4;
          const r = px[i], g = px[i + 1], b = px[i + 2];
          const lum = (r + g + b) / 3;
          if (lum > 235) {
            // background → transparent
            px[i + 3] = 0;
          } else {
            // ink line → bright pink/red (#ff2952), keep darkness as alpha
            const inkStrength = 1 - lum / 235;
            px[i] = 255;
            px[i + 1] = 41;
            px[i + 2] = 82;
            px[i + 3] = Math.round(255 * Math.min(1, inkStrength * 1.2));
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
        wctx.putImageData(data, 0, 0);
        const pad = 24;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(work.width, maxX + pad);
        maxY = Math.min(work.height, maxY + pad);
        const cw = Math.max(1, maxX - minX);
        const ch = Math.max(1, maxY - minY);
        const sprite = document.createElement('canvas');
        sprite.width = cw;
        sprite.height = ch;
        const sctx = sprite.getContext('2d');
        if (!sctx) {
          planeSpriteRef.current = buildFallbackSprite();
          return;
        }
        sctx.drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);
        planeSpriteRef.current = sprite;
        propAnchorRef.current = { x: 0.93, y: 0.42, radius: 0.22 };
      } catch (err) {
        console.warn('[Aviator] sprite processing failed, using fallback', err);
        planeSpriteRef.current = buildFallbackSprite();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };

    const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

    const drawBackdrop = (w: number, h: number, animate: boolean, dt: number) => {
      ctx.fillStyle = '#05070b';
      ctx.fillRect(0, 0, w, h);

      if (animate) {
        raysRotation = (raysRotation + dt * 0.0003) % (Math.PI * 2);
      }

      ctx.save();
      ctx.translate(0, h);
      ctx.rotate(raysRotation);

      const stripeCount = w < 640 ? 28 : 40;
      const spread = Math.PI * 2;
      const radius = Math.sqrt(w * w + h * h) * 2;
      const stripeWidth = spread / stripeCount;

      for (let i = 0; i < stripeCount; i++) {
        const a1 = i * stripeWidth;
        const a2 = a1 + stripeWidth * 0.52;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
        ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(17, 22, 32, 0.92)' : 'rgba(7, 10, 16, 0.92)';
        ctx.fill();
      }

      ctx.restore();

      const centerGlow = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.62);
      centerGlow.addColorStop(0, 'rgba(34, 58, 122, 0.18)');
      centerGlow.addColorStop(1, 'rgba(34, 58, 122, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, w, h);
    };

    const getCurvePoint = (w: number, h: number, progress: number): FlightPoint => {
      const marginX = Math.max(18, w * 0.02);
      const floorY = h - Math.max(20, h * 0.06);
      const graphW = w - marginX * 2;
      const graphH = h * 0.78;
      const t = clamp(progress, 0, 0.97);
      return {
        x: marginX + t * graphW,
        y: floorY - Math.pow(t, 2.4) * graphH,
      };
    };

    const drawCurve = (w: number, h: number, progress: number) => {
      const floorY = h - Math.max(20, h * 0.06);
      const steps = w < 900 ? 80 : 120;

      ctx.beginPath();
      const start = getCurvePoint(w, h, 0);
      ctx.moveTo(start.x, floorY);
      ctx.lineTo(start.x, start.y);

      let end = start;
      for (let i = 1; i <= steps * progress; i++) {
        const p = getCurvePoint(w, h, i / steps);
        ctx.lineTo(p.x, p.y);
        end = p;
      }

      ctx.lineTo(end.x, floorY);
      ctx.closePath();

      const fill = ctx.createLinearGradient(0, floorY, 0, 0);
      fill.addColorStop(0, 'rgba(130, 0, 18, 0.88)');
      fill.addColorStop(0.35, 'rgba(185, 10, 42, 0.72)');
      fill.addColorStop(1, 'rgba(255, 45, 96, 0.18)');
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (let i = 1; i <= steps * progress; i++) {
        const p = getCurvePoint(w, h, i / steps);
        ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = '#ff1d4d';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 29, 77, 0.38)';
      ctx.lineWidth = 12;
      ctx.stroke();

      return end;
    };

    const draw = () => {
      const frameNow = performance.now();
      const dt = Math.min(64, Math.max(0, frameNow - lastFrameTime));
      lastFrameTime = frameNow;
      const now = Date.now();
      const { phase, multiplier, crashPoint, bettingDuration, bettingStartedAt } = useGameStore.getState();

      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const isFlying = phase === 'flying';
      const shouldAnimateRays = phase === 'flying';

      ctx.clearRect(0, 0, w, h);
      drawBackdrop(w, h, shouldAnimateRays, dt);

      propAngle += shouldAnimateRays ? 0.42 : 0.08;

      let planePos: FlightPoint = getCurvePoint(w, h, 0);
      let planeAngle = -0.12;
      let planeScale = w < 700 ? 0.62 : 0.72;

      if (phase === 'betting') {
        initializedFlightRef.current = false;
        const elapsed = bettingStartedAt ? now - bettingStartedAt : 0;
        const progress = clamp(elapsed / Math.max(bettingDuration, 1), 0, 1);
        smoothMultiplierRef.current = 1;

        const launchGlow = ctx.createRadialGradient(0, h, 0, 0, h, w * 0.36);
        launchGlow.addColorStop(0, 'rgba(255, 34, 86, 0.25)');
        launchGlow.addColorStop(1, 'rgba(255, 34, 86, 0)');
        ctx.fillStyle = launchGlow;
        ctx.fillRect(0, h - 180, w * 0.45, 180);

        const launchFloor = h - Math.max(20, h * 0.06);
        ctx.fillStyle = 'rgba(255, 34, 86, 0.36)';
        ctx.fillRect(0, launchFloor - 24, Math.max(145, w * 0.19), 24);

        ctx.save();
        ctx.shadowColor = 'rgba(255,255,255,0.45)';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#ff0058';
        ctx.font = `700 ${Math.max(20, Math.min(34, w * 0.038))}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('AVIATOR', w * 0.5, h * 0.405);
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = `600 ${Math.max(10, Math.min(16, w * 0.018))}px Arial`;
        ctx.fillText('OFFICIAL CRASH GAME', w * 0.5, h * 0.45);
        ctx.restore();

        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.font = `700 ${Math.max(15, Math.min(24, w * 0.024))}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('WAITING FOR NEXT ROUND', w * 0.5, h * 0.57);

        const barW = Math.min(260, w * 0.42);
        const barX = w * 0.5 - barW * 0.5;
        const barY = h * 0.615;
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(barX, barY, barW, 6);
        ctx.fillStyle = '#ff1d4d';
        ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * progress), 4);

        planePos = {
          x: 86 + Math.sin(now / 220) * 4,
          y: launchFloor - 18 + Math.cos(now / 240) * 2,
        };
        planeAngle = -0.16;
      }

      if (phase === 'flying') {
        // Frame-rate independent exponential smoothing: alpha = 1 - e^(-rate*dt)
        // gives identical feel on 30/60/120/144Hz displays. Rates in 1/sec.
        const dtSec = dt / 1000;
        const multAlpha = 1 - Math.exp(-7 * dtSec);   // ~7/sec: brisk multiplier catch-up
        const posAlpha  = 1 - Math.exp(-9 * dtSec);   // ~9/sec: snappier than mult so plane leads
        const angAlpha  = 1 - Math.exp(-6 * dtSec);   // ~6/sec: angle eases a touch slower
        smoothMultiplierRef.current += (multiplier - smoothMultiplierRef.current) * multAlpha;
        const renderMultiplier = Math.max(1, smoothMultiplierRef.current);
        const progress = clamp(1 - 1 / Math.pow(renderMultiplier, 1.55), 0, 0.97);
        drawCurve(w, h, progress);
        // Use the continuous curve formula (not the discretely-sampled fill
        // path) for the plane's target so motion stays buttery near the cap
        const current = getCurvePoint(w, h, progress);
        const prev = getCurvePoint(w, h, Math.max(0, progress - 0.012));
        const targetAngle = Math.atan2(current.y - prev.y, current.x - prev.x);
        if (!initializedFlightRef.current) {
          planePosRef.current = current;
          planeAngleRef.current = targetAngle;
          initializedFlightRef.current = true;
        } else {
          planePosRef.current.x += (current.x - planePosRef.current.x) * posAlpha;
          planePosRef.current.y += (current.y - planePosRef.current.y) * posAlpha;
          // Shortest-arc angle blend so the plane never "spins the long way"
          let da = targetAngle - planeAngleRef.current;
          while (da >  Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          planeAngleRef.current += da * angAlpha;
        }
        planePos = { ...planePosRef.current };
        planeAngle = planeAngleRef.current;
        planeScale = w < 700 ? 0.62 : 0.72;

        // Subtle hover bob + sway so the plane never looks frozen, especially
        // once it parks near the top-right corner at high multipliers
        const bobAmp = w < 700 ? 3.2 : 4.5;
        const swayAmp = w < 700 ? 1.8 : 2.6;
        planePos.x += Math.sin(now / 280) * swayAmp;
        planePos.y += Math.sin(now / 210) * bobAmp;

        // Keep the rendered plane fully inside the canvas (mobile + high
        // multipliers). Pads cover the worst-case rotated sprite extents at
        // the max tilt clamp. We only clamp the local render copy — never
        // planePosRef — so the smoothing lerp is unaffected. Clamp runs
        // AFTER the bob so the wobble can never push the sprite off-screen.
        const spriteW = w < 700 ? 96 : 134;
        const padRight = spriteW * 1.05;
        const padTop = spriteW * 0.95;
        planePos.x = Math.min(planePos.x, w - padRight);
        planePos.y = Math.max(planePos.y, padTop);

        ctx.save();
        ctx.shadowColor = 'rgba(255,255,255,0.9)';
        ctx.shadowBlur = 56;
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.max(56, Math.min(128, w * 0.15))}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText(`${renderMultiplier.toFixed(2)}x`, w * 0.5, h * 0.5);
        ctx.restore();
      }

      if (phase === 'crashed') {
        smoothMultiplierRef.current = crashPoint || multiplier;
        planePosRef.current = planePos;
        planeAngleRef.current = planeAngle;
        initializedFlightRef.current = false;
        drawCurve(w, h, 0.96);
        ctx.fillStyle = `rgba(160, 0, 0, ${0.16 + Math.sin(now / 90) * 0.06})`;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.shadowColor = 'rgba(255, 20, 80, 0.9)';
        ctx.shadowBlur = 40;
        ctx.fillStyle = '#ff1f4f';
        ctx.font = `700 ${Math.max(28, Math.min(58, w * 0.06))}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('FLEW AWAY!', w * 0.5, h * 0.43);
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.max(34, Math.min(74, w * 0.084))}px Arial`;
        ctx.fillText(`${(crashPoint || multiplier).toFixed(2)}x`, w * 0.5, h * 0.56);
      } else {
        drawPlaneSprite(ctx, planeSpriteRef.current, propAnchorRef.current, {
          x: planePos.x,
          y: planePos.y,
          angle: Math.max(planeAngle, -0.32),
          propAngle,
          isFlying,
          targetWidth: w < 700 ? 96 : 134,
        });
      }

      animRef.current = requestAnimationFrame(draw);
    };

    resize();
    let lastFrameTime = performance.now();
    window.addEventListener('resize', resize);
    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: '#06080c' }}>
      <canvas ref={canvasRef} className="block w-full h-[255px] sm:h-[390px] lg:h-[480px] xl:h-[560px]" />
    </div>
  );
}


function drawPlaneSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  propAnchor: { x: number; y: number; radius: number },
  {
    x,
    y,
    angle,
    propAngle,
    isFlying,
    targetWidth,
  }: { x: number; y: number; angle: number; propAngle: number; isFlying: boolean; targetWidth: number }
) {
  if (!sprite) return;

  const scale = targetWidth / sprite.width;
  const dw = sprite.width * scale;
  const dh = sprite.height * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // soft red glow under the plane
  if (isFlying) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, dw * 0.55);
    glow.addColorStop(0, 'rgba(255, 41, 82, 0.28)');
    glow.addColorStop(1, 'rgba(255, 41, 82, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, dw * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // plane sprite — shifted so the very back tip (tail) sits at the translate
  // origin (curve tip), and the belly hovers just above the curve line
  const offsetX = -dw * 0.02;
  const offsetY = -dh * 0.78;
  ctx.drawImage(sprite, offsetX, offsetY, dw, dh);

  // spinning propeller overlay on top of the static drawn propeller
  const px = offsetX + dw * propAnchor.x;
  const py = offsetY + dh * propAnchor.y;
  const pr = dh * propAnchor.radius;

  ctx.save();
  ctx.translate(px, py);

  if (isFlying) {
    // translucent motion-blur disc to mask the static prop
    const disc = ctx.createRadialGradient(0, 0, 0, 0, 0, pr);
    disc.addColorStop(0, 'rgba(255, 41, 82, 0.55)');
    disc.addColorStop(0.75, 'rgba(255, 41, 82, 0.32)');
    disc.addColorStop(1, 'rgba(255, 41, 82, 0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();

    // spinning blade streaks
    ctx.rotate(propAngle);
    ctx.strokeStyle = 'rgba(40, 4, 12, 0.55)';
    ctx.lineWidth = Math.max(1.4, pr * 0.09);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -pr * 0.95);
      ctx.lineTo(0, pr * 0.05);
      ctx.stroke();
      ctx.restore();
    }
    // hub
    ctx.fillStyle = '#3a0610';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, pr * 0.18), 0, Math.PI * 2);
    ctx.fill();
  } else {
    // idle: slow rotation of just the visible static blade outline
    ctx.rotate(propAngle * 0.25);
    ctx.fillStyle = 'rgba(255, 41, 82, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

function buildFallbackSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 140;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = '#ff2952';
  g.strokeStyle = '#1a0408';
  g.lineWidth = 3;
  g.lineJoin = 'round';
  // fuselage
  g.beginPath();
  g.moveTo(30, 80);
  g.bezierCurveTo(50, 60, 110, 50, 170, 65);
  g.bezierCurveTo(195, 70, 200, 80, 195, 88);
  g.bezierCurveTo(130, 100, 70, 100, 30, 90);
  g.closePath();
  g.fill();
  g.stroke();
  // tail fin
  g.beginPath();
  g.moveTo(38, 70);
  g.lineTo(22, 40);
  g.lineTo(60, 60);
  g.closePath();
  g.fill();
  g.stroke();
  // top wing
  g.beginPath();
  g.moveTo(80, 60);
  g.bezierCurveTo(100, 30, 140, 30, 150, 60);
  g.closePath();
  g.fill();
  g.stroke();
  // window X
  g.fillStyle = '#0d0306';
  g.beginPath();
  g.arc(150, 75, 8, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(146, 71);
  g.lineTo(154, 79);
  g.moveTo(154, 71);
  g.lineTo(146, 79);
  g.stroke();
  return c;
}
