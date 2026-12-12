// Original blocky (6-block) cast with drawn faces (roblox-in-this-town: characters_and_faces.md).
// Reusable: Look options (hair styles, cap, blazer, quarter-zip, vest, glasses, beard, chest letter: never use letters on the hero),
// 12 drawn expressions, talk mouth, blink, rest() and sit(). Add new outfit pieces here as Look options when a story needs them.
import * as THREE from "three";
import { box, toon, canvasTex, geo, ink, INK } from "./kit";

export type Expr = "neutral" | "smile" | "smug" | "grin" | "suspicious" | "proud" | "shocked" | "awe" | "nervous" | "bored" | "wink" | "worried";
type Mouth = "line" | "smile" | "big" | "smirk" | "o" | "frown" | "wavy" | "talk";
const EX: Record<Expr, { brow: [number, number]; mouth: Mouth; eye: number; py: number; px: number; sweat?: boolean; wink?: boolean; heavy?: boolean }> = {
  neutral: { brow: [0, 0], mouth: "line", eye: 1, py: 0, px: 0 },
  smile: { brow: [-4, 0], mouth: "smile", eye: 1, py: 0, px: 0 },
  smug: { brow: [6, -6], mouth: "smirk", eye: 0.9, py: 0, px: 0, heavy: true },
  grin: { brow: [-8, -2], mouth: "big", eye: 1.05, py: 0, px: 0 },
  suspicious: { brow: [10, -4], mouth: "smirk", eye: 0.75, py: 0, px: -6, heavy: true },
  proud: { brow: [-8, -4], mouth: "big", eye: 0.9, py: 0, px: 0, heavy: true },
  shocked: { brow: [-16, -16], mouth: "o", eye: 1.25, py: 0, px: 0 },
  awe: { brow: [-14, -10], mouth: "o", eye: 1.15, py: -12, px: 0 },
  nervous: { brow: [-12, 6], mouth: "wavy", eye: 1, py: 0, px: 0, sweat: true },
  bored: { brow: [2, 2], mouth: "line", eye: 0.8, py: 2, px: 0, heavy: true },
  wink: { brow: [-6, -2], mouth: "smirk", eye: 1, py: 0, px: 0, wink: true },
  worried: { brow: [-14, 8], mouth: "frown", eye: 1.05, py: 0, px: 0 },
};

const faceCache = new Map<string, THREE.Texture>();
export const faceTex = (skin: string, e: Expr, talk: boolean, blink: boolean) => {
  const k = `${skin}|${e}|${talk}|${blink}`;
  if (faceCache.has(k)) return faceCache.get(k)!;
  const S = 256, p = EX[e];
  const t = canvasTex(S, S, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, S, S);
    g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    const eyes = [[86, 112], [170, 112]];
    eyes.forEach(([x, y], i) => {
      const closed = blink || (p.wink && i === 1);
      if (closed) { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 16, y + 4); g.quadraticCurveTo(x, y + 12, x + 16, y + 4); g.stroke(); return; }
      g.beginPath(); g.ellipse(x + p.px, y + p.py, 14 * p.eye, 21 * p.eye, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + p.px - 4, y + p.py - 8, 4.5, 0, Math.PI * 2); g.fill(); g.fillStyle = INK;
      if (p.heavy) { g.fillStyle = skin; g.fillRect(x - 24, y + p.py - 30, 48, 20); g.fillStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 17, y + p.py - 10); g.lineTo(x + 17, y + p.py - 10); g.stroke(); }
    });
    // brows as filled quads (thick strokes as polygons, not wide lines)
    eyes.forEach(([x], i) => {
      const s = i === 0 ? 1 : -1;
      const inner = 72 + p.brow[0], outer = 72 + p.brow[1];
      const xi = x + 18 * s, xo = x - 22 * s;
      g.beginPath(); g.moveTo(xo, outer); g.lineTo(xi, inner); g.lineTo(xi, inner + 11); g.lineTo(xo, outer + 11); g.closePath(); g.fill();
    });
    const my = 178, m: Mouth = talk ? "talk" : p.mouth;
    g.lineWidth = 9;
    if (m === "line") { g.beginPath(); g.moveTo(104, my); g.lineTo(152, my); g.stroke(); }
    if (m === "smile") { g.beginPath(); g.moveTo(96, my - 6); g.quadraticCurveTo(128, my + 22, 160, my - 6); g.stroke(); }
    if (m === "smirk") { g.beginPath(); g.moveTo(100, my + 2); g.quadraticCurveTo(140, my + 10, 162, my - 12); g.stroke(); }
    if (m === "frown") { g.beginPath(); g.moveTo(100, my + 10); g.quadraticCurveTo(128, my - 10, 156, my + 10); g.stroke(); }
    if (m === "wavy") { g.beginPath(); g.moveTo(94, my); g.bezierCurveTo(108, my - 12, 116, my + 12, 128, my); g.bezierCurveTo(140, my - 12, 150, my + 12, 162, my); g.stroke(); }
    if (m === "big" || m === "talk") {
      g.beginPath();
      if (m === "big") { g.moveTo(90, my - 14); g.lineTo(166, my - 14); g.quadraticCurveTo(164, my + 30, 128, my + 32); g.quadraticCurveTo(92, my + 30, 90, my - 14); }
      else g.ellipse(128, my + 2, 20, 17, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = m === "big" ? "#ffffff" : "#c8495a";
      if (m === "big") g.fillRect(98, my - 10, 60, 10); else { g.beginPath(); g.ellipse(128, my + 10, 11, 6, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = INK;
    }
    if (m === "o") { g.beginPath(); g.ellipse(128, my + 4, 16, 22, 0, 0, Math.PI * 2); g.fill(); }
    if (p.sweat) { g.fillStyle = "#7cc7ff"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(206, 60); g.quadraticCurveTo(222, 92, 206, 98); g.quadraticCurveTo(190, 92, 206, 60); g.fill(); g.stroke(); }
  });
  faceCache.set(k, t);
  return t;
};

export type Look = {
  skin: string; shirt: string; pants: string; hair: string;
  hairStyle?: "short" | "pony" | "messy" | "bald" | "swoop" | "wig" | "bun" | "long" | "ponyL";
  cap?: string; chest?: [string, string]; vest?: string; glasses?: boolean; hood?: boolean; cravat?: boolean; coatTail?: string;
  blazer?: boolean; // hero only: shirt color is the blazer; white shirt shows down the open front
  qzip?: boolean; // dress code: quarter-zip (in the shirt color) over a white dress shirt
};

const chestTex = (shirt: string, letter: string, fg: string) => canvasTex(256, 256, (g) => {
  g.fillStyle = shirt; g.fillRect(0, 0, 256, 256);
  g.font = '900 190px "DejaVu Sans", Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 18; g.strokeText(letter, 128, 140);
  g.fillStyle = fg; g.fillText(letter, 128, 140);
});

export class Char {
  root = new THREE.Group();
  hips = new THREE.Group();
  head = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group();
  legL = new THREE.Group(); legR = new THREE.Group();
  beard = new THREE.Group();
  top = new THREE.Group();   // a seat on top of the head (Newton sits here)
  faceMat: THREE.MeshToonMaterial;
  prop = new THREE.Group(); // held in the right hand
  look: Look;
  constructor(look: Look) {
    this.look = look;
    const L = look;
    this.root.add(this.hips);
    for (const [g, x] of [[this.legL, -0.5], [this.legR, 0.5]] as const) {
      g.position.set(x, 2, 0); this.hips.add(g);
      box(g, 0.98, 2, 1, L.pants, 0, -1, 0);
      box(g, 1.0, 0.3, 1.1, "#2a2a30", 0, -1.85, 0.05, 0.03); // shoes
    }
    // torso, optional chest letter on +z
    const sm = toon(L.shirt);
    const front = L.chest ? new THREE.MeshToonMaterial({ map: chestTex(L.shirt, L.chest[0], L.chest[1]), gradientMap: (sm as THREE.MeshToonMaterial).gradientMap }) : sm;
    const torso = new THREE.Mesh(geo(2, 2, 1), [sm, sm, sm, sm, front, sm]);
    torso.position.set(0, 3, 0); torso.castShadow = true; torso.receiveShadow = true; ink(torso, 2, 2, 1);
    this.hips.add(torso);
    if (L.blazer) {
      box(this.hips, 0.66, 1.98, 0.04, "#ffffff", 0, 3.0, 0.51, false); // white dress shirt down the open front
      box(this.hips, 1.32, 0.2, 1.32, "#ffffff", 0, 3.98, 0, 0.02); // shirt collar band at the neck
      for (const s of [-1, 1]) {
        const p = box(this.hips, 0.42, 0.26, 0.08, "#ffffff", s * 0.27, 3.8, 0.66, 0.02); p.rotation.z = s * 0.6; // open collar points, no tie
        const lp = box(this.hips, 0.34, 1.15, 0.06, "#2a3c6e", s * 0.42, 3.38, 0.55, 0.025); lp.rotation.z = -s * 0.32; // lapels in a V
      }
      box(this.hips, 0.14, 0.14, 0.06, "#c9a64a", 0.4, 2.45, 0.54, false); // one button
    }
    if (L.qzip) {
      // low funnel collar hugging the base of the neck (back + sides), front unzipped into a small V
      box(this.hips, 1.46, 0.34, 0.14, L.shirt, 0, 4.12, -0.66, 0.03);
      for (const s of [-1, 1]) box(this.hips, 0.14, 0.34, 1.3, L.shirt, s * 0.73, 4.12, 0, 0.03);
      for (const s of [-1, 1]) { const fl = box(this.hips, 0.5, 0.3, 0.14, L.shirt, s * 0.48, 4.1, 0.66, 0.03); fl.rotation.z = s * 0.35; } // front collar folds open
      const WH = toon("#ffffff", 0.45); // lifted so the shirt reads white, not grey, in shade
      box(this.hips, 0.36, 0.32, 0.05, WH, 0, 3.92, 0.53, false); // white shirt in the V
      for (const s of [-1, 1]) { const p = box(this.hips, 0.24, 0.16, 0.06, WH, s * 0.12, 4.0, 0.6, 0.015); p.rotation.z = s * 0.5; } // shirt collar points
      box(this.hips, 0.07, 0.7, 0.04, "#1c1c22", 0, 3.4, 0.52, false); // zipper line to mid-chest
      box(this.hips, 0.14, 0.2, 0.05, "#d6dae0", 0.03, 3.7, 0.54, 0.015); // zip pull
    }
    if (L.vest) { box(this.hips, 1.7, 1.6, 0.08, L.vest, 0, 2.95, 0.52, 0.03); }
    if (L.hood) box(this.hips, 1.5, 0.5, 0.5, L.shirt, 0, 4.05, -0.45, 0.035);
    if (L.cravat) box(this.hips, 0.6, 0.6, 0.1, "#f4f1ea", 0, 3.65, 0.55, 0.03);
    if (L.coatTail) { box(this.hips, 2.02, 1.2, 1.02, L.coatTail, 0, 1.6, 0, 0.035); }
    for (const [g, x] of [[this.armL, -1.5], [this.armR, 1.5]] as const) {
      g.position.set(x, 3.9, 0); this.hips.add(g);
      box(g, 0.98, 2, 1, L.shirt, 0, -0.9, 0);
      box(g, 0.99, 0.5, 1.01, L.skin, 0, -1.68, 0, false);
    }
    this.armR.add(this.prop); this.prop.position.set(0, -1.9, 0.3);
    this.head.position.set(0, 4, 0); this.hips.add(this.head);
    const sk = toon(L.skin);
    this.faceMat = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: (toon(L.skin) as THREE.MeshToonMaterial).gradientMap });
    const hm = new THREE.Mesh(geo(1.25, 1.25, 1.25), [sk, sk, sk, sk, this.faceMat, sk]);
    hm.position.y = 0.625; hm.castShadow = true; ink(hm, 1.25, 1.25, 1.25, 0.04);
    this.head.add(hm);
    const hs = L.hairStyle ?? "short";
    let topY = 1.42;
    if (hs !== "bald" && hs !== "wig") {
      box(this.head, 1.33, 0.22, 1.33, L.hair, 0, 1.3, 0, 0.035);
      box(this.head, 1.33, 0.9, 0.2, L.hair, 0, 0.85, -0.6, 0.035);
      if (hs === "pony") box(this.head, 0.45, 0.9, 0.45, L.hair, 0, 0.6, -0.85, 0.035);
      if (hs === "long") { // past the shoulders, framing the face
        box(this.head, 1.38, 2.3, 0.3, L.hair, 0, 0.15, -0.62, 0.035);
        for (const s of [-1, 1]) box(this.head, 0.3, 2.2, 1.2, L.hair, s * 0.76, 0.15, -0.05, 0.03); // side curtains that fall onto the shoulders in a front view
      }
      if (hs === "ponyL") { // high ponytail that swings out to one side so it reads from the front
        box(this.head, 0.5, 0.16, 0.5, "#e05a8a", 0.35, 1.45, -0.5, 0.02);
        const p = box(this.head, 0.46, 1.9, 0.46, L.hair, 0.95, 0.75, -0.55, 0.035); p.rotation.z = 0.45;
      }
      if (hs === "bun") box(this.head, 0.6, 0.5, 0.6, L.hair, 0, 1.6, -0.35, 0.035);
      if (hs === "messy") {
        const sp = [[-0.45, 0.25, 0.5, 0.3], [0.1, 0.45, 0.35, -0.2], [0.5, 0.2, 0.3, 0.45], [-0.2, 0.35, 0.3, -0.5], [0.35, 0.55, 0.25, 0.1]];
        sp.forEach(([x, h, w, z], i) => { const b = box(this.head, w, h, w, L.hair, x, 1.42 + h / 2, z, 0.03); b.rotation.z = (i % 2 ? 1 : -1) * 0.3; b.rotation.x = 0.2 * (i - 2); });
      }
      if (hs === "swoop") {
        // tall pompadour that leans forward: an original look, not any cartoon's
        [[0.5, -0.3], [0.8, -0.05], [1.05, 0.25], [1.2, 0.5]].forEach(([y, z], i) => {
          const b = box(this.head, 1.3 - i * 0.12, 0.42, 0.9 - i * 0.1, L.hair, 0, 1.3 + y * 0.8, z, 0.035); b.rotation.x = -0.25 - i * 0.1;
        });
        topY = 2.4;
      }
    }
    if (hs === "wig") {
      // powdered wig: white curls on the sides and back, a roll on top
      box(this.head, 1.4, 0.35, 1.4, L.hair, 0, 1.35, -0.02, 0.035);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(this.head, 0.36, 0.42, 0.9, L.hair, s * 0.78, 1.05 - i * 0.42, -0.1, 0.03);
      box(this.head, 1.3, 1.5, 0.35, L.hair, 0, 0.6, -0.75, 0.035);
    }
    if (L.cap) {
      box(this.head, 1.4, 0.45, 1.4, L.cap, 0, 1.45, 0, 0.04);
      box(this.head, 1.3, 0.12, 0.75, L.cap, 0, 1.28, 0.95, 0.03);
      topY = 1.72;
    }
    if (L.glasses) {
      // thin frames, not shades: four bars per lens so the eyes show through
      for (const s of [-1, 1]) for (const [w, h, dx, dy] of [[0.46, 0.06, 0, 0.17], [0.46, 0.06, 0, -0.17], [0.06, 0.4, -0.2, 0], [0.06, 0.4, 0.2, 0]]) box(this.head, w, h, 0.06, "#1d1d22", s * 0.33 + dx, 0.78 + dy, 0.66, false);
      box(this.head, 0.25, 0.06, 0.06, "#1d1d22", 0, 0.82, 0.66, false);
    }
    // beard (hidden until it grows): long and gray, the face's mouth stays visible above it
    // layered blocks that step in toward a point, two light grays so the layers read
    const BA = "#f2f2f5", BB = "#d6d6de";
    for (const s of [-1, 1]) box(this.beard, 0.32, 0.75, 0.4, BB, s * 0.5, 0.32, 0.5, 0.03); // sideburns along the jaw
    for (const s of [-1, 1]) { const m = box(this.beard, 0.42, 0.18, 0.12, BA, s * 0.3, 0.36, 0.68, 0.02); m.rotation.z = -s * 0.18; } // mustache, mouth stays clear
    [[1.3, 0.5, 0.0, 0.62, BA], [1.1, 0.5, -0.45, 0.66, BB], [0.85, 0.5, -0.9, 0.7, BA], [0.58, 0.45, -1.32, 0.73, BB], [0.3, 0.42, -1.7, 0.76, BA]]
      .forEach(([w, h, y, z, c]) => box(this.beard, w as number, h as number, 0.3, c as string, 0, y as number, z as number, 0.03));
    this.beard.position.set(0, 0, 0); this.beard.visible = false;
    this.head.add(this.beard);
    this.top.position.y = topY; this.head.add(this.top);
  }
  setFace(e: Expr, talk = false, blink = false) {
    const t = faceTex(this.look.skin, e, talk, blink);
    if (this.faceMat.map !== t) { this.faceMat.map = t; this.faceMat.needsUpdate = true; }
  }
  rest() {
    this.armL.rotation.set(0, 0, 0); this.armR.rotation.set(0, 0, 0); this.head.rotation.set(0, 0, 0);
    this.hips.rotation.set(0, 0, 0); this.hips.position.set(0, 0, 0); this.legL.rotation.set(0, 0, 0); this.legR.rotation.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0); this.root.scale.setScalar(this.root.userData.scale ?? 1);
  }
  sit() { this.legL.rotation.x = -Math.PI / 2; this.legR.rotation.x = -Math.PI / 2; }
}

export const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString();
};
