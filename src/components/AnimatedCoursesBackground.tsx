import { useEffect, useRef } from 'react';
import type { BackgroundSpeed, BackgroundTheme } from '../types.ts';

interface AnimatedCoursesBackgroundProps {
  enabled: boolean;
  theme: BackgroundTheme;
  speed: BackgroundSpeed;
  primaryColor: string;
  secondaryColor: string;
}

function hexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

const SPEED_MULTIPLIER: Record<BackgroundSpeed, number> = {
  slow: 0.45,
  normal: 1,
  fast: 1.85
};

const ICT_NODES = [
  'ICT',
  'CPU',
  'RAM',
  'HTML',
  'CSS',
  'Cloud',
  'Wi-Fi',
  'Cyber',
  'AI',
  'Data'
];

const BINARY_TOKENS = ['0101', '1010', '</>', '{ }', 'LAN', 'IP', 'HTTPS', 'SSD'];

function normalizeTheme(theme: BackgroundTheme): BackgroundTheme {
  if (theme === 'binary-matrix') return 'binary-matrix';
  if (theme === 'cyber-waves') return 'cyber-waves';
  if (theme === 'aurora-mesh') return 'aurora-mesh';
  return 'ict-network';
}

export function AnimatedCoursesBackground({
  enabled,
  theme,
  speed,
  primaryColor,
  secondaryColor
}: AnimatedCoursesBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const activeTheme = normalizeTheme(theme);
    const speedFactor = prefersReduced ? 0 : SPEED_MULTIPLIER[speed] ?? 1;
    const [r1, g1, b1] = hexToRgb(primaryColor, [37, 99, 235]);
    const [r2, g2, b2] = hexToRgb(secondaryColor, [13, 148, 136]);

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(44, Math.max(22, Math.floor(width / 38)));
    const nodes = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      radius: idx % 4 === 0 ? 4.5 : 2 + Math.random() * 2.2,
      label: idx < ICT_NODES.length ? ICT_NODES[idx] : '',
      token: idx < BINARY_TOKENS.length ? BINARY_TOKENS[idx] : '',
      useSecondary: idx % 2 === 1,
      phase: Math.random() * Math.PI * 2
    }));

    let animId = 0;
    let tick = 0;

    const renderFrame = () => {
      tick += 0.014 * speedFactor;
      ctx.clearRect(0, 0, width, height);

      // Soft ambient gradient orbs for depth behind glass cards
      const orb1X = width * (0.22 + Math.sin(tick * 0.45) * 0.08);
      const orb1Y = height * (0.28 + Math.cos(tick * 0.35) * 0.08);
      const orb2X = width * (0.78 + Math.cos(tick * 0.4) * 0.08);
      const orb2Y = height * (0.72 + Math.sin(tick * 0.38) * 0.08);

      const grad1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, Math.max(width, height) * 0.48);
      grad1.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, 0.16)`);
      grad1.addColorStop(1, `rgba(${r1}, ${g1}, ${b1}, 0)`);
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, Math.max(width, height) * 0.45);
      grad2.addColorStop(0, `rgba(${r2}, ${g2}, ${b2}, 0.14)`);
      grad2.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0)`);
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      if (activeTheme === 'ict-network' || activeTheme === 'binary-matrix') {
        for (const n of nodes) {
          if (activeTheme === 'binary-matrix') {
            n.y += (0.42 + (n.radius * 0.08)) * speedFactor;
            n.x += Math.sin(tick + n.phase) * 0.25 * speedFactor;
            if (n.y > height + 30) {
              n.y = -20;
              n.x = Math.random() * width;
            }
          } else {
            n.x += n.vx * speedFactor;
            n.y += n.vy * speedFactor;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;
          }
        }

        const linkDist = Math.min(190, Math.max(120, width * 0.14));
        if (activeTheme === 'ict-network') {
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const dx = nodes[i].x - nodes[j].x;
              const dy = nodes[i].y - nodes[j].y;
              const dist = Math.hypot(dx, dy);
              if (dist < linkDist) {
                const alpha = (1 - dist / linkDist) * 0.22;
                const rgb = nodes[i].useSecondary ? `${r2}, ${g2}, ${b2}` : `${r1}, ${g1}, ${b1}`;
                ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(nodes[i].x, nodes[i].y);
                ctx.lineTo(nodes[j].x, nodes[j].y);
                ctx.stroke();
              }
            }
          }
        }

        for (const n of nodes) {
          const rgb = n.useSecondary ? `${r2}, ${g2}, ${b2}` : `${r1}, ${g1}, ${b1}`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, 0.42)`;
          ctx.fill();

          const text = activeTheme === 'ict-network' ? n.label : n.token;
          if (text) {
            ctx.font = '600 11px "IBM Plex Mono", "Cairo", sans-serif';
            const textWidth = ctx.measureText(text).width + 16;
            ctx.fillStyle = `rgba(${rgb}, 0.08)`;
            ctx.strokeStyle = `rgba(${rgb}, 0.22)`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(n.x - textWidth / 2, n.y - 30, textWidth, 22, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = `rgba(${rgb}, 0.75)`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, n.x, n.y - 19);
          }
        }
      }

      if (activeTheme === 'cyber-waves') {
        const waveCount = 5;
        for (let w = 0; w < waveCount; w++) {
          ctx.beginPath();
          const baseY = height * (0.2 + w * 0.15);
          const amp = 24 + w * 8;
          const freq = 0.004 + w * 0.0012;
          const isSec = w % 2 === 1;
          ctx.strokeStyle = isSec
            ? `rgba(${r2}, ${g2}, ${b2}, ${0.26 - w * 0.03})`
            : `rgba(${r1}, ${g1}, ${b1}, ${0.28 - w * 0.03})`;
          ctx.lineWidth = 2;

          for (let x = 0; x <= width; x += 14) {
            const y =
              baseY +
              Math.sin(x * freq + tick * (1.3 + w * 0.25)) * amp +
              Math.cos(x * freq * 0.5 - tick * 0.7) * (amp * 0.4);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      if (activeTheme === 'aurora-mesh') {
        const step = 64;
        ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, 0.06)`;
        ctx.lineWidth = 1;
        const offsetX = (tick * 12) % step;
        const offsetY = (tick * 8) % step;
        for (let x = -step + offsetX; x < width + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = -step + offsetY; y < height + step; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [enabled, theme, speed, primaryColor, secondaryColor]);

  if (!enabled) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/70 to-teal-50/60"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
