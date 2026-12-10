// Signature ordered 4x4 Bayer pixel-dither wave horizon for slop.game.
// Matches Slop's AmbientDitherHorizon (cerulean/sky/mist/lime & crown gold).
// Respects prefers-reduced-motion and pauses automatically when off-screen.
const BAYER = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const PALETTES = {
  atelier: [
    [46, 110, 192],   // oceanCerulean
    [97, 166, 228],   // oceanSky
    [191, 224, 250],  // oceanMist
    [197, 245, 100],  // complementLime
  ],
  crown: [
    [255, 216, 117],  // goldBright
    [246, 209, 123],  // gold
    [97, 166, 228],   // oceanSky
    [46, 110, 192],   // oceanCerulean
  ],
};

function samplePalette(pal, u) {
  const x = ((u % 1) + 1) % 1 * (pal.length - 1);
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

function mountDitherCanvas(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const pal = PALETTES[canvas.dataset.palette] || PALETTES.atelier;
  const cell = Math.max(5, Number(canvas.dataset.cell) || 6);
  const intensity = Number(canvas.dataset.intensity) || 0.36;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let visible = true;
  let raf = 0;
  let lastDraw = 0;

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
        const alpha = Math.min(0.82, strength * intensity * yFade * 1.45);
        if (alpha < 0.03) continue;

        const [r, g, b] = samplePalette(pal, nx * 0.65 + ny * 0.35 + ripple * 0.18 - t * 0.04);
        const dot = Math.max(2, Math.round(cell * (0.34 + 0.38 * strength)));
        const off = Math.floor((cell - dot) * 0.5);
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.fillRect(x * cell + off, y * cell + off, dot, dot);
      }
    }
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden || reduced) return;
    if (now - lastDraw >= 42) { // ~24 fps gentle ambient tide (zero main-thread jank)
      lastDraw = now;
      draw(now * 0.001);
    }
    raf = requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  if (!reduced) {
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible && !raf && !document.hidden) raf = requestAnimationFrame(loop);
    }, { threshold: 0.01 });
    io.observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
  }
}

document.querySelectorAll('canvas.dither-horizon').forEach(mountDitherCanvas);
