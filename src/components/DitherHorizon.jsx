import React, { useEffect, useRef } from 'react';

const BAYER = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const PALETTES = {
  atelier: [
    [46, 110, 192],
    [97, 166, 228],
    [191, 224, 250],
    [197, 245, 100],
  ],
  crown: [
    [255, 216, 117],
    [246, 209, 123],
    [97, 166, 228],
    [46, 110, 192],
  ],
};

function sample(pal, u) {
  const x = (((u % 1) + 1) % 1) * (pal.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = pal[i];
  const b = pal[Math.min(i + 1, pal.length - 1)];
  return [
    Math.round(a[0] + (b[0] - a[0]) * f),
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
  ];
}

export default function DitherHorizon({
  palette = 'atelier',
  cellSize = 6,
  intensity = 0.34,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const pal = PALETTES[palette] || PALETTES.atelier;
    const cell = Math.max(5, cellSize);
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let visible = true;
    let raf = 0;
    let lastDraw = 0;

    function draw(t) {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / cell);
      const rows = Math.ceil(height / cell);
      const sweep = (t * 0.11) % 1;

      for (let y = 0; y < rows; y++) {
        const ny = y / Math.max(1, rows - 1);
        const yFade = Math.sin(ny * Math.PI);
        if (yFade <= 0.02) continue;
        for (let x = 0; x < cols; x++) {
          const nx = x / Math.max(1, cols - 1);
          const ripple =
            Math.sin(nx * 5.2 + ny * 3.1 - t * 0.72) * 0.5 +
            Math.sin(nx * 9.4 - ny * 4.6 + t * 0.48) * 0.32 +
            Math.cos((nx - ny) * 6.0 + t * 0.35) * 0.18;
          const front = Math.cos((nx * 0.45 + ny * 0.85 - sweep) * Math.PI * 2);
          const field = Math.max(0, Math.min(1, (ripple * 0.34 + front * 0.24 + 0.52) * yFade));
          const thresh = (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
          if (field <= thresh) continue;

          const strength = (field - thresh) / Math.max(0.08, 1 - thresh);
          const alpha = Math.min(0.8, strength * intensity * yFade * 1.45);
          if (alpha < 0.03) continue;

          const [r, g, b] = sample(pal, nx * 0.65 + ny * 0.35 + ripple * 0.18 - t * 0.04);
          const dot = Math.max(2, Math.round(cell * (0.34 + 0.38 * strength)));
          const off = Math.floor((cell - dot) * 0.5);
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
          ctx.fillRect(x * cell + off, y * cell + off, dot, dot);
        }
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (w === width && h === height) return;
      width = w;
      height = h;
      canvas.width = w;
      canvas.height = h;
      draw(reduced ? 4.2 : performance.now() * 0.001);
    }

    function loop(now) {
      raf = 0;
      if (!visible || document.hidden || reduced) return;
      if (now - lastDraw >= 42) {
        lastDraw = now;
        draw(now * 0.001);
      }
      raf = requestAnimationFrame(loop);
    }

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    resize();

    let io = null;
    function onVis() {
      if (!document.hidden && visible && !raf && !reduced) {
        raf = requestAnimationFrame(loop);
      }
    }
    if (!reduced) {
      if (typeof IntersectionObserver === 'function') {
        io = new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
          if (visible && !raf && !document.hidden) raf = requestAnimationFrame(loop);
        }, { threshold: 0.01 });
        io.observe(canvas);
      }
      document.addEventListener('visibilitychange', onVis);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [palette, cellSize, intensity]);

  return (
    <canvas
      ref={ref}
      className={`slop-dither-horizon ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
