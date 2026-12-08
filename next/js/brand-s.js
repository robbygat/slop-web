/**
 * brand-s.js — the Slop "S" mark and the app's cold-start intro, for the web. No dependencies.
 *
 *   playIntro({onDone})                          full-screen startup cycle → flies into #nav-mark
 *   createSlopMark(el, {size, pattern, glow, color, cycle})  inline S, any size, live patterns
 *   patternCSS / patternSVG / patternTile(name)  the same textures for any surface
 *   createSMask(el, {size, depth})               show el through a giant S; reveal() zooms through
 *   S_PATH, PATTERNS, FILL_NAMES, SLOP_BLUE
 *
 * Ported 1:1 from slop-mobile:
 *   lib/widgets/slop_logo_loader.dart  SlopLogoPainter — pattern geometry, tight view box,
 *                                      crossfade (outgoing at 1-b, incoming at b, easeInOutCubic)
 *   lib/widgets/startup_slop.dart      AiSlopIncStartupIntro — stage, aura, iris glow, scale
 *                                      .84 → 1.16, "by AI Slop Inc." signature
 *   assets/slop_brand_mark.svg         the S outline (1254-unit artwork space)
 *
 * Pattern geometry is the Dart painter's, verbatim, expressed as userSpaceOnUse <pattern>s in
 * the artwork's own coordinates, so it scales with the mark and stays vector-crisp at any size.
 * Below ~3.5 px pitch the pattern coarsens (never the outline) so small marks don't moiré.
 * Every animation is WAAPI on transform / opacity only.
 *
 * No flash before the intro mounts: put this in <head>, before any stylesheet —
 *   <script>try{if(!sessionStorage.getItem('slop.intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('sm-intro-pending')}catch(e){}</script>
 * brand-s.css paints a #05080F cover while that class is set (self-releases after 2.4 s).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** The S outline, `d` of assets/slop_brand_mark.svg (viewBox 0 0 1254 1254). */
export const S_PATH = 'M865.922 204.531C849.766 207.049 706.298 243.352 618.5 267.138C541.604 287.97 437.143 317.77 408 327.189C366.4 340.633 329.248 373.594 310.151 414C302.436 430.323 300.472 437.536 291.495 482.5C276.219 559.016 276.675 556.273 277.311 567.672C278.936 596.783 296.952 623.071 324.5 636.527C332.459 640.415 359.802 649.931 469.5 686.992C485.45 692.38 515.093 702.461 535.373 709.395C580.591 724.853 583.385 725.159 591.809 715.564C597.416 709.178 598.021 700.427 593.361 693.124C591.605 690.373 551.264 656.674 476.499 595.5C458.349 580.651 440.44 565.387 436.7 561.58C424.54 549.204 414.174 531.326 409.807 515.198C406.863 504.324 406.89 483.775 409.862 472.671C418.987 438.59 446.414 410.743 481.829 399.603C494.257 395.693 505.793 394 520 394C539.887 394 540.953 394.227 621.5 415.611C647.35 422.474 688.075 433.281 712 439.627C735.925 445.974 800.92 463.279 856.433 478.083C950.227 503.096 957.957 505 965.715 505C989.252 505 1010.039 487.242 1011.723 465.696C1012.872 450.996 1005.719 311.264 1002.966 294.629C995.368 248.714 972.367 220.937 931.665 208.522C914.164 203.184 885.662 201.454 865.922 204.531ZM583.5 498.933C579.033 500.01 576.141 502.094 573.693 506C571.529 509.453 571.498 510.077 571.372 552.5C571.302 576.15 571.639 597.12 572.12 599.099C573.944 606.594 576.656 609.008 594.024 618.595C622.913 634.542 713.218 684.102 721 688.28C737.446 697.111 750.158 708.632 757.842 721.673C783.015 764.395 757.37 817.359 705.301 830.18C694.018 832.959 673.54 833.134 661.5 830.554C657.1 829.612 576.912 809.737 483.305 786.388C389.698 763.039 310.273 743.679 306.805 743.367C284.994 741.4 263.434 757.224 261.426 776.673C261.152 779.328 259.575 794.775 257.923 811C256.27 827.225 253.753 851.525 252.328 865C249.005 896.428 248.649 921.861 251.37 933.5C257.622 960.241 269.383 981.33 288.26 999.645C318.485 1028.971 360.807 1043.599 405.025 1040.003C420.679 1038.729 423.779 1038.17 455 1030.986C469.025 1027.759 515.15 1017.195 557.5 1007.51C629.875 990.958 748.456 963.72 808 949.968C822.575 946.602 840.125 942.563 847 940.992C906.513 927.392 914.617 924.519 933.964 910.167C953.717 895.514 967.048 876.669 973.563 854.187C976.555 843.86 988 749.598 988 735.277C988 692.323 962.327 653.484 918.774 630.549C910.824 626.362 904.345 623.717 859 606.145C847.725 601.776 832.2 595.719 824.5 592.685C816.8 589.652 788.45 578.533 761.5 567.976C695.341 542.062 650.789 524.04 619.549 510.554C592.82 499.015 588.687 497.683 583.5 498.933Z';

/** Exact geometric bounds of S_PATH, in artwork units. */
const S_BOX = { x: 249.556, y: 203.012, w: 762.291, h: 837.527 };
/** SlopLogoPainter(tight: true) view box: the mark fits its square by height. */
const VIEW = { x: 200, y: 165, w: 860, h: 915 };
/** Pattern scaling pivots on the S's centre so coarsened patterns stay balanced. */
const PIVOT = 'translate(630.7 621.78) scale(K) translate(-630.7 -621.78)';

export const SLOP_BLUE = '#61A6E4';
/** Brand order on the web: flat → halftone → diagonal → grid. ('pixel' also exists.) */
export const PATTERNS = Object.freeze(['solid', 'dots', 'stripes', 'grid']);
/** The app's full startup order: flat → halftone → diagonal → pixel → grid. The intro uses all five. */
export const ALL_PATTERNS = Object.freeze(['solid', 'dots', 'stripes', 'pixel', 'grid']);

const EASE = {
  inOutCubic: 'cubic-bezier(0.65, 0, 0.35, 1)', // Curves.easeInOutCubic
  outCubic: 'cubic-bezier(0.33, 1, 0.68, 1)', // Curves.easeOutCubic
  inQuad: 'cubic-bezier(0.11, 0, 0.5, 0)', // Curves.easeInQuad
  inCubic: 'cubic-bezier(0.32, 0, 0.67, 0)', // Curves.easeInCubic
  inOutSine: 'cubic-bezier(0.37, 0, 0.63, 1)', // Curves.easeInOutSine
  reveal: 'cubic-bezier(0.4, 0, 0.2, 1)',
  fly: 'cubic-bezier(0.62, 0, 0.16, 1)', // leaves the hold gently, lands soft
};

/*
 * SlopLogoPainter._paintStyle, as tiles. Each patterned style is a tinted S (tint = the painter's
 * base fill alpha) under full-strength ink clipped to the S. Tiles are placed so every dot, line
 * and square lands exactly where the Dart loops draw them.
 */
const STYLES = {
  solid: null,
  // halftone: r 11.5 dots every 34; rows from y 186, cols from x 224, odd rows shifted 17.
  dots: {
    tint: 0.16, pitch: 34, tile: [207, 169, 34, 68],
    body: '<circle cx="17" cy="17" r="11.5"/><circle cx="0" cy="51" r="11.5"/><circle cx="34" cy="51" r="11.5"/>',
  },
  // diagonal: 19-wide 45° lines (x, 190) → (x + 870, 1060), x = -650 + 68n.
  // Rotated -45°, that is a vertical bar every 68/√2 = 48.083 centred on u ≡ 31.083.
  stripes: {
    tint: 0.22, pitch: 48.0833, tile: [0, 0, 48.0833, 64], rotate: -45,
    body: '<rect x="21.583" y="0" width="19" height="64"/>',
  },
  // grid: 19-wide lines every 70 from (240, 190).
  grid: {
    tint: 0.22, pitch: 70, tile: [205, 155, 70, 70],
    body: '<rect x="25.5" y="0" width="19" height="70"/><rect x="0" y="25.5" width="70" height="19"/>',
  },
  // pixel: 38-unit squares every 48 from (240, 190). The app's fourth startup style.
  pixel: {
    tint: 0.16, pitch: 48, tile: [240, 190, 48, 48],
    body: '<rect width="38" height="38"/>',
  },
};

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const cleanColor = (c) => String(c || SLOP_BLUE).replace(/[^#(),.%\w\s-]/g, '');

function rgba(color, alpha) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(color.trim());
  if (!m) return `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`;
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const n = parseInt(h, 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Pattern scale so the pitch never drops below `minPitch` CSS px (1 = the app's geometry). */
function pitchScale(spec, pxPerUnit, minPitch) {
  if (!spec || !pxPerUnit) return 1;
  const k = minPitch / (spec.pitch * pxPerUnit);
  return k <= 1 ? 1 : Math.ceil(k * 8) / 8;
}

function patternTransform(spec, k) {
  const scale = k === 1 ? '' : PIVOT.replace('K', String(k));
  return [scale, spec.rotate ? `rotate(${spec.rotate})` : ''].filter(Boolean).join(' ');
}

function layerSVG(style, color, k, id) {
  const spec = STYLES[style];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'sm-layer');
  svg.setAttribute('viewBox', `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('data-pattern', style);
  if (!spec) {
    svg.innerHTML = `<path d="${S_PATH}" fill="${color}"/>`;
    return svg;
  }
  const [x, y, w, h] = spec.tile;
  const xf = patternTransform(spec, k);
  svg.innerHTML =
    `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"` +
    `${xf ? ` patternTransform="${xf}"` : ''}><g fill="${color}">${spec.body}</g></pattern></defs>` +
    `<path d="${S_PATH}" fill="${color}" fill-opacity="${spec.tint}"/>` +
    `<path d="${S_PATH}" fill="url(#${id})"/>`;
  return svg;
}

const currentOpacity = (el) => {
  const v = parseFloat(getComputedStyle(el).opacity);
  return Number.isFinite(v) ? v : 1;
};

let uidSeq = 0;

/**
 * Render the S into `el`.
 * @param {Element} el container; the mark is appended as a `.sm-mark` span.
 * @param {object} [o]
 * @param {number|string} [o.size=96] box edge (px number or any CSS length); the S fits it by height.
 * @param {'solid'|'dots'|'stripes'|'grid'|'pixel'} [o.pattern='solid']
 * @param {boolean|number} [o.glow=false] soft iris glow behind the mark (number = intensity, 1 = app).
 * @param {string} [o.color='#61A6E4'] ink colour (Slop Blue).
 * @param {number} [o.minPitch=3.5] smallest pattern pitch in CSS px before the pattern coarsens.
 * @param {boolean|object} [o.cycle=false] start cycling at once: true, or cycle() options.
 */
export function createSlopMark(el, { size = 96, pattern = 'solid', glow = false, color = SLOP_BLUE, minPitch = 3.5, cycle: autoCycle = false } = {}) {
  if (!el || typeof el.append !== 'function') throw new TypeError('createSlopMark: expected a container element');
  if (!(pattern in STYLES)) throw new RangeError(`createSlopMark: unknown pattern "${pattern}"`);
  const uid = `sm${++uidSeq}`;
  const ink = cleanColor(color);
  const root = document.createElement('span');
  root.className = 'sm-mark';
  root.setAttribute('aria-hidden', 'true');
  root.style.setProperty('--sm-size', typeof size === 'number' ? `${size}px` : String(size));

  if (glow) {
    const g = document.createElement('span');
    g.className = 'sm-glow';
    g.style.opacity = String(0.45 * (glow === true ? 1 : Math.max(0, Number(glow) || 0)));
    if (ink.toLowerCase() !== SLOP_BLUE.toLowerCase()) {
      g.style.background = `radial-gradient(closest-side, ${rgba(ink, 0.24)}, ${rgba(ink, 0.1)} 48%, ${rgba(ink, 0)})`;
    }
    root.append(g);
  }
  el.append(root);

  const layers = new Map();
  const motion = new WeakMap();
  let current = pattern;
  let z = 1;
  let pxPerUnit = typeof size === 'number' ? size / VIEW.h : 0;
  let timer = 0;
  let cycleResolve = null;

  function layer(style) {
    let svg = layers.get(style);
    if (!svg) {
      svg = layerSVG(style, ink, pitchScale(STYLES[style], pxPerUnit, minPitch), `${uid}-${style}`);
      svg.style.opacity = '0';
      svg.style.zIndex = String(z);
      root.append(svg);
      layers.set(style, svg);
    }
    return svg;
  }

  function rescale() {
    for (const [style, svg] of layers) {
      const spec = STYLES[style];
      const p = spec && svg.querySelector('pattern');
      if (!p) continue;
      const xf = patternTransform(spec, pitchScale(spec, pxPerUnit, minPitch));
      if (xf) p.setAttribute('patternTransform', xf);
      else p.removeAttribute('patternTransform');
    }
  }

  let ro = null;
  if (typeof size !== 'number' && typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(([entry]) => {
      const h = entry.contentRect.height;
      const next = h > 0 ? Math.min(entry.contentRect.width / VIEW.w, h / VIEW.h) : 0;
      if (Math.abs(next - pxPerUnit) > 1e-4) { pxPerUnit = next; rescale(); }
    });
    ro.observe(root);
  }

  function fadeTo(svg, to, duration) {
    const from = currentOpacity(svg);
    motion.get(svg)?.cancel();
    svg.style.opacity = String(to);
    if (!duration || Math.abs(from - to) < 1e-3) return Promise.resolve();
    const a = svg.animate([{ opacity: from }, { opacity: to }], { duration, easing: EASE.inOutCubic });
    motion.set(svg, a);
    return a.finished.then(() => {}, () => {});
  }

  layer(pattern).style.opacity = '1';
  root.dataset.pattern = pattern;

  /** Crossfade to `name`. Interrupts cleanly from wherever a previous fade was. */
  function setPattern(name, { duration = 260 } = {}) {
    if (!(name in STYLES)) return Promise.reject(new RangeError(`setPattern: unknown pattern "${name}"`));
    const target = layer(name);
    current = name;
    root.dataset.pattern = name;
    target.style.zIndex = String(++z); // incoming paints over outgoing, as in the painter
    const d = reducedMotion() ? 0 : Math.max(0, duration);
    return Promise.all([...layers.values()].map((svg) => fadeTo(svg, svg === target ? 1 : 0, d))).then(() => {});
  }

  /** Step through `patterns` every `interval` ms (the app's cadence is 750). Resolves when a
   *  non-looping run lands on the last pattern, or when stop() is called. No-op under reduced motion. */
  function cycle({ interval = 750, loop = true, patterns = PATTERNS, duration } = {}) {
    stop();
    const list = patterns.filter((p) => p in STYLES);
    if (!list.length || reducedMotion()) return Promise.resolve();
    const fade = duration ?? Math.round(Math.min(interval * 0.3, 320)); // painter: last 30% of each slot
    let i = list.indexOf(current);
    return new Promise((resolve) => {
      cycleResolve = resolve;
      const tick = () => {
        i += 1;
        if (i >= list.length) {
          if (!loop) { timer = 0; cycleResolve = null; resolve(); return; }
          i = 0;
        }
        const last = !loop && i === list.length - 1;
        const fading = setPattern(list[i], { duration: fade });
        if (last) {
          timer = 0;
          fading.then(() => { if (cycleResolve === resolve) { cycleResolve = null; resolve(); } });
        } else {
          timer = setTimeout(tick, interval);
        }
      };
      timer = setTimeout(tick, Math.max(0, interval - fade));
    });
  }

  function stop() {
    clearTimeout(timer);
    timer = 0;
    const r = cycleResolve;
    cycleResolve = null;
    r?.();
  }

  function destroy() {
    stop();
    ro?.disconnect();
    for (const svg of layers.values()) motion.get(svg)?.cancel();
    layers.clear();
    root.remove();
  }

  if (autoCycle) cycle(autoCycle === true ? {} : autoCycle);

  return {
    el: root,
    get pattern() { return current; },
    setPattern,
    cycle,
    stop,
    destroy,
    /** @internal used by playIntro to pre-schedule compositor crossfades. */
    _layer: layer,
  };
}

/* ───────────────────────── pattern fills ───────────────────────── */

/*
 * The same four textures as free-standing, axis-aligned tiles for any surface. Units are the
 * artwork's, so `scale` = CSS px per artwork unit; 0.35 is the texture of a 320 px mark
 * (dots every 12 px, stripes every 17 px, grid every 24.5 px). Or give `pitch` in px.
 */
const FILLS = {
  dots: { w: 34, h: 68, pitch: 34, ink: (c) => `<g fill="${c}"><circle cx="17" cy="17" r="11.5"/><circle cx="0" cy="51" r="11.5"/><circle cx="34" cy="51" r="11.5"/></g>` },
  // 45° down-right lines, 68 apart horizontally: the diagonal through the tile plus its two wraps.
  stripes: { w: 68, h: 68, pitch: 68, ink: (c) => `<path d="M-20 -20L88 88M48 -20L88 20M-20 48L20 88" fill="none" stroke="${c}" stroke-width="19"/>` },
  grid: { w: 70, h: 70, pitch: 70, ink: (c) => `<g fill="${c}"><rect x="25.5" y="0" width="19" height="70"/><rect x="0" y="25.5" width="70" height="19"/></g>` },
  pixel: { w: 48, h: 48, pitch: 48, ink: (c) => `<rect x="5" y="5" width="38" height="38" fill="${c}"/>` },
};
export const FILL_NAMES = Object.freeze(Object.keys(FILLS));

function fillSpec(name) {
  const f = FILLS[name];
  if (!f) throw new RangeError(`unknown fill "${name}" (expected ${FILL_NAMES.join(', ')})`);
  return f;
}

/**
 * One tile of a pattern fill as a standalone SVG.
 * @param {'dots'|'stripes'|'grid'|'pixel'} name
 * @param {{color?: string, tint?: number, scale?: number, pitch?: number}} [o]
 *   tint: alpha of a same-colour ground under the ink (the mark uses .16 dots / .22 lines).
 * @returns {{svg: string, url: string, width: number, height: number}} width/height in CSS px,
 *   rounded to whole pixels (no seams) with the aspect kept exact.
 */
export function patternTile(name, { color = SLOP_BLUE, tint = 0, scale = 0.35, pitch } = {}) {
  const f = fillSpec(name);
  const k = pitch ? pitch / f.pitch : scale;
  const width = Math.max(2, Math.round(f.w * k));
  const height = width * (f.h / f.w);
  const ink = cleanColor(color);
  const ground = tint > 0 ? `<rect width="${f.w}" height="${f.h}" fill="${ink}" fill-opacity="${tint}"/>` : '';
  const svg = `<svg xmlns="${SVG_NS}" width="${width}" height="${height}" viewBox="0 0 ${f.w} ${f.h}">${ground}${f.ink(ink)}</svg>`;
  return { svg, url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, width, height };
}

/**
 * A pattern fill as CSS background properties: Object.assign(el.style, patternCSS('dots')).
 * 'solid' returns a plain background colour.
 */
export function patternCSS(name, opts = {}) {
  if (name === 'solid') return { backgroundImage: 'none', backgroundColor: cleanColor(opts.color || SLOP_BLUE) };
  const t = patternTile(name, opts);
  return { backgroundImage: t.url, backgroundSize: `${t.width}px ${t.height}px`, backgroundRepeat: 'repeat' };
}

/**
 * A pattern fill as an SVG <pattern> element string for your own <defs>; reference it with
 * fill="url(#id)". Units are the referencing element's user space (`scale` user units per
 * artwork unit, default 0.35 — i.e. CSS px in an unscaled inline SVG).
 */
export function patternSVG(name, { id = `sm-fill-${name}`, color = SLOP_BLUE, tint = 0, scale = 0.35, pitch, x = 0, y = 0 } = {}) {
  const f = fillSpec(name);
  const k = pitch ? pitch / f.pitch : scale;
  const ink = cleanColor(color);
  const ground = tint > 0 ? `<rect width="${f.w}" height="${f.h}" fill="${ink}" fill-opacity="${tint}"/>` : '';
  const safeId = String(id).replace(/[^\w-]/g, '');
  return `<pattern id="${safeId}" patternUnits="userSpaceOnUse" x="${x / k}" y="${y / k}" width="${f.w}" height="${f.h}" ` +
    `patternTransform="scale(${k})">${ground}${f.ink(ink)}</pattern>`;
}

/* ───────────────────────────── intro ───────────────────────────── */

const INTRO_KEY = 'slop.intro';

/*
 * App: 2850 ms — fade in over 9%, five patterns across 78% (≈517 ms slots, 155 ms crossfades),
 * then a 627 ms aperture zoom-through. Web: ~1520 ms, all five patterns, shared-element landing.
 */
const T = {
  // Web, tightened to land inside 1.6 s: five fills, then the flight into the nav S.
  fadeIn: 200,
  swaps: [[250, 'solid', 'dots'], [420, 'dots', 'stripes'], [590, 'stripes', 'pixel'], [760, 'pixel', 'grid']],
  swapFor: 140,
  auraFor: 640,
  capIn: 120, capInFor: 260, capOut: 820, capOutFor: 180,
  exit: 960, // hold ends: page becomes clickable, S departs
  flyFor: 560,
  settleFor: 220, // grid → solid while flying, so it lands as the nav's flat S
  glowOutFor: 240,
  revealFor: 460,
  apertureFor: 520,
  remeasure: 820,
  ceiling: 1800, // from mount: pointer-events released by ~1.7 s, overlay gone by 2.6 s at worst
};

let running = null;

function shouldSkipIntro() {
  if (reducedMotion()) return true;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return true;
  try { return sessionStorage.getItem(INTRO_KEY) != null; } catch { return false; }
}

const div = (cls, parent) => {
  const d = document.createElement('div');
  d.className = cls;
  parent?.append(d);
  return d;
};

/** Screen rect of the S drawn inside `el` (an <svg viewBox> or anything containing one). */
function markRectIn(el) {
  const svg = el instanceof SVGSVGElement ? el : el.querySelector('svg');
  const vb = svg?.viewBox?.baseVal;
  if (svg && vb && vb.width && vb.height) {
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width / vb.width, r.height / vb.height); // xMidYMid meet
    const ox = r.left + (r.width - vb.width * s) / 2 - vb.x * s;
    const oy = r.top + (r.height - vb.height * s) / 2 - vb.y * s;
    return { x: ox + S_BOX.x * s, y: oy + S_BOX.y * s, w: S_BOX.w * s, h: S_BOX.h * s };
  }
  const r = el.getBoundingClientRect();
  const s = Math.min(r.width / S_BOX.w, r.height / S_BOX.h);
  return { x: r.left + (r.width - S_BOX.w * s) / 2, y: r.top + (r.height - S_BOX.h * s) / 2, w: S_BOX.w * s, h: S_BOX.h * s };
}

/**
 * Full-screen cold-start intro, then a shared-element flight into #nav-mark (or, with no
 * visible #nav-mark, the app's aperture zoom-through). Once per session: sets sessionStorage
 * 'slop.intro' when it ends. Skipped (onDone called synchronously) under prefers-reduced-motion,
 * when 'slop.intro' is set, or in a hidden tab. Any click, key or wheel skips it (200 ms fade).
 * Timeline from the first frame: S fades in 0–200 ms, patterns at 250/420/590/760 ms, the page
 * takes input again at 960 ms as the S flies, overlay gone and onDone at ~1520 ms.
 * @param {{onDone?: () => void}} [o]
 * @returns {{skip: () => void, finished: Promise<void>}}
 */
export function playIntro({ onDone } = {}) {
  const html = document.documentElement;
  const release = () => html.classList.remove('sm-intro-pending');
  if (running) {
    running.finished.then(() => onDone?.());
    return running;
  }
  if (shouldSkipIntro()) {
    release();
    onDone?.();
    return { skip() {}, finished: Promise.resolve() };
  }

  let resolveFinished;
  const finished = new Promise((r) => { resolveFinished = r; });
  let ended = false;
  let skipping = false;
  let teardown = () => {};
  const controller = { skip: () => teardown(true), finished };
  running = controller;

  const start = () => {
    const overlay = div('sm-intro');
    overlay.setAttribute('aria-hidden', 'true');
    const stage = div('sm-intro-stage', overlay);
    const aura = div('sm-intro-aura', stage);
    const fly = div('sm-intro-fly', overlay);
    const glow = div('sm-intro-glow', fly);
    const grow = div('sm-intro-grow', fly);
    const caption = div('sm-intro-caption', overlay);
    caption.textContent = 'by AI Slop Inc.';
    for (const n of [aura, glow, grow]) n.style.opacity = '0'; // a static cover until frame one is done
    document.body.append(overlay);
    release(); // the overlay's first frame is the pending cover's colour: no seam

    // Layout, once (fixed overlay: nothing on the page moves). Compose in the *visual* viewport:
    // on phones a page that overflows sideways widens the layout viewport (what position: fixed
    // fills) past the screen. The stage still covers all of it; the S and caption sit on screen.
    const vv = window.visualViewport;
    const LW = overlay.clientWidth || innerWidth;
    const LH = overlay.clientHeight || innerHeight;
    const VX = vv ? vv.offsetLeft : 0;
    const VY = vv ? vv.offsetTop : 0;
    const W = vv ? Math.min(vv.width, LW) : LW;
    const H = vv ? Math.min(vv.height, LH) : LH;
    // ~30vmin on desktop for presence; on phones the app's own size (148 pt on a 390 pt screen).
    const box = Math.round(Math.max(Math.min(W, H) * 0.3, Math.min(W * 0.44, H * 0.24))); // rendered at its largest; every scale below only shrinks
    const L = Math.round(VX + (W - box) / 2);
    const top = Math.round(VY + H / 2 - box / 2);
    Object.assign(fly.style, { left: `${L}px`, top: `${top}px`, width: `${box}px`, height: `${box}px` });
    const R = Math.min(W, H) * 0.52;
    Object.assign(aura.style, { left: `${VX + W / 2 - R}px`, top: `${VY + H * 0.48 - R}px`, width: `${2 * R}px`, height: `${2 * R}px` });
    Object.assign(caption.style, {
      left: `${VX + 24}px`,
      right: 'auto',
      width: `${Math.max(0, W - 48)}px`,
      // Top-anchored (line box = 1.2em): content added after mount can grow the layout viewport.
      top: `calc(${Math.round(VY + H)}px - env(safe-area-inset-bottom, 0px) - 32px - 1.2em)`,
      bottom: 'auto',
    });

    const mark = createSlopMark(grow, { size: box, pattern: 'solid', minPitch: 0 });
    const layers = {};
    for (const p of ALL_PATTERNS) {
      layers[p] = mark._layer(p);
      layers[p].style.willChange = 'opacity';
    }

    // Shared element: hide the real nav S (visibility: no layout change) until we land on it.
    const target = document.getElementById('nav-mark');
    const prevVisibility = target ? target.style.visibility : '';
    let targetHidden = false;
    const hideTarget = () => { if (target && !targetHidden) { targetHidden = true; target.style.visibility = 'hidden'; } };
    const showTarget = () => { if (targetHidden) { targetHidden = false; target.style.visibility = prevVisibility; } };

    const anims = [];
    let exitAnims = [];
    const timers = [];
    const X = T.exit;
    let t0 = Infinity; // document-timeline start of the animations, once the compositor has it

    const onSkip = () => teardown(true);
    const onHide = () => { if (document.visibilityState === 'hidden') teardown(false); };
    const opts = { capture: true, passive: true };
    addEventListener('pointerdown', onSkip, opts);
    addEventListener('keydown', onSkip, opts);
    addEventListener('wheel', onSkip, opts);
    document.addEventListener('visibilitychange', onHide);
    // Hard ceilings from mount, whatever the frame rate: input is never held past ~2.3 s.
    timers.push(
      setTimeout(() => { overlay.style.pointerEvents = 'none'; }, T.ceiling - 100),
      setTimeout(() => teardown(false), T.ceiling + 800),
    );

    const cleanup = () => {
      timers.forEach(clearTimeout);
      removeEventListener('pointerdown', onSkip, opts);
      removeEventListener('keydown', onSkip, opts);
      removeEventListener('wheel', onSkip, opts);
      document.removeEventListener('visibilitychange', onHide);
    };

    const finish = () => {
      if (ended) return;
      ended = true;
      cleanup();
      showTarget(); // same frame as removal: the flown S and the nav S are pixel-coincident
      for (const a of [...anims, ...exitAnims]) a.cancel();
      mark.destroy();
      overlay.remove();
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* private mode */ }
      running = null;
      try { onDone?.(); } catch (e) { setTimeout(() => { throw e; }); }
      resolveFinished();
    };

    teardown = (bySkip) => {
      if (ended) return;
      if (!bySkip) { finish(); return; }
      if (skipping) return;
      skipping = true;
      cleanup();
      overlay.style.pointerEvents = 'none';
      showTarget();
      const a = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE.outCubic, fill: 'forwards' });
      a.finished.then(finish, finish);
    };

    /** One animation per (node, property) spanning the whole intro: [[ms, value, easingToNext]]. */
    const track = (node, prop, stops, fmt = (v) => v) => {
      const end = stops[stops.length - 1][0];
      const frames = stops.map(([t, v, e]) => ({ [prop]: fmt(v), offset: t / end, easing: e || 'linear' }));
      const a = node.animate(frames, { duration: end, fill: 'both' });
      anims.push(a);
      return a;
    };
    const scale = (v) => `scale(${v})`;

    const targetRect = () => {
      if (!target || !target.isConnected) return null;
      if (typeof target.checkVisibility === 'function' && !target.checkVisibility()) return null;
      const r = markRectIn(target);
      if (!(r.w > 1 && r.h > 1)) return null;
      if (r.x + r.w <= VX || r.y + r.h <= VY || r.x >= VX + W || r.y >= VY + H) return null;
      return r;
    };

    // The S as drawn in its box at grow scale 1 (tight view box, fit by height, centred).
    const u = box / VIEW.h;
    const sx = (S_BOX.x - VIEW.x) * u + (box - VIEW.w * u) / 2;
    const sy = (S_BOX.y - VIEW.y) * u;
    const sw = S_BOX.w * u;
    const sh = S_BOX.h * u;
    const lc = { x: sx + sw / 2, y: sy + sh / 2 };
    const c0 = { x: L + lc.x, y: top + lc.y };
    let lastKey = '';

    const scheduleExit = (delay) => {
      const rect = targetRect();
      const key = rect ? [rect.x, rect.y, rect.w].map((v) => v.toFixed(1)).join() : 'aperture';
      if (key === lastKey) return;
      lastKey = key;
      for (const a of exitAnims) a.cancel();
      exitAnims = [];
      if (rect) {
        hideTarget();
        // Geometric scale (constant perceived shrink) along a gentle arc that rises first.
        const sT = rect.w / sw;
        const cT = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
        const cc = { x: c0.x + (cT.x - c0.x) * 0.28, y: c0.y + (cT.y - c0.y) * 0.72 };
        const frames = [];
        const N = 32;
        for (let i = 0; i <= N; i++) {
          const p = i / N;
          const s = Math.pow(sT, p);
          const m = 1 - p;
          const cx = m * m * c0.x + 2 * m * p * cc.x + p * p * cT.x;
          const cy = m * m * c0.y + 2 * m * p * cc.y + p * p * cT.y;
          frames.push({ transform: `translate(${(cx - L - s * lc.x).toFixed(3)}px, ${(cy - top - s * lc.y).toFixed(3)}px) scale(${s.toFixed(5)})` });
        }
        exitAnims.push(fly.animate(frames, { duration: T.flyFor, delay, easing: EASE.fly, fill: 'both' }));
      } else {
        // No nav mark on screen: the app's own exit, an aperture zoom-through (1.16 → 2.8) + fade.
        showTarget();
        const k = 2.8 / 1.16;
        const o = (box / 2) * (1 - k);
        exitAnims.push(
          fly.animate([{ transform: 'translate(0px, 0px) scale(1)' }, { transform: `translate(${o}px, ${o}px) scale(${k})` }],
            { duration: T.apertureFor, delay, easing: EASE.inCubic, fill: 'both' }),
          fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.apertureFor, delay, easing: EASE.inQuad, fill: 'both' }),
        );
      }
      exitAnims[0].finished.then(() => { if (!skipping) teardown(false); }, () => {});
    };

    const choreograph = () => {
      if (ended || skipping) return;
      // S: breathes in from the stage colour while growing .84 → 1.16 (here .724 → 1 of its box).
      track(grow, 'opacity', [[0, 0, EASE.outCubic], [T.fadeIn, 1]]);
      track(grow, 'transform', [[0, 0.84 / 1.16, EASE.inOutSine], [X, 1]], scale);
      // Iris glow: app 1.9× the S, .45 strength, widening .90 → 1.25; departs with the S and dies.
      track(glow, 'opacity', [[0, 0, EASE.outCubic], [T.fadeIn, 0.45], [X, 0.45, EASE.inQuad], [X + T.glowOutFor, 0]]);
      track(glow, 'transform', [[0, 0.9], [X, 1.25]], scale);
      // Stage aura blooms in (.44 → .52 of the short side).
      track(aura, 'opacity', [[0, 0, EASE.outCubic], [T.auraFor, 1]]);
      track(aura, 'transform', [[0, 0.44 / 0.52, EASE.outCubic], [T.auraFor, 1]], scale);
      // Stage opens onto the page as the S leaves.
      track(stage, 'opacity', [[0, 1], [X, 1, EASE.reveal], [X + T.revealFor, 0]]);
      // Signature: rises 6 px into place, leaves before the S does.
      track(caption, 'opacity', [[0, 0], [T.capIn, 0, EASE.outCubic], [T.capIn + T.capInFor, 0.9],
        [T.capOut, 0.9, EASE.inQuad], [T.capOut + T.capOutFor, 0]]);
      track(caption, 'transform', [[0, 6], [T.capIn, 6, EASE.outCubic], [T.capIn + T.capInFor, 0]], (v) => `translateY(${v}px)`);
      // Patterns: painter crossfade (outgoing 1-b under incoming b). Then grid → solid in flight.
      const on = {};
      for (const p of ALL_PATTERNS) on[p] = [[0, p === 'solid' ? 1 : 0]];
      for (const [t, from, to] of T.swaps) {
        on[from].push([t, 1, EASE.inOutCubic], [t + T.swapFor, 0]);
        on[to].push([t, 0, EASE.inOutCubic], [t + T.swapFor, 1]);
      }
      on.grid.push([X, 1, EASE.inOutCubic], [X + T.settleFor, 0]);
      on.solid.push([X, 0, EASE.inOutCubic], [X + T.settleFor, 1]);
      for (const p of ALL_PATTERNS) track(layers[p], 'opacity', on[p]);
      scheduleExit(X); // created in the same frame as the tracks, so it shares their start time

      // Timers run on the animations' real start (not mount), so a slow first frame can't skew them.
      anims[0].ready.then(() => {
        if (ended || skipping) return;
        const st = anims[0].startTime;
        t0 = typeof st === 'number' ? st : performance.now();
        const at = (ms) => Math.max(0, t0 + ms - performance.now());
        timers.push(
          // Layout may have settled (fonts, nav) since mount; never restart a flight already underway.
          setTimeout(() => {
            const left = X - (performance.now() - t0);
            if (left > 34) scheduleExit(left);
          }, at(T.remeasure)),
          setTimeout(() => { overlay.style.pointerEvents = 'none'; }, at(X)),
        );
      }, () => {});
    };

    // Let the page's own first frame (layout, fonts, raster) land behind the static cover, then go.
    requestAnimationFrame(() => requestAnimationFrame(choreograph));
  };

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
  return controller;
}

/* ──────────────────────────── S mask ──────────────────────────── */

/** Deepest point inside the S (largest inscribed circle, r 136.6): the lower-left lobe.
 *  Zooming about it engulfs a screen at the smallest scale (~9x on 1440x900). */
const S_POLE = { x: 388, y: 903.5, r: 136.6 };
const S_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="${SVG_NS}" viewBox="${S_BOX.x} ${S_BOX.y} ${S_BOX.w} ${S_BOX.h}" preserveAspectRatio="none"><path d="${S_PATH}"/></svg>`,
)}")`;

/**
 * Show `el` (a <video>, <img>, <canvas>, any element) only through a giant S, then zoom through
 * the S until `el` fills its box: the "into the product" reveal. `el` is moved into a masked
 * layer that fills el's parent (made position: relative if it was static) and is stretched to
 * that box (media get object-fit: cover). Transform-only: 60 fps whether timed or scroll-scrubbed.
 * @param {Element} el
 * @param {object} [o]
 * @param {number} [o.size=0.62] resting S height as a fraction of the box height (capped by width).
 * @param {number} [o.depth=0.12] how far the content itself dollies in during the zoom
 *   (0 = static; 0.12 starts it ~23% smaller on a 1440x900 box and settles it at 1).
 * @param {number} [o.progress=0] initial state: 0 = resting S, 1 = fully open.
 * @returns {{el: HTMLElement, readonly progress: number, set(p: number): void,
 *   to(p: number, o?: {duration?: number, easing?: string}): Promise<void>,
 *   reveal(o?: {duration?: number, easing?: string}): Promise<void>, reset(): void, destroy(): void}}
 */
export function createSMask(el, { size = 0.62, depth = 0.12, progress = 0 } = {}) {
  const parent = el && el.parentElement;
  if (!parent) throw new TypeError('createSMask: expected an element that is in the DOM');
  const prevParentPosition = parent.style.position;
  if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';

  const box = div('sm-smask');
  const hole = div('sm-smask-hole', box);
  const view = div('sm-smask-view', hole);
  hole.style.maskImage = hole.style.webkitMaskImage = S_MASK;
  parent.insertBefore(box, el);
  view.append(el); // same task: a playing <video> keeps playing

  let geo = null;
  let p = Math.min(1, Math.max(0, progress));
  let run = null; // { anims, from, to }

  function measure() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (!W || !H) return null;
    const hh = Math.min(size * H, 0.86 * W * (S_BOX.h / S_BOX.w));
    const u0 = hh / S_BOX.h;
    const hw = S_BOX.w * u0;
    const O = { x: (W - hw) / 2, y: (H - hh) / 2 };
    const fl = { x: (S_POLE.x - S_BOX.x) * u0, y: (S_POLE.y - S_BOX.y) * u0 };
    Object.assign(hole.style, { left: `${O.x}px`, top: `${O.y}px`, width: `${hw}px`, height: `${hh}px` });
    Object.assign(view.style, { left: `${-O.x}px`, top: `${-O.y}px`, width: `${W}px`, height: `${H}px` });
    // 6% inside the inscribed circle covers the polygon estimate and sub-pixel edge softness.
    const s1 = Math.max(1, Math.hypot(W / 2, H / 2) / (S_POLE.r * 0.94 * u0));
    return { O, fl, F0: { x: O.x + fl.x, y: O.y + fl.y }, C: { x: W / 2, y: H / 2 }, s1 };
  }

  /** Transforms at progress q: the hole scales geometrically about the S's pole while the pole
   *  travels to the centre; the view counter-scales so the content only dollies by `depth`. */
  function at(q) {
    const { O, fl, F0, C, s1 } = geo;
    const s = Math.pow(s1, q);
    const tx = F0.x + (C.x - F0.x) * q - O.x - s * fl.x;
    const ty = F0.y + (C.y - F0.y) * q - O.y - s * fl.y;
    const c = Math.pow(s1, -depth * (1 - q)); // content scale about the box centre
    const ax = ((1 - c) * C.x - O.x - tx + s * O.x) / s;
    const ay = ((1 - c) * C.y - O.y - ty + s * O.y) / s;
    return {
      hole: `translate(${tx.toFixed(3)}px, ${ty.toFixed(3)}px) scale(${s.toFixed(5)})`,
      view: `translate(${ax.toFixed(3)}px, ${ay.toFixed(3)}px) scale(${(c / s).toFixed(6)})`,
    };
  }

  function halt() {
    if (!run) return;
    const t = run.anims[0].effect.getComputedTiming().progress;
    if (typeof t === 'number') p = run.from + (run.to - run.from) * t; // keyframes are linear in q
    for (const a of run.anims) a.cancel();
    run = null;
  }

  function apply() {
    if (!geo) return;
    const open = p >= 1;
    box.classList.toggle('is-open', open); // open: no mask, no transforms — the element as laid out
    const t = open ? null : at(p);
    hole.style.transform = t ? t.hole : '';
    view.style.transform = t ? t.view : '';
  }

  function set(q) {
    halt();
    p = Math.min(1, Math.max(0, Number(q) || 0));
    geo = geo || measure();
    apply();
  }

  function to(q, { duration = 1400, easing = 'cubic-bezier(0.7, 0, 0.22, 1)' } = {}) {
    halt();
    const target = Math.min(1, Math.max(0, Number(q) || 0));
    geo = geo || measure();
    if (!geo || reducedMotion() || duration <= 0 || Math.abs(target - p) < 1e-4) {
      p = target;
      apply();
      return Promise.resolve();
    }
    const from = p;
    const hf = [];
    const vf = [];
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const t = at(from + (target - from) * (i / N));
      hf.push({ transform: t.hole });
      vf.push({ transform: t.view });
    }
    box.classList.remove('is-open');
    const timing = { duration: duration * Math.abs(target - from), easing, fill: 'forwards' };
    const mine = { anims: [hole.animate(hf, timing), view.animate(vf, timing)], from, to: target };
    run = mine;
    return mine.anims[0].finished.then(() => {
      if (run !== mine) return;
      for (const a of mine.anims) a.cancel();
      run = null;
      p = target;
      apply();
    }, () => {});
  }

  const ro = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
      const target = run ? run.to : null;
      halt();
      geo = measure();
      if (target != null) p = target; // a resize mid-zoom lands it rather than re-timing it
      apply();
    })
    : null;
  ro?.observe(box);

  geo = measure();
  apply();

  return {
    el: box,
    get progress() { return run ? run.from + (run.to - run.from) * (run.anims[0].effect.getComputedTiming().progress ?? 0) : p; },
    set,
    to,
    reveal: (o) => to(1, o),
    reset: () => set(0),
    destroy() {
      halt();
      ro?.disconnect();
      box.replaceWith(el);
      parent.style.position = prevParentPosition;
    },
  };
}
