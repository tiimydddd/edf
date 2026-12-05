import React, { useEffect, useRef } from 'react';

interface Block {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  color: string;
  protectedItem: boolean;
}

interface Props {
  blackHole: boolean;
  partTornado: boolean;
  lowGravity: boolean;
  spinRainbow: boolean;
  fakeNado: boolean;
  funRadius: number;
  shockwaveTick: number;
}

const BLOCK_COLORS = ['#94a3b8', '#64748b', '#cbd5e1', '#78716c', '#a8a29e', '#38bdf8'];

export const FunPhysicsSandbox: React.FC<Props> = ({
  blackHole,
  partTornado,
  lowGravity,
  spinRainbow,
  fakeNado,
  funRadius,
  shockwaveTick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    blackHole,
    partTornado,
    lowGravity,
    spinRainbow,
    fakeNado,
    funRadius,
  });
  stateRef.current = {
    blackHole,
    partTornado,
    lowGravity,
    spinRainbow,
    fakeNado,
    funRadius,
  };

  const centerRef = useRef({ x: 0.5, y: 0.55 });
  const shockRingRef = useRef<{ radius: number; alpha: number }>({ radius: 0, alpha: 0 });
  const blocksRef = useRef<Block[]>([]);

  useEffect(() => {
    const blocks: Block[] = [];
    for (let i = 0; i < 38; i++) {
      const isProtected = i < 2;
      blocks.push({
        x: 0.1 + Math.random() * 0.8,
        y: 0.15 + Math.random() * 0.72,
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
        size: isProtected ? 9 : 6 + Math.random() * 7,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 2,
        color: isProtected
          ? '#ef4444'
          : BLOCK_COLORS[i % BLOCK_COLORS.length],
        protectedItem: isProtected,
      });
    }
    blocksRef.current = blocks;
  }, []);

  useEffect(() => {
    if (shockwaveTick === 0) return;
    const canvas = canvasRef.current;
    const w = canvas?.clientWidth || 500;
    const h = canvas?.clientHeight || 192;
    const cx = centerRef.current.x * w;
    const cy = centerRef.current.y * h;
    shockRingRef.current = { radius: 8, alpha: 0.95 };

    for (const b of blocksRef.current) {
      if (b.protectedItem) continue;
      const bx = b.x * w;
      const by = b.y * h;
      const dx = bx - cx;
      const dy = by - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const impulse = 1.9 + Math.random() * 1.1;
      b.vx += (dx / dist) * impulse;
      b.vy += (dy / dist) * impulse - 0.6;
      b.vAngle = (Math.random() - 0.5) * 14;
    }
  }, [shockwaveTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 500;
      const h = canvas.clientHeight || 192;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Subtle horizon grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h - 22);
      ctx.lineTo(w, h - 22);
      ctx.stroke();

      const s = stateRef.current;
      const cx = centerRef.current.x * w;
      const cy = centerRef.current.y * h;
      const pullRadiusPx = (s.funRadius / 220) * Math.min(w, h) * 1.15;

      // Radius ring
      ctx.beginPath();
      ctx.arc(cx, cy, pullRadiusPx, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.18)';
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Fake 3D tornado funnel rings
      if (s.fakeNado || s.partTornado) {
        const t = now / 1000;
        for (let r = 0; r < 6; r++) {
          const ry = cy + 16 - r * 14;
          const rx = 12 + r * 7.5;
          const sway = Math.sin(t * 4 + r) * (r * 1.8);
          ctx.beginPath();
          ctx.ellipse(cx + sway, ry, rx, rx * 0.3, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(125, 211, 252, ${0.42 - r * 0.05})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      // Black hole core
      if (s.blackHole) {
        const holeY = cy - 18;
        const grad = ctx.createRadialGradient(cx, holeY, 4, cx, holeY, 34);
        grad.addColorStop(0, '#090514');
        grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.55)');
        grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, holeY, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, holeY, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#07040f';
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Rainbow spin aura
      if (s.spinRainbow) {
        const t = now / 1000;
        for (let k = 0; k < 6; k++) {
          const a = t * 8 + (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 10, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = `hsl(${(k * 60 + t * 180) % 360}, 92%, 65%)`;
          ctx.fill();
        }
      }

      // Shockwave ring
      if (shockRingRef.current.alpha > 0.02) {
        shockRingRef.current.radius += dt * 340;
        shockRingRef.current.alpha *= 0.91;
        ctx.beginPath();
        ctx.arc(cx, cy, shockRingRef.current.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(192, 132, 252, ${shockRingRef.current.alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Update & draw blocks
      const tSec = now / 1000;
      blocksRef.current.forEach((b, idx) => {
        let bx = b.x * w;
        let by = b.y * h;

        if (!b.protectedItem) {
          if (s.blackHole) {
            const holeY = cy - 18;
            const dx = cx - bx;
            const dy = holeY - by;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist <= pullRadiusPx + 35) {
              const tx = -dy / dist;
              const ty = dx / dist;
              b.vx += ((dx / dist) * 1.7 + tx * 2.2) * dt * 2.4;
              b.vy += ((dy / dist) * 1.7 + ty * 2.2) * dt * 2.4;
            }
          } else if (s.partTornado) {
            const slotY = cy + 16 - (idx % 9) * 10;
            const slotRad = 14 + (idx % 9) * 5.2;
            const ang = tSec * 4.6 + idx * 0.7;
            const targetX = cx + Math.cos(ang) * slotRad;
            const targetY = slotY + Math.sin(ang) * slotRad * 0.3;
            const dx = targetX - bx;
            const dy = targetY - by;
            b.vx += (dx / w) * dt * 16;
            b.vy += (dy / h) * dt * 16;
          } else {
            b.vy += (s.lowGravity ? 0.06 : 0.48) * dt;
          }
        } else {
          // Protected fragment gently floats
          b.vy += Math.sin(tSec * 2 + idx) * 0.015 * dt;
        }

        b.vx *= 0.96;
        b.vy *= 0.96;
        bx += b.vx * w * dt;
        by += b.vy * h * dt;

        // Soft bounds
        if (bx < 10) {
          bx = 10;
          b.vx = Math.abs(b.vx) * 0.7;
        } else if (bx > w - 10) {
          bx = w - 10;
          b.vx = -Math.abs(b.vx) * 0.7;
        }
        if (by < 10) {
          by = 10;
          b.vy = Math.abs(b.vy) * 0.7;
        } else if (by > h - 26) {
          by = h - 26;
          b.vy = -Math.abs(b.vy) * (s.lowGravity ? 0.75 : 0.35);
        }

        b.x = bx / w;
        b.y = by / h;
        b.angle += b.vAngle * dt;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.angle);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
        if (b.protectedItem) {
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, b.size + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Player marker
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updatePointerCenter = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.15, Math.min(0.85, (e.clientY - rect.top) / rect.height));
    centerRef.current = { x: nx, y: ny };
  };

  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#090d14]">
      <canvas
        ref={canvasRef}
        onPointerMove={updatePointerCenter}
        onPointerDown={updatePointerCenter}
        className="block h-48 w-full cursor-crosshair touch-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-2 text-[11px] text-[#94a3b8]">
        <span>拖动或点击画布移动角色中心</span>
        <span>红圈为受保护血月碎片（不会被吸走）</span>
      </div>
    </div>
  );
};
