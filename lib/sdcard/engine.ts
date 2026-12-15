/*
 * The 3D SD cards. One transparent, viewport-sized WebGL canvas sits above the page;
 * every frame each card is moved to the DOM box ("anchor") a page registered for it
 * in ./store, so cards scroll with the layout and fly between layouts.
 *
 * Camera units are CSS pixels (origin at the viewport centre, y up); card geometry
 * is in millimetres and scaled so that the 32 mm card fills its anchor's height.
 */
import * as THREE from "three";
import type { CardMember } from "./design";
import { paintBack, paintLabel } from "./labels";
import { sd, type CardHandle, type EngineApi } from "./store";
import { rng } from "./util";

interface Pose { x: number; y: number; z: number; h: number }
interface Target extends Pose { rx: number; ry: number; rz: number; cull?: boolean }
type Axis = "x" | "y" | "z";
const AXES: Axis[] = ["x", "y", "z"];
const ROT: Record<Axis, "rx" | "ry" | "rz"> = { x: "rx", y: "ry", z: "rz" };

function ctx2d(cv: HTMLCanvasElement): CanvasRenderingContext2D {
  const c = cv.getContext("2d");
  if (!c) throw new Error("2D canvas is not available");
  return c;
}

/** Throws when WebGL is unavailable; the caller falls back to flat label images. */
export function createEngine(canvas: HTMLCanvasElement): EngineApi {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(), FOV = 26, cam = new THREE.PerspectiveCamera(FOV, 1, 100, 9000);
  let W = 1, H = 1;
  function resize() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H); cam.aspect = W / H; cam.position.z = (H / 2) / Math.tan(FOV * Math.PI / 360); cam.near = cam.position.z * .25; cam.far = cam.position.z * 3; cam.updateProjectionMatrix(); }
  resize();

  // studio environment for reflections
  { const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: 0x060607, side: THREE.BackSide })));
    const soft = (w: number, h: number, x: number, y: number, z: number, i: number, col = 0xffffff) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); me.position.set(x, y, z); me.lookAt(0, 0, 0); env.add(me); };
    soft(10, 5, 0, 6.4, 3, 13); soft(3, 9, -9, 1, 4, 5, 0xcfe0ff); soft(2.5, 8, 9, 0, -2, 4, 0xe7eaff); soft(7, 2, 0, -6, 5, 1.4); soft(12, 7, 0, 1.5, 11, .7);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .035).texture; pm.dispose(); }
  scene.add(new THREE.AmbientLight(0xffffff, .22));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-.6, 1, 1.2); scene.add(key);
  const pl = new THREE.DirectionalLight(0xffffff, 1.1); pl.position.set(0, .4, 1); scene.add(pl);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 1.5); rim.position.set(.8, .4, -1); scene.add(rim);

  // geometry (mm)
  const TH = 2.1, BV = .22;
  const rr = <T extends THREE.Path>(s: T, x: number, y: number, w: number, h: number, r: number): T => { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const merge = (gs: THREE.BufferGeometry[]): THREE.BufferGeometry => { const ps = gs.map(g => g.index ? g.toNonIndexed() : g); let n = 0; ps.forEach(g => n += g.attributes.position.count); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0; for (const g of ps) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return out; };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  const mkBody = () => { const s = new THREE.Shape(), R = 1;
    s.moveTo(-12 + R, -16); s.lineTo(12 - R, -16); s.quadraticCurveTo(12, -16, 12, -16 + R);
    s.lineTo(12, 5.5); s.lineTo(11.35, 5.8); s.lineTo(11.35, 7.4); s.lineTo(12, 7.7); s.lineTo(12, 11.8); s.lineTo(7.8, 16);
    s.lineTo(-12 + R, 16); s.quadraticCurveTo(-12, 16, -12, 16 - R);
    s.lineTo(-12, 9.2); s.lineTo(-11.15, 9); s.lineTo(-11.15, 2.4); s.lineTo(-12, 2.2); s.lineTo(-12, -16 + R); s.quadraticCurveTo(-12, -16, -12 + R, -16); return s; };
  const bs = mkBody();
  const body = new THREE.ExtrudeGeometry(bs, { depth: TH - 2 * BV, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelOffset: -BV, bevelSegments: 3, curveSegments: 6 }); body.translate(0, 0, -(TH - 2 * BV) / 2);
  const tiny = { bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelOffset: -.04, bevelSegments: 1, curveSegments: 6 };
  const lipS = rr(new THREE.Shape(), -10.7, -13.8, 21.4, 26.5, 1.9); lipS.holes.push(rr(new THREE.Path(), -10.12, -13.22, 20.24, 25.34, 1.42));
  const lip = new THREE.ExtrudeGeometry(lipS, { depth: .07, ...tiny }); lip.translate(0, 0, TH / 2 - .02);
  const ridge = new THREE.ExtrudeGeometry(rr(new THREE.Shape(), -7.2, -15.42, 14.4, .72, .36), { depth: .1, ...tiny }); ridge.translate(0, 0, TH / 2 - .02);
  const ribs: THREE.BufferGeometry[] = [], pads: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) { const x = -8.05 + i * 2.5; ribs.push(i < 7 ? box(.45, 6.5, .5, x, 12, -TH / 2 - .1) : box(.45, 5, .5, x, 11.2, -TH / 2 - .1)); }
  for (let i = 0; i < 8; i++) { const x = -9.3 + i * 2.5; pads.push(i < 7 ? box(1.55, 5.6, .08, x, 12, -TH / 2 - .02) : box(1.55, 5, .08, x, 11.7, -TH / 2 - .02)); }
  pads.push(box(1.05, 3.2, .08, 10.45, 10, -TH / 2 - .02));
  const GEO: Record<string, THREE.BufferGeometry> = { plastic: merge([body, lip, ridge, ...ribs]), pads: merge(pads), sw: new THREE.BoxGeometry(.95, 2.5, 1.2) };
  { const g = new THREE.ShapeGeometry(rr(new THREE.Shape(), -10, -13.1, 20, 25.1, 1.3), 8), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 10) / 20, (p.getY(i) + 13.1) / 25.1); g.translate(0, 0, TH / 2 + .04); GEO.label = g; }
  { const g = new THREE.PlaneGeometry(20, 21); g.rotateY(Math.PI); g.translate(0, -3.2, -TH / 2 - .012); GEO.back = g; }

  // materials
  const noise = (() => { const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = ctx2d(cv), d = x.createImageData(n, n), r = rng(7); for (let i = 0; i < n * n; i++) { const s = r(), v = s < .05 ? 110 + r() * 40 : s > .96 ? 255 : 196 + r() * 44; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.085, .085); t.anisotropy = ANISO; return t; })();
  const plastic = (col: number) => new THREE.MeshStandardMaterial({ color: col, roughness: .92, metalness: 0, roughnessMap: noise, bumpMap: noise, bumpScale: .8, envMapIntensity: .95 });
  const MAT = {
    body: { k: plastic(0x121417), g: plastic(0x2c3038), w: plastic(0xd8dce4) },
    contacts: new THREE.MeshStandardMaterial({ color: 0xb4bfcd, metalness: 1, roughness: .32, envMapIntensity: 1.4 }),
    sw: {
      b: new THREE.MeshStandardMaterial({ color: 0x9ab6f0, roughness: .55 }),
      m: new THREE.MeshStandardMaterial({ color: 0x99d9d2, roughness: .55 }),
      w: new THREE.MeshStandardMaterial({ color: 0xe8edf5, roughness: .55 }),
    },
  };

  class Card implements CardHandle {
    m: CardMember; g = new THREE.Group(); lm: THREE.MeshStandardMaterial; sw: THREE.Mesh; bk: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
    a: Pose = { x: 0, y: 0, z: 0, h: 0 }; o: Pose = { x: 0, y: 0, z: 0, h: 0 }; r = { x: 0, y: 0, z: 0 }; v = { x: 0, y: 0, z: 0 };
    T: Target | null = null; lastT: Target | null = null; dead: Target | null = null;
    tkey = ""; key = ""; vis = false; delay = 0; stag = 0; spin = 0; hv = 0; res = 0; lock = 0; locked = false; drag = false;
    constructor(m: CardMember) {
      this.m = m; const g = this.g; g.rotation.order = "YXZ"; g.visible = false;
      g.add(new THREE.Mesh(GEO.plastic, MAT.body[m.body]));
      this.lm = new THREE.MeshStandardMaterial({ roughness: m.tpl === "D" ? .3 : m.tpl === "E" ? .82 : .46, metalness: 0, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      g.add(new THREE.Mesh(GEO.label, this.lm)); g.add(new THREE.Mesh(GEO.pads, MAT.contacts));
      this.sw = new THREE.Mesh(GEO.sw, MAT.sw[m.sw]); this.sw.position.set(-11.58, 7.6, 0); g.add(this.sw);
      scene.add(g);
      this.paint(26);
    }
    /** (Re)paints the label at `k` pixels per millimetre. */
    paint(k: number, force = false) { if (this.res === k && !force) return; this.res = k; if (this.lm.map) this.lm.map.dispose(); const t = new THREE.CanvasTexture(paintLabel(this.m, k)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; this.lm.map = t; this.lm.needsUpdate = true; }
    /** Adds the print on the back; only cards that can be flipped need it. */
    back(force = false) {
      if (this.bk && !force) return;
      const t = new THREE.CanvasTexture(paintBack(this.m, 44)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
      if (this.bk) { if (this.bk.material.map) this.bk.material.map.dispose(); this.bk.material.map = t; this.bk.material.needsUpdate = true; return; }
      this.bk = new THREE.Mesh(GEO.back, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, metalness: 0, depthWrite: false })); this.g.add(this.bk);
    }
    /** Takes over newer data for the same person and reprints the label if it shows any of it. */
    sync(m: CardMember) {
      const o = this.m; if (o === m) return; this.m = m;
      if (o.name !== m.name || o.logs !== m.logs || o.no !== m.no || o.total !== m.total || o.role !== m.role || o.field[0] !== m.field[0]) { this.paint(this.res, true); if (this.bk) this.back(true); }
    }
  }
  const cards = new Map<string, Card>();
  const cardFor = (m: CardMember): Card => { let c = cards.get(m.id); if (c) c.sync(m); else { c = new Card(m); cards.set(m.id, c); } return c; };
  const rect = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W / 2, y: -(r.top + r.height / 2 - H / 2), h: r.height, top: r.top, bottom: r.bottom }; };
  const ps = { x: 0, y: 0 }, mo = RM ? 0 : 1;
  let selId: string | null = null;

  // The selected member gets a full-resolution label and a printed back.
  const select = (c: Card) => {
    const prev = selId ? cards.get(selId) : undefined; selId = c.m.id; c.paint(52); c.back(); c.spin = -.24;
    if (prev && prev !== c) setTimeout(() => { if (selId !== prev.m.id) prev.paint(26); }, 900);
  };

  function layout(t: number) {
    for (const c of cards.values()) c.T = null;
    const fan = sd.fan;
    if (fan) {
      const a = rect(fan.anchor);
      for (const item of fan.cards) {
        if (!item.height) continue;
        const c = cardFor(item.member);
        const active = fan.active === item.member.id;
        c.hv += (Number(active) - c.hv) * (RM ? 1 : .2);
        // Keep the projected silhouette aligned with its link as it moves in depth.
        const z = active ? item.height * .18 : item.z;
        const scale = (cam.position.z - z) / cam.position.z;
        const lift = c.hv * item.height * .12;
        c.T = {
          x: (a.x + item.x) * scale,
          y: (a.y - item.y + lift + Math.sin(t * .8 + item.x * .01) * 2 * mo) * scale,
          z, h: item.height * (1 + c.hv * .05) * scale,
          rx: .065 - ps.y * .1, ry: item.yaw * (1 - c.hv) + ps.x * .13,
          rz: -item.roll * (1 - c.hv * .8),
          cull: a.top > H + a.h / 2 || a.bottom < -a.h / 2,
        };
        c.tkey = "fan";
        c.stag = 0;
      }
    }
    for (const s of sd.slots.values()) {
      const c = cardFor(s.member), a = rect(s.el), hh = s.hov, i = s.order;
      c.hv += ((hh.on ? 1 : 0) - c.hv) * .16;
      c.T = { x: a.x, y: a.y + Math.sin(t * .9 + i * .7) * 1.4 * mo, z: 28 * c.hv, h: a.h * (1 + .07 * c.hv), rx: .03 - hh.y * .55 * c.hv, ry: hh.x * .85 * c.hv + Math.sin(t * .6 + i) * .05 * mo, rz: 0, cull: a.bottom < -160 || a.top > H + 160 }; c.tkey = "slot" + sd.epoch; c.stag = Math.min(i * 12, 100);
    }
    const st = sd.stage;
    if (st) {
      const c = cardFor(st.member), a = rect(st.anchor), free = st.over && !st.dragging, hx = free ? st.sx : 0, hy = free ? st.sy : 0;
      if (selId !== st.member.id) select(c);
      c.T = { x: a.x, y: a.y + Math.sin(t * .9) * 4 * mo, z: 0, h: a.h, rx: .06 - hy * .32 + Math.sin(t * .7) * .03 * mo, ry: st.yaw + hx * .42 + Math.sin(t * .55) * .09 * mo, rz: Math.sin(t * .4) * .012 * mo }; c.tkey = "stage"; c.stag = 0;
    } else if (selId) { const p = cards.get(selId); selId = null; if (p) setTimeout(() => { if (selId !== p.m.id) p.paint(26); }, 900); }
    for (const s of sd.minis.values()) {
      if (st && s.member.id === st.member.id) continue;
      const c = cardFor(s.member), a = rect(s.el), hh = s.hov; c.hv += ((hh.on ? 1 : 0) - c.hv) * .2;
      c.T = { x: a.x, y: a.y + 7 * c.hv, z: 0, h: a.h * (1 + .22 * c.hv), rx: 0, ry: hh.x * .6 * c.hv, rz: 0 }; c.tkey = "rack"; c.stag = Math.min(s.order * 8, 100);
    }
  }
  function step(c: Card, dt: number, now: number): boolean {
    let T = c.T;
    if (!T) {
      if (RM || !c.vis || (!sd.stage && !sd.slots.size && !sd.minis.size)) { c.vis = c.g.visible = false; return false; }
      if (c.key !== "dead" || !c.dead) { const L = c.lastT ?? { ...c.a, rx: c.r.x, ry: c.r.y, rz: c.r.z }; c.key = "dead"; c.dead = { ...L, h: 0, ry: L.ry + .4, cull: false }; c.o = { x: c.a.x - L.x, y: c.a.y - L.y, z: c.a.z - L.z, h: c.a.h }; c.delay = 0; }
      T = c.dead;
    } else if (!c.vis) {
      c.vis = true; c.key = c.tkey; c.o = { x: 0, y: -22, z: -70, h: -T.h * .12 }; c.r = { x: T.rx + .15, y: T.ry + .32, z: T.rz }; c.v = { x: 0, y: 0, z: 0 }; c.delay = now + c.stag; c.spin = 0;
    } else if (c.key !== c.tkey) {
      c.key = c.tkey; c.o = { x: c.a.x - T.x, y: c.a.y - T.y, z: c.a.z - T.z, h: c.a.h - T.h }; c.delay = now + c.stag; if (c.spin) { c.r.y += c.spin; c.spin = 0; }
    }
    if (RM) {
      c.o.x = c.o.y = c.o.z = c.o.h = 0;
      if (!c.drag) for (const ax of AXES) c.r[ax] = T[ROT[ax]];
    } else if (now >= c.delay) { const k = Math.exp(-dt * (c.key === "dead" ? 17 : 9)); c.o.x *= k; c.o.y *= k; c.o.z *= k; c.o.h *= k;
      if (!c.drag) for (const ax of AXES) { const acc = (T[ROT[ax]] - c.r[ax]) * 90 - c.v[ax] * 13; c.v[ax] += acc * dt; c.r[ax] += c.v[ax] * dt; } }
    c.a.x = T.x + c.o.x; c.a.y = T.y + c.o.y; c.a.z = T.z + c.o.z; c.a.h = Math.max(0, T.h + c.o.h);
    const lift = Math.min(170, Math.hypot(c.o.x, c.o.y) * .22);
    c.g.position.set(c.a.x, c.a.y, c.a.z + lift); c.g.scale.setScalar(Math.max(.0001, c.a.h / 32)); c.g.rotation.set(c.r.x, c.r.y, c.r.z);
    if (c.key === "dead") { if (c.a.h < 1.5) { c.vis = false; c.key = ""; c.g.visible = false; return false; } } else c.lastT = T;
    c.lock += ((c.locked ? 1 : 0) - c.lock) * .2; c.sw.position.y = 7.6 - 3.8 * c.lock;
    c.g.visible = !T.cull; return c.g.visible;
  }
  let last = performance.now(), was = true, raf = 0;
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ps.x += (sd.ptr.x - ps.x) * .07 * mo; ps.y += (sd.ptr.y - ps.y) * .07 * mo; pl.position.set(ps.x * 1.3, -ps.y * 1.3 + .4, 1);
    layout(now / 1000);
    let any = false;
    for (const c of cards.values()) if (step(c, dt, now)) any = true;
    if (any || was) renderer.render(scene, cam);
    was = any;
    // The About section registers only while it is near the viewport.
    if (any || sd.fan || sd.slots.size || sd.minis.size || sd.stage) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    cardOf: (id) => cards.get(id) ?? null,
    resize,
    kick() { if (!raf) raf = requestAnimationFrame(frame); },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
