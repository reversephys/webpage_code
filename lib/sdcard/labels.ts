/*
 * SD-card label artwork, painted on a 2D canvas and used as a texture by the 3D
 * engine (and as a flat picture when WebGL is unavailable). Browser only.
 * All drawing units are millimetres; the label is 20 x 25.1 mm.
 */
import { LOGO_PATHS, PAL, type CardMember, type LabelFont, type Palette, type Template } from "./design";
import { clamp, hash, lum, pad2, rng } from "./util";

type Ctx = CanvasRenderingContext2D;

interface TxOpts {
    rot?: number;
    sy?: number;
    align?: CanvasTextAlign;
    maxW?: number;
    color?: string;
    ls?: number;
}

type FontKey = LabelFont | "mono" | "monob";

const LW = 20, LH = 25.1, INK = '#111724', BONE = '#e4e9f2', PAPER = '#f4f7fa';

// weight/style, the CSS variable next/font exposes the family under, and a plain fallback.
const FONT_SPEC: Record<FontKey, [string, string, string]> = {
    tomorrow: ['italic 900', '--font-tomorrow', 'Tomorrow'],
    kanit: ['italic 900', '--font-kanit', 'Kanit'],
    dela: ['400', '--font-dela', '"Dela Gothic One"'],
    shoulders: ['900', '--font-shoulders', '"Big Shoulders"'],
    unbounded: ['800', '--font-unbounded', 'Unbounded'],
    inter: ['900', '--font-inter', 'Inter'],
    marker: ['400', '--font-marker', '"Permanent Marker"'],
    mono: ['500', '--font-plex-mono', '"IBM Plex Mono"'],
    monob: ['600', '--font-plex-mono', '"IBM Plex Mono"'],
};

/** Canvas font shorthands with `#` where the size goes. Filled in by `loadLabelFonts`. */
const FONT = {} as Record<FontKey, string>;

function resolveFonts(): void {
    const cs = getComputedStyle(document.documentElement);
    (Object.keys(FONT_SPEC) as FontKey[]).forEach((k) => {
        const [style, cssVar, fallback] = FONT_SPEC[k];
        FONT[k] = `${style} # ${cs.getPropertyValue(cssVar).trim() || fallback}, sans-serif`;
    });
}

let fontsReady: Promise<void> | null = null;

/** Resolves once the label faces are usable (or after 3.5 s, whichever comes first). */
export function loadLabelFonts(): Promise<void> {
    if (fontsReady) return fontsReady;
    resolveFonts();
    const load = Promise.all(Object.values(FONT).map((f) => document.fonts.load(f.replace('#', '48px'), 'Aa0')))
        .then(() => document.fonts.ready)
        .then(() => undefined, () => undefined);
    fontsReady = Promise.race([load, new Promise<void>((r) => setTimeout(r, 3500))]);
    return fontsReady;
}

let logoP: Path2D[] | null = null;
function logoPaths(): Path2D[] {
    if (!logoP) logoP = LOGO_PATHS.map((d) => new Path2D(d));
    return logoP;
}

function get2d(cv: HTMLCanvasElement): Ctx {
    const c = cv.getContext('2d');
    if (!c) throw new Error('2D canvas is not available');
    return c;
}

function setFont(c: Ctx, font: string, o: TxOpts) { c.font = font.replace('#', '100px'); if ('letterSpacing' in c) c.letterSpacing = ((o.ls || 0) * 100) + 'px'; }
function tw(c: Ctx, s: string, size: number, font: string, o: TxOpts = {}): number { c.save(); setFont(c, font, o); const w = c.measureText(s).width * size / 100; c.restore(); return w; }
function tx(c: Ctx, s: string, x: number, y: number, size: number, font: string, o: TxOpts = {}): void {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
  const k = size / 100; c.scale(k, k * (o.sy || 1)); setFont(c, font, o);
  c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic';
  if (o.maxW) { const w = c.measureText(s).width * k; if (w > o.maxW) c.scale(o.maxW / w, 1); }
  c.fillStyle = o.color || INK; c.fillText(s, 0, 0); c.restore();
}
const fitS = (c: Ctx, s: string, font: string, maxW: number, maxS: number, o?: TxOpts): number => Math.min(maxS, 10 * maxW / Math.max(.01, tw(c, s, 10, font, o)));
function target(c: Ctx, cx: number, cy: number, r: number, col: string, lw: number) {
  c.save(); c.strokeStyle = col; c.lineWidth = lw;
  for (const k of [1, .66, .33]) { c.beginPath(); c.arc(cx, cy, r * k, 0, 7); c.stroke(); }
  c.beginPath(); for (let a = 0; a < 4; a++) { const t = a * Math.PI / 2 + Math.PI / 4, co = Math.cos(t), si = Math.sin(t); c.moveTo(cx + co * r * .2, cy + si * r * .2); c.lineTo(cx + co * r * 1.34, cy + si * r * 1.34); }
  c.stroke(); c.restore();
}
function barcode(c: Ctx, x: number, y: number, w: number, h: number, seed: number, col: string, vert: boolean) {
  const r = rng(seed), L = vert ? h : w; c.fillStyle = col; let p = 0;
  while (p < L) { const b = .08 + r() * .22, d = Math.min(b, L - p); if (r() > .42) { if (vert) c.fillRect(x, y + p, w, d); else c.fillRect(x + p, y, d, h); } p += b; }
}
function matrix(c: Ctx, x: number, y: number, size: number, n: number, seed: number, col: string) {
  const r = rng(seed), q = size / n; c.fillStyle = col;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const edge = i === 0 || j === n - 1 || ((j === 0 || i === n - 1) && (i + j) % 2 === 0);
    if (edge || (i > 0 && j > 0 && i < n - 1 && j < n - 1 && r() > .5)) c.fillRect(x + i * q, y + j * q, q * 1.03, q * 1.03);
  }
}
function logo(c: Ctx, x: number, y: number, size: number, col: string) { c.save(); c.translate(x, y); c.scale(size / 48, size / 48); c.fillStyle = col; for (const p of logoPaths()) c.fill(p); c.restore(); }
function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, rot: number, fill: string, txt: string, col: string) {
  c.save(); c.translate(cx, cy); c.rotate(rot);
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill();
  c.beginPath(); c.ellipse(0, 0, rx * .87, ry * .76, 0, 0, 7); c.strokeStyle = col; c.lineWidth = .09; c.stroke();
  tx(c, txt, 0, ry * .38, ry * 1.08, FONT.kanit, { align: 'center', color: col });
  c.restore();
}
const on = (col: string): string => lum(col) < .45 ? PAPER : INK;
const P: Record<Template, (c: Ctx, m: CardMember, p: Palette) => void> = {
  A(c, m, p) { // 세로 로고타이프 + 스티커
    c.fillStyle = p.bg; c.fillRect(0, 0, LW, LH);
    const f = FONT[m.font], s = fitS(c, m.name, f, LH - 3.2, 8.6, { ls: -.01 }), sy = clamp(11.6 / (s * .72), 1, 2.5);
    tx(c, m.name, 2.1 + s * .72 * sy, LH - 1.6, s, f, { rot: -Math.PI / 2, sy, color: lum(p.bg) > .53 ? INK : p.tone, ls: -.01 });
    c.fillStyle = p.st; c.fillRect(LW - 5, 1.5, 3.5, 3.5); target(c, LW - 3.25, 2.95, 1, on(p.st), .11);
    tx(c, 'NO.' + pad2(m.no), LW - 3.25, 4.7, .48, FONT.monob, { align: 'center', color: on(p.st), ls: .04 });
    oval(c, LW - 5.3, 7.4, 3.5, 1.25, -.07, INK, 'PHYLAB', p.bg);
    c.fillStyle = PAPER; c.fillRect(.9, LH - 9.6, 1.5, 6.2); barcode(c, 1.1, LH - 9.4, 1.1, 4.4, hash(m.name), INK, true);
    tx(c, pad2(m.no), 1.65, LH - 3.9, .68, FONT.monob, { align: 'center' });
    c.fillStyle = p.st2; c.fillRect(2.9, LH - 3.4, 7.8, 2.15);
    ['PHYSICAL LAB', m.role.toUpperCase()].forEach((l, i) => tx(c, l, 3.15, LH - 2.54 + i * .8, .56, FONT.mono, { color: on(p.st2), ls: .03 }));
  },
  B(c, m, p) { // 스펙 라벨
    c.fillStyle = BONE; c.fillRect(0, 0, LW, LH); c.fillStyle = p.bg; c.fillRect(0, 0, LW, 4.7);
    const tc = on(p.bg); logo(c, 1.1, .95, 2.8, tc);
    tx(c, 'PHYSICAL LAB', 4.6, 2.35, 1.18, FONT.inter, { color: tc, ls: .03 }); tx(c, 'MEMBER CARD', 4.6, 3.6, .6, FONT.mono, { color: tc, ls: .08 });
    const ns = pad2(m.no), nsz = 10.8; tx(c, ns, 1, 15.6, nsz, FONT.shoulders, { ls: -.01 });
    const x = Math.max(11, 1 + tw(c, ns, nsz, FONT.shoulders, { ls: -.01 }) + 1.1), mw = LW - 1.1 - x;
    [['ROLE', m.role.toUpperCase()], ['POSTS', String(m.logs)], ['UNIT', ns + '/' + m.total]].forEach(([k, v], i) => {
      const y = 7.6 + i * 3; tx(c, k, x, y, .56, FONT.mono, { color: 'rgba(12,12,12,.6)', ls: .1 }); tx(c, v, x, y + 1.25, 1.02, FONT.monob, { ls: .02, maxW: mw });
      c.fillStyle = 'rgba(12,12,12,.3)'; c.fillRect(x, y + 1.75, mw, .06);
    });
    c.fillStyle = INK; c.fillRect(1.1, 17, LW - 2.2, .14);
    const s = fitS(c, m.name, FONT.inter, LW - 2.2, 4.3, { ls: -.02 }); tx(c, m.name, 1.1, 20.95, s, FONT.inter, { ls: -.02 });
    c.fillStyle = INK; c.fillRect(1.1, 21.85, LW - 2.2, .07);
    barcode(c, 1.1, 22.6, 10.6, 1.6, hash(m.name), INK, false);
    c.fillStyle = p.bg; c.fillRect(LW - 5.1, 22.6, 4, 1.6); tx(c, 'PL-SD', LW - 3.1, 23.7, .68, FONT.monob, { align: 'center', color: tc, ls: .04 });
  },
  C(c, m, p) { // 경고 라벨
    c.fillStyle = p.bg; c.fillRect(0, 0, LW, LH);
    const stripes = (y: number, h: number) => { c.save(); c.beginPath(); c.rect(0, y, LW, h); c.clip(); c.fillStyle = INK; for (let x = -6; x < LW + 2; x += 2.6) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + 1.3, y + h); c.lineTo(x + 1.3 + h, y); c.lineTo(x + h, y); c.fill(); } c.restore(); };
    stripes(0, 3.3); stripes(LH - 1.1, 1.1);
    const tag = (m.field[0] || 'Physical Layer').toUpperCase(), mw = LW - 8.6, tg = Math.min(mw, tw(c, tag, .8, FONT.monob, { ls: .06 }));
    c.fillStyle = INK; c.fillRect(1.2, 4.6, tg + 1.3, 1.95); tx(c, tag, 1.85, 5.9, .8, FONT.monob, { color: p.bg, ls: .06, maxW: mw });
    tx(c, 'NO.' + pad2(m.no), LW - 1.2, 5.9, .8, FONT.monob, { align: 'right', ls: .06 });
    const nm = m.name.toUpperCase(), s = fitS(c, nm, FONT.shoulders, LW - 2.4, 9.4), by = 8.1 + s * .73;
    tx(c, nm, 1.2, by, s, FONT.shoulders); c.fillStyle = INK; c.fillRect(1.2, by + .9, LW - 2.4, .2);
    tx(c, m.role.toUpperCase() + ' — PHYSICAL LAB', 1.2, by + 2.25, .64, FONT.mono, { ls: .04 });
    barcode(c, 1.2, LH - 5.6, 9, 2.5, hash(m.name), INK, false);
    c.beginPath(); c.arc(LW - 4.2, LH - 5, 2.9, 0, 7); c.fillStyle = INK; c.fill(); logo(c, LW - 6.05, LH - 6.9, 3.8, p.bg);
  },
  D(c, m, p) { // 톤온톤
    const dark = m.pk !== 'silver', bg = dark ? '#10141b' : p.bg, tone = dark ? '#354258' : p.tone, ink = dark ? '#e6edf6' : INK, acc = dark ? p.st : '#3b5193';
    c.fillStyle = bg; c.fillRect(0, 0, LW, LH);
    c.fillStyle = dark ? 'rgba(225,233,248,.16)' : 'rgba(12,12,12,.16)'; for (let y = 1.5; y < LH; y += 1.5) for (let x = 1.5; x < LW; x += 1.5) c.fillRect(x, y, .1, .1);
    const f = FONT[m.font], s = fitS(c, m.name, f, LH - 3.2, 8.6), sy = clamp(12.2 / (s * .72), 1, 2.6);
    tx(c, m.name, LW - 1.9 - s * .72 * sy, 1.6, s, f, { rot: Math.PI / 2, sy, color: tone });
    c.fillStyle = acc; c.fillRect(1.3, 1.5, 2.2, 2.2);
    tx(c, 'NO.' + pad2(m.no), 4.1, 2.45, .72, FONT.monob, { color: ink, ls: .08 }); tx(c, m.role.toUpperCase(), 4.1, 3.5, .56, FONT.mono, { color: ink, ls: .1 });
    const hs = fitS(c, m.name, FONT.inter, 8.4, 2.3, { ls: -.01 }); tx(c, m.name, 1.3, LH - 5.6, hs, FONT.inter, { color: ink, ls: -.01 });
    c.fillStyle = ink; c.fillRect(1.3, LH - 4.9, 8.4, .07);
    ['PHYSICAL LAB', m.role.toUpperCase()].forEach((l, i) => tx(c, l, 1.3, LH - 3.8 + i * .85, .52, FONT.mono, { color: ink, ls: .1 }));
    c.fillStyle = acc; c.fillRect(1.3, LH - 1.25, 8.4, .12);
  },
  E(c, m, p) { // 손글씨 라벨
    c.fillStyle = '#e9edf4'; c.fillRect(0, 0, LW, LH);
    c.fillStyle = 'rgba(40,70,160,.2)'; for (let y = 7.6; y < LH - .6; y += 2.9) c.fillRect(0, y, LW, .07);
    c.fillStyle = '#3b5193'; c.fillRect(0, 4.7, LW, .14); c.fillRect(0, 5.05, LW, .05);
    tx(c, 'PHYSICAL LAB', 1.2, 2.3, .98, FONT.monob, { color: '#1a1a1a', ls: .06 }); tx(c, m.role.toUpperCase(), 1.2, 3.6, .56, FONT.mono, { color: '#1a1a1a', ls: .1 });
    tx(c, 'no.' + pad2(m.no), LW - 1.2, 3.3, 1.9, FONT.marker, { align: 'right', color: '#3b5193', rot: -.06 });
    const s = fitS(c, m.name, FONT.marker, LW - 3.2, 6.4), w = tw(c, m.name, s, FONT.marker);
    c.save(); c.translate(LW / 2, 12.4); c.rotate(-.06); tx(c, m.name, 0, s * .32, s, FONT.marker, { align: 'center', color: '#16161b' });
    c.strokeStyle = '#16161b'; c.lineWidth = .3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w / 2 - .2, s * .32 + 1.25); c.quadraticCurveTo(0, s * .32 + .55, w / 2 + .7, s * .32 + 1.45); c.stroke(); c.restore();
    tx(c, m.field[0] || m.role, 1.6, 21.15, 1.55, FONT.marker, { color: '#3b5193', rot: -.03, maxW: 12 });
    c.beginPath(); c.arc(LW - 3.2, LH - 3.3, 1.9, 0, 7); c.fillStyle = p.bg; c.fill(); logo(c, LW - 4.4, LH - 4.55, 2.5, '#e9edf4');
  },
  F(c, m, p) { // 오실로스코프 파형
    c.fillStyle = p.bg; c.fillRect(0, 0, LW, LH); const w = on(p.bg), gy0 = 6.4, gy1 = 19.4, cy = (gy0 + gy1) / 2;
    c.fillStyle = 'rgba(255,255,255,.17)'; for (let x = 0; x <= LW; x += 2.5) c.fillRect(x - .03, gy0, .06, gy1 - gy0); for (let y = gy0; y <= gy1 + .01; y += 2.6) c.fillRect(0, y - .03, LW, .06);
    const r = rng(hash(m.name)), gx = 5 + r() * 9, ph = r() * 6, fq = 1.4 + r() * 1.2;
    const trace = (off: number, col: string, lw: number) => {
      c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath();
      for (let x = 0; x <= LW + .01; x += .14) { const d = x - gx; let v = Math.sin(x * fq + ph) * .55 + Math.sin(x * 7.3 + ph) * .12; if (d > -.15 && d < 0) v -= 5 * (1 + d / .15); else if (d >= 0 && d < 2.4) v -= 5 * Math.exp(-d * 2.6) * Math.cos(d * 9); if (x) c.lineTo(x, cy + off + v); else c.moveTo(x, cy + off + v); }
      c.stroke();
    };
    trace(2.7, p.tone, .12); trace(0, w, .2);
    c.setLineDash([.35, .3]); c.strokeStyle = p.st; c.lineWidth = .1; c.beginPath(); c.moveTo(gx, gy0); c.lineTo(gx, gy1); c.stroke(); c.setLineDash([]);
    c.fillStyle = p.st; c.beginPath(); c.moveTo(0, cy - .55); c.lineTo(.95, cy); c.lineTo(0, cy + .55); c.fill();
    const f = FONT[m.font], s = fitS(c, m.name, f, LW - 2.4, 3.1, { ls: -.03 }); tx(c, m.name, 1.2, 3.85, s, f, { color: w, ls: -.03 });
    tx(c, 'NO.' + pad2(m.no) + ' — ' + m.role.toUpperCase(), 1.2, 5.4, .58, FONT.mono, { color: w, ls: .1 });
    c.fillStyle = w; c.fillRect(1.2, 20.6, 2.5, 1.3); tx(c, 'CH1', 2.45, 21.55, .68, FONT.monob, { align: 'center', color: p.bg });
    tx(c, '500mV/  200ns/', 4.2, 21.55, .62, FONT.mono, { color: w, ls: .06 });
    tx(c, (m.field[0] || 'physical layer').toUpperCase(), 1.2, 23.5, .66, FONT.monob, { color: w, ls: .08, maxW: 11.5 });
    c.fillStyle = PAPER; c.fillRect(LW - 5, 20.5, 3.8, 3.5); logo(c, LW - 4.55, 20.75, 2.9, INK);
  },
  G(c, m, p) { // 반반 라벨
    const sp = LH * .58, tc = on(p.bg); c.fillStyle = p.bg; c.fillRect(0, 0, LW, sp); c.fillStyle = BONE; c.fillRect(0, sp, LW, LH - sp);
    c.save(); c.beginPath(); c.rect(0, 0, LW, sp); c.clip(); logo(c, 2.6, -2.4, 19.5, p.tone); c.restore();
    tx(c, 'PHYSICAL LAB', 1.2, 2.2, .86, FONT.inter, { color: tc, ls: .05 }); tx(c, 'NO.' + pad2(m.no), LW - 1.2, 2.2, .8, FONT.monob, { align: 'right', color: tc, ls: .06 });
    c.save(); c.translate(LW - 6.6, sp); c.rotate(-.1); c.fillStyle = p.st; c.fillRect(-.2, -1.05, 6.2, 2.1); tx(c, m.role.toUpperCase(), 2.9, .32, .78, FONT.monob, { align: 'center', color: on(p.st), ls: .08, maxW: 5.4 }); c.restore();
    const f = FONT[m.font], s = fitS(c, m.name, f, LW - 2.6, 5, { ls: -.02 }); tx(c, m.name, 1.1, sp + 5.4, s, f, { ls: -.02 });
    c.fillStyle = INK; c.fillRect(1.2, sp + 6.3, LW - 2.4, .1);
    tx(c, m.logs + (m.logs === 1 ? ' POST' : ' POSTS'), 1.2, sp + 7.7, .66, FONT.monob, { ls: .08 }); tx(c, (m.field[0] || 'Physical Layer').toUpperCase(), 1.2, sp + 8.75, .56, FONT.mono, { ls: .08, maxW: 9 });
    barcode(c, LW - 8.2, sp + 7.1, 7, 1.9, hash(m.name), INK, false);
  },
};
let grainC: HTMLCanvasElement | null = null;
function grainCv(): HTMLCanvasElement { if (grainC) return grainC; const n = 160, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = get2d(cv), d = x.createImageData(n, n), r = rng(3); for (let i = 0; i < n * n; i++) { const v = r() * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); grainC = cv; return cv; }
/** The front label, `k` pixels per millimetre. */
export function paintLabel(m: CardMember, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = Math.round(LW * k); cv.height = Math.round(LH * k);
  const c = get2d(cv); c.scale(cv.width / LW, cv.height / LH); P[m.tpl](c, m, PAL[m.pk]);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .1; c.globalCompositeOperation = 'overlay'; const pat = c.createPattern(grainCv(), 'repeat'); if (pat) { c.fillStyle = pat; c.fillRect(0, 0, cv.width, cv.height); }
  return cv;
}
/** The print on the back of the card (transparent, sits on the plastic). */
export function paintBack(m: CardMember, k: number): HTMLCanvasElement {
  const BW = 20, BH = 21, cv = document.createElement('canvas'); cv.width = Math.round(BW * k); cv.height = Math.round(BH * k);
  const c = get2d(cv); c.scale(k, k); const ink = m.body === 'w' ? 'rgba(18,18,20,.86)' : 'rgba(224,232,247,.86)';
  tx(c, 'PHYSICAL LAB', .2, 1.7, 1.4, FONT.inter, { color: ink, ls: .03 }); tx(c, m.role.toUpperCase(), BW - .2, 1.6, .58, FONT.mono, { align: 'right', color: ink, ls: .1 });
  c.fillStyle = ink; c.fillRect(.2, 2.5, BW - .4, .08);
  const bn = m.name, s = fitS(c, bn, FONT.inter, 12.6, 3.3, { ls: -.01 }); tx(c, bn, .2, 6.6, s, FONT.inter, { color: ink, ls: -.01 });
  const rows = [['UNIT', pad2(m.no) + ' / ' + m.total], ['ROLE', m.role.toUpperCase()], ['POSTS', String(m.logs)], ['FIELD', (m.field[0] || '—').toUpperCase()]];
  rows.forEach(([a, b], i) => { const y = 8.9 + i * 1.5; tx(c, a, .2, y, .56, FONT.mono, { color: ink, ls: .1 }); tx(c, b, 3.6, y, .62, FONT.monob, { color: ink, ls: .06, maxW: 9.4 }); c.fillStyle = ink; c.fillRect(.2, y + .42, 13, .04); });
  matrix(c, 14.6, 3.5, 5.2, 13, hash(m.name + '#'), ink); tx(c, 'ID ' + hash(m.name).toString(16).toUpperCase().padStart(8, '0'), 14.6, 9.7, .5, FONT.mono, { color: ink, ls: .06 });
  c.fillStyle = ink; c.fillRect(.2, 15.6, BW - .4, .08); logo(c, .2, 16.5, 3, ink);
  ['PHYSICAL LAB', m.name].forEach((l, i) => tx(c, l, 4, 17.68 + i * 1.19, .7, FONT.mono, { color: ink, ls: .09, maxW: 12 }));
  c.fillStyle = ink; c.beginPath(); c.moveTo(BW - 2.2, 18.9); c.lineTo(BW - 1.2, 17.1); c.lineTo(BW - .2, 18.9); c.closePath(); c.fill(); tx(c, 'INSERT', BW - 1.2, 19.9, .5, FONT.monob, { align: 'center', color: ink, ls: .1 });
  return cv;
}
