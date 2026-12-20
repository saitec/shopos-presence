{
const $ = (s) => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- the ShopOS mark
// paths from ShopOS Design System 2027 (logos/shopos-mark-*.svg); bbox measured from the paths
const MARK = [
  'M151.886 21.4978H142.42L149.109 28.1866C148.523 29.0471 147.858 29.857 147.12 30.5946C147.077 30.6452 147.026 30.6958 146.976 30.7464C146.238 31.4768 145.428 32.142 144.568 32.735C144.105 33.0532 143.621 33.3496 143.129 33.6244L140.8 28.9676L139.159 25.6847L138.588 24.5277L138.219 23.8046L137.879 23.1176L137.554 22.4668C137.358 22.0908 137.113 21.7654 136.809 21.4978C136.664 21.3677 136.512 21.252 136.346 21.1507C136.274 21.1001 136.201 21.064 136.122 21.0206C135.659 20.7892 135.16 20.6735 134.661 20.6735C134.047 20.6735 133.475 20.8398 132.976 21.1435C132.81 21.2447 132.651 21.3604 132.506 21.4978C132.21 21.7582 131.957 22.0836 131.769 22.4596L131.451 23.0959L131.089 23.8118L130.735 24.5349L130.163 25.663L128.5 28.9965L127.343 31.3177L126.194 33.6172C125.702 33.3496 125.225 33.0532 124.762 32.735C123.872 32.1276 123.041 31.4334 122.282 30.6741C121.522 29.9149 120.828 29.0833 120.213 28.1866L126.902 21.4978H117.444C117.249 20.4565 117.147 19.3863 117.147 18.2872C117.147 17.1881 117.249 16.1106 117.444 15.0694H126.902L120.221 8.38781C120.828 7.49115 121.522 6.65957 122.282 5.9003C123.041 5.14103 123.872 4.44685 124.762 3.83943L131.451 10.5282V1.06991C132.492 0.874673 133.562 0.773438 134.661 0.773438C135.76 0.773438 136.838 0.874673 137.879 1.06991V10.5282L144.568 3.83943C145.457 4.44685 146.289 5.14103 147.048 5.9003C147.807 6.65957 148.502 7.49115 149.109 8.38058L142.42 15.0694H151.886C152.081 16.1106 152.182 17.1881 152.182 18.2872C152.182 19.3863 152.081 20.4565 151.886 21.4978Z',
  'M142.742 39.1835C142.482 39.4294 142.149 39.5523 141.809 39.5523C141.593 39.5523 141.376 39.5017 141.18 39.4005L138.028 37.7011L137.464 37.3974L135.612 36.3995C135.316 36.2405 134.983 36.1609 134.665 36.1609C134.347 36.1609 134.014 36.2405 133.718 36.3995L131.852 37.4047L131.295 37.7011L128.15 39.4005C127.955 39.5017 127.73 39.5523 127.514 39.5523C127.181 39.5523 126.841 39.4294 126.588 39.1835C126.161 38.7858 126.046 38.1567 126.299 37.6288L127.065 36.0886L127.89 34.4471L129.032 32.1621L131.447 27.3245L131.852 26.5146L132.431 25.3721L132.742 24.7502L132.785 24.6562L133.458 23.304C133.653 22.9135 134.022 22.6604 134.426 22.5953C134.499 22.5736 134.578 22.5664 134.658 22.5664C134.737 22.5664 134.817 22.5736 134.897 22.5881C135.019 22.6098 135.135 22.6459 135.251 22.7038C135.511 22.8412 135.721 23.0509 135.851 23.304L136.524 24.6634L136.552 24.7213L136.885 25.3721L137.464 26.5291L137.876 27.3534L141.419 34.4471L142.243 36.0886L143.01 37.6288C143.27 38.1567 143.154 38.7786 142.742 39.1835Z',
];
const BOX = { x: 117.147, y: 0.773, w: 35.035, h: 38.779 };
const markPaths = MARK.map((d) => new Path2D(d));
// The Lumen orb is a circle 73.4% of its box. The mark is less round, so it takes half the box,
// leaving the halo room to fade before the canvas edge.
const MARK_SHARE = 0.5;

function drawMark(g, cx, cy, height, fill) {
  const s = height / BOX.h;
  g.save();
  g.translate(cx - (BOX.w * s) / 2, cy - (BOX.h * s) / 2);
  g.scale(s, s);
  g.translate(-BOX.x, -BOX.y);
  g.fillStyle = fill;
  for (const p of markPaths) g.fill(p);
  g.restore();
}

// ---------------------------------------------------------------- Paper's image prep, ported
// R: the shape, lightly blurred. G: a wide blur (the glow). B: a mid blur (the contour).
function boxBlur(src, w, h, r) {
  if (r <= 0) return src.slice();
  const out = new Uint8ClampedArray(w * h), sum = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      row += src[i];
      sum[i] = row + (y > 0 ? sum[i - w] : 0);
    }
  }
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
      const A = sum[y1 * w + x1];
      const B = x0 > 0 ? sum[y1 * w + x0 - 1] : 0;
      const C = y0 > 0 ? sum[(y0 - 1) * w + x1] : 0;
      const D = x0 > 0 && y0 > 0 ? sum[(y0 - 1) * w + x0 - 1] : 0;
      out[y * w + x] = Math.round((A - B - C + D) / ((x1 - x0 + 1) * (y1 - y0 + 1)));
    }
  }
  return out;
}
function blurPasses(src, w, h, r, n) {
  if (r <= 0 || n <= 1) return boxBlur(src, w, h, r);
  let a = src;
  for (let i = 0; i < n; i++) a = boxBlur(a, w, h, r);
  return a;
}
function prepImage(aspect, draw) {
  const l = 1000, hb = Math.floor(l * 0.15), pad = Math.ceil(hb * 2.5);
  let v = l, y = l;
  if (aspect > 1) y = Math.floor(l / aspect); else v = Math.floor(l * aspect);
  const c = document.createElement('canvas');
  c.width = v + 2 * pad; c.height = y + 2 * pad;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.save(); g.translate(pad, pad); draw(g, v, y); g.restore();
  const W = c.width, H = c.height, px = g.getImageData(0, 0, W, H).data, n = W * H;
  const gray = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) gray[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) | 0;
  const wide = blurPasses(gray, W, H, hb, 3);
  const mid = blurPasses(gray, W, H, Math.max(1, Math.round(0.12 * hb)), 3);
  const fine = blurPasses(gray, W, H, 5, 1);
  const out = g.createImageData(W, H), o = out.data;
  for (let i = 0; i < n; i++) { o[i * 4] = fine[i]; o[i * 4 + 1] = wide[i]; o[i * 4 + 2] = mid[i]; o[i * 4 + 3] = 255; }
  g.putImageData(out, 0, 0);
  return c;
}

// ---------------------------------------------------------------- the mark's distance field
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
}
function edt(grid, N) {
  const f = new Float64Array(N), d = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) f[y] = grid[y * N + x];
    edt1d(f, N, d, v, z);
    for (let y = 0; y < N; y++) grid[y * N + x] = d[y];
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) f[x] = grid[y * N + x];
    edt1d(f, N, d, v, z);
    for (let x = 0; x < N; x++) grid[y * N + x] = Math.sqrt(d[x]);
  }
  return grid;
}
// spans -1.6..1.6 presence radii; the mark is 2 radii tall, like the orb it replaces
function markSdf(N = 512) {
  const SPAN = 1.6, ppl = N / (2 * SPAN);
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  drawMark(g, N / 2, N / 2, 2 * ppl, '#000');
  const a = g.getImageData(0, 0, N, N).data;
  const out = new Float64Array(N * N), inn = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const on = a[i * 4 + 3] > 127;
    out[i] = on ? 0 : 1e20;
    inn[i] = on ? 1e20 : 0;
  }
  edt(out, N); edt(inn, N);
  const img = g.createImageData(N, N), o = img.data;
  for (let i = 0; i < N * N; i++) {
    const sd = (out[i] > 0 ? out[i] - 0.5 : -(inn[i] - 0.5)) / ppl;
    o[i * 4] = Math.max(0, Math.min(255, Math.round((0.5 + sd) * 255)));
    o[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((0.5 + sd / 4) * 255)));
    o[i * 4 + 2] = 0; o[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------- helpers
function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'compile failed');
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
  return p;
}
const hexRgb = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------------------------------------------------------------- Heatmap mount (Paper ShaderMount, trimmed)
class Heat {
  constructor(host) {
    this.canvas = document.createElement('canvas');
    host.appendChild(this.canvas);
    const gl = this.canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL 2 unavailable');
    this.gl = gl;
    this.prog = program(gl, SHADERS.paperVert, SHADERS.heatmapFrag);
    gl.useProgram(this.prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['u_image', 'u_time', 'u_colorBack', 'u_colors', 'u_colorsCount', 'u_angle', 'u_noise', 'u_innerGlow', 'u_outerGlow', 'u_contour',
      'u_resolution', 'u_pixelRatio', 'u_imageAspectRatio', 'u_originX', 'u_originY', 'u_worldWidth', 'u_worldHeight', 'u_fit', 'u_scale', 'u_rotation', 'u_offsetX', 'u_offsetY'])
      this.u[n] = gl.getUniformLocation(this.prog, n);
    gl.uniform1f(this.u.u_originX, 0.5); gl.uniform1f(this.u.u_originY, 0.5);
    gl.uniform1f(this.u.u_worldWidth, 0); gl.uniform1f(this.u.u_worldHeight, 0);
    gl.uniform1f(this.u.u_fit, 1); gl.uniform1f(this.u.u_scale, 1); gl.uniform1f(this.u.u_rotation, 0);
    gl.uniform1f(this.u.u_offsetX, 0); gl.uniform1f(this.u.u_offsetY, 0);
    gl.uniform1f(this.u.u_noise, 0);
    gl.uniform4fv(this.u.u_colorBack, [0, 0, 0, 0]);
    this.tex = gl.createTexture();
    this.frame = 0;
  }
  setImage(c) {
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.u_image, 0);
    gl.uniform1f(this.u.u_imageAspectRatio, c.width / c.height);
    this.ready = true;
  }
  size(w, h) {
    const pr = Math.max(devicePixelRatio || 1, 2);
    const k = Math.min(1, Math.sqrt((1920 * 1080 * 4) / (w * h * pr * pr)));
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.canvas.width = Math.round(w * pr * k);
    this.canvas.height = Math.round(h * pr * k);
    this.pr = pr * k;
  }
  render(dtMs, p, palette) {
    if (!this.ready) return;
    const gl = this.gl;
    this.frame += dtMs * p.speed;
    gl.useProgram(this.prog);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.u_pixelRatio, this.pr);
    gl.uniform1f(this.u.u_time, this.frame * 0.001);
    gl.uniform1f(this.u.u_angle, p.angle);
    gl.uniform1f(this.u.u_innerGlow, p.innerGlow);
    gl.uniform1f(this.u.u_outerGlow, p.outerGlow);
    gl.uniform1f(this.u.u_contour, p.contour);
    const flat = new Float32Array(40);
    palette.forEach((c, i) => flat.set(c, i * 4));
    gl.uniform4fv(this.u.u_colors, flat);
    gl.uniform1f(this.u.u_colorsCount, palette.length);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

// ---------------------------------------------------------------- tables
// Light colours: pairs from the ShopOS iris (no green), the last two from its after-dark set.
// Lumen's own nine moods were pearl, moonstone, champagne, rose, dusk, bloom, ember, dawn, night.
const MOODS = {
  peach: ['#FFD0A8', '#F7A9C4'], rose: ['#F7A9C4', '#B9A3FF'], lilac: ['#B9A3FF', '#6F8CFF'],
  blue: ['#6F8CFF', '#BFE3FF'], sky: ['#BFE3FF', '#FFF4E0'], cream: ['#FFF4E0', '#FFD0A8'],
  amber: ['#FFB27A', '#F7A9C4'], indigo: ['#5868FF', '#A878FF'], dusk: ['#A878FF', '#FFAE6E'],
};
// How each mark mode is built.
//   heat: which heat image, share: the drawn shape's height as a part of the 420px box,
//   ink: the white mark's height as a part of the box (0 = none), orb/shape/clear: ambient glass branch
const MODES = {
  'bead-glass': { heat: null, share: 0.734, ink: 0.36, orb: 1, shape: 0, clear: 1 },
  'bead-heat': { heat: 'circle', share: 0.734, ink: 0.36, orb: 0, shape: 0, clear: 0 },
  heat: { heat: 'mark', share: 0.5, ink: 0.5, orb: 0, shape: 1, clear: 0 },
  glass: { heat: null, share: 0.5, ink: 0, orb: 1, shape: 1, clear: 0 },
};
// presence → ambient field (glow, swirl, size, alert, mic reaction)
const FIELD = {
  still: { glow: 0.25, swirl: 0.1, r: 0.92, alert: 0, react: 0.2 },
  musing: { glow: 0.42, swirl: 0.55, r: 0.95, alert: 0, react: 0.2 },
  listening: { glow: 0.85, swirl: 0.2, r: 1.08, alert: 0, react: 1 },
  thinking: { glow: 0.65, swirl: 1, r: 0.98, alert: 0, react: 0.2 },
  answer: { glow: 0.95, swirl: 0.35, r: 1.04, alert: 0, react: 1 },
};
// presence → Heatmap
const HEAT = {
  still: { speed: 0.5, contour: 0.5, innerGlow: 0.35, outerGlow: 0.3, angle: 0 },
  musing: { speed: 1.1, contour: 0.8, innerGlow: 0.42, outerGlow: 0.48, angle: 60 },
  listening: { speed: 0.7, contour: 0.62, innerGlow: 0.8, outerGlow: 0.1, angle: 180 },
  thinking: { speed: 2.2, contour: 0.92, innerGlow: 0.5, outerGlow: 0.55, angle: 90 },
  answer: { speed: 0.45, contour: 0.68, innerGlow: 0.45, outerGlow: 0.42, angle: 0 },
};
const SPRING = { speed: [50, 18, 1.2], contour: [130, 22, 1], innerGlow: [110, 20, 1], outerGlow: [110, 20, 1], angle: [45, 16, 1.4] };
const EDGES = [[100, 100], [133, 100], [150, 100], [160, 100], [178, 100], [200, 100], [233, 100], [100, 133], [100, 178], [100, 217]];
// the palette the site builds from a mood's two colours: shadow, blend, A, lit A; the first stop transparent
function paletteFrom(a, b) {
  const A = hexRgb(a).map((v) => v * 255), B = hexRgb(b).map((v) => v * 255);
  const cols = [
    toHex([B[0] * 0.5, B[1] * 0.45, B[2] * 0.65]),
    toHex([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]),
    a,
    toHex([A[0] * 0.6 + 100, A[1] * 0.6 + 96, A[2] * 0.6 + 100]),
  ];
  return [[...hexRgb(cols[0]), 0], ...cols.map((c) => [...hexRgb(c), 1])];
}

// ---------------------------------------------------------------- state
const S = { state: 'still', mood: 'lilac', mark: 'bead-glass', fill: false, silk: false, edge: true };
const V = {
  w: innerWidth, h: innerHeight, mx: innerWidth / 2, my: innerHeight / 2,
  A: hexRgb(MOODS.lilac[0]), B: hexRgb(MOODS.lilac[1]),
  px: innerWidth / 2, py: innerHeight * 0.47, pr: Math.min(innerWidth, innerHeight) * 0.075,
  glow: 0.25, swirl: 0.1, alert: 0, energy: 0, react: 0.2, orb: 1, silk: 0, brand: 1, shape: 0, clear: 1, share: 0.734,
  halo: -1, flash: -1,
};
const H = {};
for (const k in HEAT.still) H[k] = { x: HEAT.still[k], v: 0 };

// ---------------------------------------------------------------- layers
const field = $('#field');
const gl = field.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
let fieldU = null, fieldScale = 1;
const failed = [];
if (gl) {
  try {
    const p = program(gl, SHADERS.fullVert, SHADERS.ambientFrag);
    gl.useProgram(p);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    fieldU = Object.fromEntries(['uRes', 'uTime', 'uScale', 'uOrb', 'uSilk', 'uA', 'uB', 'uInk', 'uP', 'uEnergy', 'uSwirl', 'uGlow', 'uAlert', 'uDim', 'uMouse', 'uSdf', 'uBrand', 'uShape', 'uClear'].map((n) => [n, gl.getUniformLocation(p, n)]));
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, markSdf());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(fieldU.uSdf, 0);
  } catch (e) { console.error(e); fieldU = null; failed.push('field'); }
} else failed.push('field');

let markHeat = null, edgeHeat = null;
try { markHeat = new Heat($('#mark-heat')); } catch (e) { console.error(e); failed.push('heat'); }
try { edgeHeat = new Heat($('#edge-inner > div')); } catch (e) { console.error(e); }
if (failed.length) document.documentElement.dataset.nogl = failed.join(' ');

// heat images: the original orb-circle.svg (a circle 73.4% of its box), and the mark in its place
const heatImages = {};
function heatImage(kind) {
  if (!heatImages[kind]) heatImages[kind] = prepImage(1, (g, w, h) => {
    if (kind === 'circle') { g.fillStyle = '#000'; g.beginPath(); g.arc(w / 2, h / 2, h * 0.367, 0, Math.PI * 2); g.fill(); }
    else drawMark(g, w / 2, h / 2, h * MARK_SHARE, '#000');
  });
  return heatImages[kind];
}
let heatKind = '';

// the white mark that sits over the heat (brand rule: the logo stays white, colour is light)
const over = $('#mark-ink');
function drawOver(box, share) {
  const pr = Math.min(devicePixelRatio || 1, 3);
  over.width = over.height = Math.round(box * pr);
  over.style.width = over.style.height = box + 'px';
  const g = over.getContext('2d');
  g.clearRect(0, 0, over.width, over.height);
  if (!share) return;
  drawMark(g, over.width / 2, over.height / 2, over.height * share, '#fff');
  // a hairline of white over the edge hides the heat's dark rim under the antialiasing
  const s = (over.height * share) / BOX.h;
  g.save();
  g.translate(over.width / 2 - (BOX.w * s) / 2, over.height / 2 - (BOX.h * s) / 2);
  g.scale(s, s); g.translate(-BOX.x, -BOX.y);
  g.strokeStyle = '#fff'; g.lineWidth = 1.2 * pr / s; g.lineJoin = 'round';
  for (const p of markPaths) g.stroke(p);
  g.restore();
  document.documentElement.style.setProperty('--mask', `url(${over.toDataURL()})`);
}

let edgeKey = '', edgeBox = null;
function layout() {
  V.w = innerWidth; V.h = innerHeight;
  fieldScale = Math.min(devicePixelRatio || 1, 2) * 0.72;
  field.width = Math.round(V.w * fieldScale);
  field.height = Math.round(V.h * fieldScale);
  if (edgeHeat) {
    const E = Math.min(1, 360 / Math.max(V.w, V.h));
    edgeBox = { w: Math.round(V.w * E), h: Math.round(V.h * E), scale: 1 / E };
    const r = edgeBox.w / edgeBox.h;
    const best = EDGES.reduce((a, b) => (Math.abs(Math.log(b[0] / b[1] / r)) < Math.abs(Math.log(a[0] / a[1] / r)) ? b : a));
    const key = best.join('x');
    if (key !== edgeKey) {
      edgeKey = key;
      edgeHeat.setImage(prepImage(best[0] / best[1], (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }));
    }
    edgeHeat.size(edgeBox.w, edgeBox.h);
    const wrap = $('#edge-inner > div');
    wrap.style.width = edgeBox.w + 'px';
    wrap.style.height = edgeBox.h + 'px';
    wrap.style.transform = `translate(-50%, -50%) scale(${edgeBox.scale * 1.36})`;
  }
}

// ---------------------------------------------------------------- controls
const pres = $('#presence');
const BOXPX = 420;
if (markHeat) markHeat.size(BOXPX, BOXPX);
let inkShare = -1;

function sync() {
  for (const b of document.querySelectorAll('[data-set]')) {
    const [k, v] = b.dataset.set.split(':');
    b.setAttribute('aria-pressed', String(String(S[k]) === v));
  }
  for (const b of document.querySelectorAll('[data-flip]')) b.setAttribute('aria-pressed', String(!!S[b.dataset.flip]));
  const html = document.documentElement;
  html.dataset.presence = S.state;
  html.dataset.mark = S.mark;
  const M = MODES[S.mark];
  if (M.ink !== inkShare) { inkShare = M.ink; drawOver(BOXPX, M.ink); }
  if (markHeat && M.heat && M.heat !== heatKind) { heatKind = M.heat; markHeat.setImage(heatImage(M.heat)); }
  const fillBtn = document.querySelector('[data-flip=fill]');
  if (fillBtn) fillBtn.disabled = S.mark.startsWith('bead');
  html.dataset.fill = S.fill ? 'heat' : 'ink';
  html.dataset.edge = S.edge ? 'on' : 'off';
  const [a, b] = MOODS[S.mood];
  html.style.setProperty('--mood-a', a);
  html.style.setProperty('--mood-b', b);
  try { localStorage.setItem('shopos-shaders', JSON.stringify(S)); } catch (e) {}
}
function setState(s) {
  if (s === 'answer' && S.state !== 'answer') V.flash = 0;
  S.state = s;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-set],[data-flip]');
  if (!b) return;
  if (b.dataset.set) {
    const [k, v] = b.dataset.set.split(':');
    if (k === 'state') setState(v); else S[k] = v;
  } else S[b.dataset.flip] = !S[b.dataset.flip];
  sync();
});
$('#mood-row').innerHTML = Object.entries(MOODS).map(([k, [a, b]]) =>
  `<button data-set="mood:${k}" aria-label="${k}" title="${k}" style="--a:${a};--b:${b}"></button>`).join('');
$('#hit').addEventListener('click', () => { V.halo = 0; });
addEventListener('pointermove', (e) => { V.mx = e.clientX; V.my = e.clientY; });
addEventListener('resize', layout);
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea')) return;
  const keys = ['still', 'musing', 'listening', 'thinking', 'answer'];
  const i = '12345'.indexOf(e.key);
  if (i >= 0) { setState(keys[i]); sync(); }
  if (e.key === ' ' && e.target === document.body) { e.preventDefault(); V.halo = 0; }
});
const dlg = $('#about');
$('#open-about').addEventListener('click', () => dlg.showModal());
$('#close-about').addEventListener('click', () => dlg.close());

// restore
function boot(saved) {
  try { Object.assign(S, saved || JSON.parse(localStorage.getItem('shopos-shaders') || '{}')); } catch (e) {}
  for (const [k, v] of new URLSearchParams(location.search)) {
    if (k in S) S[k] = v === 'true' ? true : v === 'false' ? false : v;
  }
  if (!MOODS[S.mood]) S.mood = 'lilac';
  if (!MODES[S.mark]) S.mark = 'bead-glass';
  if (!HEAT[S.state]) S.state = 'still';
  V.A = hexRgb(MOODS[S.mood][0]); V.B = hexRgb(MOODS[S.mood][1]);
  sync();
  layout();
  if (manual) window.__advance = (ms, n = 1) => { for (let i = 0; i < n; i++) { vnow += ms; tick(vnow); } };
  else requestAnimationFrame(tick);
}
// ?capture steps frames by hand (for recording); ?embed hides the page chrome
const params = new URLSearchParams(location.search);
const manual = params.has('capture');
let vnow = 0;
if (params.has('embed')) document.documentElement.dataset.embed = '';
if (params.has('bare')) document.documentElement.dataset.bare = '';
window.claude?.hot?.snapshot?.(() => S);

// ---------------------------------------------------------------- frame
// with reduced motion the clock stops: states still settle, nothing drifts
let last = performance.now(), clock = 0, pal = null, palKey = '';
const flow = reduce ? 0 : 1;
function tick(now) {
  let dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = Math.max(last, now);
  clock += dt * flow;
  const sec = manual ? now / 1000 : clock;
  const F = FIELD[S.state];

  // presence position, size, mood
  const base = Math.min(V.w, V.h);
  const tx = V.w * 0.5 + (V.mx - V.w / 2) * 0.012;
  const ty = V.h * (V.w < 700 ? 0.38 : 0.46) + (V.my - V.h / 2) * 0.012;
  V.px = ease(V.px, tx, 8, dt); V.py = ease(V.py, ty, 8, dt);
  V.pr = ease(V.pr, base * 0.078 * F.r * (V.w < 700 ? 1.8 : 1.25), 6, dt);
  const ta = hexRgb(MOODS[S.mood][0]), tb = hexRgb(MOODS[S.mood][1]);
  for (let i = 0; i < 3; i++) { V.A[i] = ease(V.A[i], ta[i], 1.5, dt); V.B[i] = ease(V.B[i], tb[i], 1.5, dt); }
  V.glow = ease(V.glow, F.glow, 3, dt); V.swirl = ease(V.swirl, F.swirl, 2, dt);
  V.alert = ease(V.alert, F.alert, 4, dt); V.react = ease(V.react, F.react, 4, dt);
  const M = MODES[S.mark];
  V.orb = ease(V.orb, M.orb, 4, dt);
  V.shape = ease(V.shape, M.shape, 5, dt);
  V.clear = ease(V.clear, M.clear, 5, dt);
  V.share = M.share;
  V.silk = ease(V.silk, S.silk ? 1 : 0, 2.5, dt);
  V.brand = ease(V.brand, S.fill ? 0 : 1, 4, dt);

  // energy: a stand-in for the mic and the voice
  const mic = S.state === 'listening' ? 0.22 + 0.18 * Math.sin(sec * 5.3) * Math.sin(sec * 2.1) : 0;
  const voice = S.state === 'answer' ? 0.28 + 0.16 * Math.sin(sec * 9.1) * Math.sin(sec * 3.7) : 0;
  let halo = 0;
  if (V.halo >= 0) {
    V.halo += dt / 1.6;
    if (V.halo >= 1) V.halo = -1;
    else halo = Math.min(1, V.halo / 0.06) * Math.pow(1 - V.halo, 2.2) * 0.75;
  }
  V.energy = ease(V.energy, Math.max(mic * V.react, voice, halo), 6, dt);
  const surge = V.halo < 0 ? 0 : Math.round(Math.sin(Math.PI * Math.pow(V.halo, 0.6)) * 100) / 100;

  // heat springs
  const tgt = HEAT[S.state];
  for (const k in H) {
    const [stf, dmp, m] = SPRING[k];
    const s = H[k];
    s.v += ((-stf * (s.x - tgt[k]) - dmp * s.v) / m) * dt;
    s.x += s.v * dt;
  }
  let fl = 0;
  if (V.flash >= 0) {
    V.flash += dt / 1.6;
    if (V.flash >= 1) V.flash = -1;
    else fl = V.flash < 0.2 ? V.flash / 0.2 : 1 - (V.flash - 0.2) / 0.8;
  }
  const E = Math.min(1, V.energy);
  const hp = {
    speed: H.speed.x * (1 + E * 0.9),
    contour: Math.min(1, H.contour.x + fl * 0.25 + E * 0.18),
    innerGlow: Math.min(1, H.innerGlow.x + E * 0.15),
    outerGlow: Math.min(1, H.outerGlow.x + fl * 0.6 + E * 0.22),
    angle: H.angle.x,
  };

  // palette follows the mood
  const key = toHex(V.A.map((v) => v * 255)) + toHex(V.B.map((v) => v * 255));
  if (key !== palKey) { palKey = key; pal = paletteFrom(toHex(V.A.map((v) => v * 255)), toHex(V.B.map((v) => v * 255))); }

  // ambient field
  if (fieldU) {
    const k = fieldScale;
    gl.viewport(0, 0, field.width, field.height);
    gl.uniform2f(fieldU.uRes, field.width, field.height);
    gl.uniform1f(fieldU.uTime, sec);
    gl.uniform1f(fieldU.uScale, k);
    gl.uniform1f(fieldU.uOrb, V.orb);
    gl.uniform1f(fieldU.uSilk, V.silk);
    gl.uniform1f(fieldU.uBrand, V.brand);
    gl.uniform1f(fieldU.uShape, V.shape);
    gl.uniform1f(fieldU.uClear, V.clear);
    gl.uniform3fv(fieldU.uA, V.A);
    gl.uniform3fv(fieldU.uB, V.B);
    gl.uniform3f(fieldU.uInk, 0.043, 0.043, 0.047);
    gl.uniform3f(fieldU.uP, V.px * k, (V.h - V.py) * k, V.pr * k);
    gl.uniform1f(fieldU.uEnergy, V.energy);
    gl.uniform1f(fieldU.uSwirl, V.swirl);
    gl.uniform1f(fieldU.uGlow, V.glow);
    gl.uniform1f(fieldU.uAlert, V.alert);
    gl.uniform1f(fieldU.uDim, 0);
    gl.uniform2f(fieldU.uMouse, V.mx * k, (V.h - V.my) * k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // the presence box: its shape (bead or mark) is 2 presence radii tall, like the orb's diameter
  const sc = (V.pr * (2 / V.share)) / BOXPX;
  pres.style.transform = `translate3d(${V.px - BOXPX / 2}px, ${V.py - BOXPX / 2}px, 0) scale(${sc})`;
  $('#mark-heat').style.opacity = String(M.heat ? 1 - V.orb : 0);
  if (markHeat && M.heat && V.orb < 0.99) {
    // with the ink mark on top only the halo shows, so let it reach a little further
    markHeat.render(dt * 1000 * flow, { ...hp, outerGlow: Math.min(1, hp.outerGlow + 0.28 * V.brand) }, pal);
  }

  // edge heat
  if (edgeHeat && S.edge) {
    $('#edge-inner').style.transform = `rotate(${surge * 12}deg) scale(${1 + surge * 0.24})`;
    edgeHeat.render(dt * 1000 * flow, {
      speed: hp.speed + surge * 2.5,
      contour: Math.min(1, hp.contour + surge * 0.3),
      angle: hp.angle + surge * 150,
      innerGlow: hp.innerGlow,
      outerGlow: Math.min(1, hp.outerGlow + surge * 0.4),
    }, pal);
  }

  if (!manual) requestAnimationFrame(tick);
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready((d) => boot(d && d.state ? d : null)); else boot(null);
}
