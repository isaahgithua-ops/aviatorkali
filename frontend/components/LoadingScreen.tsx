
'use client';
import { useEffect, useMemo, useState } from 'react';

interface Props {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: Props) {
  const [progress, setProgress] = useState(0);
  const [dotStep, setDotStep] = useState(0);
  const [boostLoading, setBoostLoading] = useState(false);
  const dots = useMemo(() => '.'.repeat(dotStep), [dotStep]);

  useEffect(() => {
    const dotTimer = setInterval(() => {
      setDotStep((prev) => (prev + 1) % 4);
    }, 400);

    return () => clearInterval(dotTimer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(onComplete, 300);
          return 100;
        }

        const step = boostLoading ? Math.random() * 8 + 5 : Math.random() * 4 + 2;
        return Math.min(100, prev + step);
      });
    }, 180);

    return () => clearInterval(timer);
  }, [boostLoading, onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-4"
      style={{
        background:
          'radial-gradient(circle at 50% 30%, rgba(34,48,102,0.45) 0%, rgba(9,14,40,0.96) 58%, #050814 100%)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'repeating-linear-gradient(-12deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 56px)',
        }}
      />

      <div className="relative w-full max-w-[460px] rounded-3xl px-6 py-8 text-center" style={{ background: 'rgba(8, 13, 32, 0.72)', border: '1px solid rgba(120,138,212,0.2)' }}>
        <h1 className="text-4xl sm:text-5xl font-black italic text-[#ff4b79]">AVIATOR</h1>
        <p className="mt-1 text-[11px] sm:text-sm tracking-[0.35em] uppercase text-slate-400">Official Crash Game</p>

        <div className="mt-6 h-3 w-full overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }}>
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${Math.round(progress)}%`,
              background: 'linear-gradient(90deg, #ff3b5f 0%, #ff8f42 45%, #29d665 100%)',
              boxShadow: '0 0 16px rgba(255,80,98,0.45)',
            }}
          />
        </div>

        <p className="mt-3 text-sm text-slate-500">{Math.round(progress)}%</p>
        <p className="mt-2 text-base sm:text-lg text-slate-400">Loading game{dots}</p>

        <button
          type="button"
          onClick={() => setBoostLoading((v) => !v)}
          className="mx-auto mt-6 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full text-xs sm:text-sm font-bold tracking-wide text-[#d9f6d8] transition-transform active:scale-95"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #1f5c1f 0%, #153b15 60%, #0f2b0f 100%)',
            border: '1px solid rgba(117, 255, 117, 0.45)',
            boxShadow: boostLoading
              ? '0 0 28px rgba(106,255,133,0.55), inset 0 0 14px rgba(31,255,105,0.35)'
              : '0 0 16px rgba(106,255,133,0.25)',
          }}
        >
          SPRIBE
        </button>

        <p className="mt-2 text-[11px] sm:text-xs text-slate-500">Tap SPRIBE to speed up loading</p>
      </div>
    </div>
  );
}
