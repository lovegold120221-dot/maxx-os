import { useEffect, useRef } from 'react';

interface WordmarkProps {
  size?: number;
  className?: string;
}

/** Lowercase "max" with the ember dot. Never caps, never with "OS". */
export function Wordmark({ size = 22, className = '' }: WordmarkProps) {
  const dotSize = Math.max(4, Math.round(size * 0.16));
  return (
    <span
      aria-label="Max"
      className={`font-display inline-flex items-start font-semibold tracking-[-0.02em] text-[#F3EFE9] select-none whitespace-nowrap shrink-0 leading-none ${className}`}
      style={{ fontSize: `${size}px` }}
    >
      max
      <span
        aria-hidden="true"
        className="inline-block rounded-full bg-[#FF8A3D]"
        style={{
          width: `${dotSize}px`,
          height: `${dotSize}px`,
          marginLeft: `${Math.max(2, Math.round(size * 0.06))}px`,
          marginTop: `${Math.round(size * 0.14)}px`,
        }}
      />
    </span>
  );
}

/** The Ember Orb on its dark circle mark. */
export function EmberMark({ size = 48, className = '' }: { size?: number; className?: string }) {
  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[#0B0C0E] border border-[#F3EFE9]/10 ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className="rounded-full"
        style={{
          width: size * 0.62,
          height: size * 0.62,
          background:
            'radial-gradient(circle at 35% 32%, #FFF1DD 0%, #FFC48A 22%, #FF8A3D 55%, #E2557A 80%, #8A3FA0 94%, #3A1A55 100%)',
          boxShadow: `0 0 ${size * 0.35}px rgba(255, 138, 61, 0.45)`,
        }}
      />
    </div>
  );
}

/** Mark and wordmark side by side. For About screen. */
export function Lockup() {
  return (
    <div className="flex items-center gap-5">
      <EmberMark size={92} />
      <Wordmark size={46} />
    </div>
  );
}

interface EmberOrbProps {
  active: boolean;
  level: number;
  hasError: boolean;
  name: string;
  onClick: () => void;
}

/** Exact canvas port of Orb() from OrbScreen.kt and emberOrb() from Brand.kt. */
export function EmberOrb({ active, level, hasError, name, onClick }: EmberOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ active, level, hasError });
  propsRef.current = { active, level, hasError };

  const sizePx = active ? 168 : 228;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = sizePx * dpr;
    canvas.height = sizePx * dpr;

    let raf = 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let smoothLevel = 0;

    const draw = (now: number) => {
      const { active: isActive, level: targetLevel, hasError: isErr } = propsRef.current;
      smoothLevel += (targetLevel - smoothLevel) * 0.18;

      const t = (now - start) / 1000;
      const breath = reduced ? 0 : (Math.sin((t * Math.PI * 2) / 5.6) + 1) / 2;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const outer = Math.min(w, h) / 2;
      const r = outer * 0.58 * (1 + smoothLevel * 0.1 + breath * 0.015);
      const u = r / 21;

      ctx.clearRect(0, 0, w, h);

      // Ambient glow
      const glowAlpha = isErr ? 0.12 : isActive ? 0.45 : 0.25;
      const ambient = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, outer);
      ambient.addColorStop(0, `rgba(255, 138, 61, ${glowAlpha})`);
      ambient.addColorStop(0.55, `rgba(226, 85, 122, ${glowAlpha * 0.3})`);
      ambient.addColorStop(1, 'rgba(255, 138, 61, 0)');
      ctx.fillStyle = ambient;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.fill();

      // Main orb radial gradient
      const orbGrad = ctx.createRadialGradient(
        cx - 6 * u,
        cy - 7 * u,
        0,
        cx - 6 * u,
        cy - 7 * u,
        30 * u
      );
      orbGrad.addColorStop(0, '#FFF1DD');
      orbGrad.addColorStop(0.22, '#FFC48A');
      orbGrad.addColorStop(0.55, '#FF8A3D');
      orbGrad.addColorStop(0.8, '#E2557A');
      orbGrad.addColorStop(0.94, '#8A3FA0');
      orbGrad.addColorStop(1, '#3A1A55');

      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Specular spot
      const sx = cx - 7 * u;
      const sy = cy - 8.5 * u;
      const spotGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 7 * u);
      spotGrad.addColorStop(0, 'rgba(243, 239, 233, 0.75)');
      spotGrad.addColorStop(1, 'rgba(243, 239, 233, 0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, 7 * u, 0, Math.PI * 2);
      ctx.fill();

      // Sweep-gradient rings
      const drawRing = (radius: number, width: number, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width * dpr;
        if (typeof ctx.createConicGradient === 'function') {
          const conic = ctx.createConicGradient(t * (isActive ? 0.55 : 0.12), cx, cy);
          conic.addColorStop(0, '#D9468F');
          conic.addColorStop(0.25, '#8A3FA0');
          conic.addColorStop(0.5, '#FFC48A');
          conic.addColorStop(0.75, '#FF8A3D');
          conic.addColorStop(1, '#D9468F');
          ctx.strokeStyle = conic;
        } else {
          ctx.strokeStyle = '#FF8A3D';
        }
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };

      drawRing(r * 1.17 + smoothLevel * 14 * dpr, 1.5, 0.8);
      drawRing(r * 1.36 + smoothLevel * 24 * dpr, 1.0, isActive ? 0.42 : 0.22);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [sizePx]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? `Stop session with ${name}` : `Talk to ${name}`}
      className="relative rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF8A3D] transition-transform duration-200 active:scale-95"
      style={{ width: sizePx, height: sizePx }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </button>
  );
}
