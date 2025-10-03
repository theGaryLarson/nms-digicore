type Galactic = { X: number; Y: number; Z: number };

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, n)); }

const STAR_COLORS = [
  { c: "#ffffff", w: 0.40 },
  { c: "#ffd966", w: 0.28 },
  { c: "#ff9f6e", w: 0.14 },
  { c: "#a6b9ff", w: 0.10 },
  { c: "#ff6e6e", w: 0.08 },
];

function pickColor(rand: () => number): string {
  const total = STAR_COLORS.reduce((s, x) => s + x.w, 0);
  let t = rand() * total;
  for (const { c, w } of STAR_COLORS) {
    if ((t -= w) <= 0) return c;
  }
  return STAR_COLORS[0].c;
}

export function generateGalacticStars(count: number, seed = 42): { galactic: Galactic; color: string }[] {
  const rnd = mulberry32(seed);
  const stars: { galactic: Galactic; color: string }[] = [];
  for (let i = 0; i < count; i++) {
    const u1 = rnd();
    const u2 = rnd();
    const r = Math.sqrt(u1) * 2048;
    const th = u2 * Math.PI * 2;
    const cx = r * Math.cos(th);
    const cz = r * Math.sin(th);
    const yCenter = (rnd() - 0.5) * 2 * 80; // ~[-80..80]
    const Y = clamp(Math.round(yCenter + 128), 0, 255);
    const X = clamp(Math.round(cx + 2048), 0, 4095);
    const Z = clamp(Math.round(cz + 2048), 0, 4095);
    stars.push({ galactic: { X, Y, Z }, color: pickColor(rnd) });
  }
  return stars;
}

