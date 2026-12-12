// STARTER world: reusable helpers (sky, clouds, checker floors, walls with openings, rooms, wall clock, tree) + light + grass,
// one example set (PLAZA) and a two-person cast. Replace the set and cast with the story's own; keep the helpers.
// Each set is its own place, built around an offset in O and far from the others (200 units) so only one is ever in view.
// Camera keys and character positions in story.ts are RELATIVE to O[set]: the Director adds the offset.
// Add one set per place your story goes.
import * as THREE from "three";
import { box, toon, sign, canvasTex, geo, rng, INK, arch, FlipSign } from "./kit";
import { Char, Look } from "./chars";

export const SKY_TOP = "#3e7fd2", SKY_HOR = "#b8d0ec";
type V = [number, number, number];
// one entry per set; add more at 200-unit spacing, e.g. ROOM: [0, 0, -200], HALL: [200, 0, 0]
export const O = {
  PLAZA: [0, 0, 0] as V,
};
export const at = (o: V, x: number, y: number, z: number): V => [o[0] + x, o[1] + y, o[2] + z];

// ---------------- reusable helpers ----------------
const sky = () => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY_TOP) }, hor: { value: new THREE.Color(SKY_HOR) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.02,0.0,1.0); gl_FragColor = vec4(mix(hor, top, pow(h,0.8)),1.0); }",
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m);
  s.renderOrder = -10;
  return s;
};
export const cloud = (root: THREE.Object3D, x: number, y: number, z: number, s: number) => {
  const m = toon("#ffffff", 0.35);
  [[0, 0, 0, 6, 3, 4], [4, 0.6, 0.5, 5, 3.6, 4], [-4, -0.2, 0, 4.5, 2.6, 3.6], [1.5, 2, 0, 4, 2.4, 3]].forEach(([a, b, c, w, h, d]) => {
    const p = new THREE.Mesh(geo(w * s, h * s, d * s), m); p.position.set(x + a * s, y + b * s, z + c * s); root.add(p);
  });
};
export const floorTex = (a: string, b: string) => {
  const t = canvasTex(256, 256, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const texMat = (t: THREE.Texture) => new THREE.MeshToonMaterial({ map: t, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap });
type Hole = [number, number, number, number]; // centre, width, sill, head

/** wall along x (normal +-z) or along z (normal +-x), with rectangular openings (windows, doors) */
export const wall = (root: THREE.Object3D, o: V, alongX: boolean, c: number, from: number, to: number, h: number, t: number, color: string, holes: Hole[] = []) => {
  const piece = (a0: number, a1: number, y0: number, y1: number) => {
    if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return;
    const len = a1 - a0, mid = (a0 + a1) / 2, hy = (y0 + y1) / 2;
    if (alongX) arch(root, len, y1 - y0, t, color, o[0] + mid, o[1] + hy, o[2] + c);
    else arch(root, t, y1 - y0, len, color, o[0] + c, o[1] + hy, o[2] + mid);
  };
  const hs = [...holes].sort((a, b) => a[0] - b[0]);
  let cur = from;
  for (const [hc, hw, sill, head] of hs) {
    piece(cur, hc - hw / 2, 0, h);
    piece(hc - hw / 2, hc + hw / 2, 0, sill);
    piece(hc - hw / 2, hc + hw / 2, head, h);
    cur = hc + hw / 2;
  }
  piece(cur, to, 0, h);
};

/** a room with floor, four walls (openings per side), ceiling and ceiling lights. Leave the camera side open
 *  (no fourth wall) by giving that side a full-width hole, or keep cameras inside it. */
export const room = (root: THREE.Object3D, o: V, w: number, d: number, h: number, wallC: string, floorA: string, floorB: string,
  holes: { n?: Hole[]; s?: Hole[]; e?: Hole[]; w?: Hole[] } = {}) => {
  const ft = floorTex(floorA, floorB); ft.repeat.set(w / 4, d / 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), texMat(ft)); fl.rotation.x = -Math.PI / 2; fl.position.set(o[0], o[1] + 0.02, o[2]); fl.receiveShadow = true; root.add(fl);
  wall(root, o, true, -d / 2, -w / 2, w / 2, h, 0.6, wallC, holes.n);
  wall(root, o, true, d / 2, -w / 2, w / 2, h, 0.6, wallC, holes.s);
  wall(root, o, false, -w / 2, -d / 2, d / 2, h, 0.6, wallC, holes.w);
  wall(root, o, false, w / 2, -d / 2, d / 2, h, 0.6, wallC, holes.e);
  arch(root, w + 1.2, 0.4, d + 1.2, "#efeae0", o[0], o[1] + h + 0.2, o[2]);
  for (let i = -1; i <= 1; i++) box(root, 5, 0.2, 1.2, toon("#fffbe8", 0.8), o[0] + i * (w / 3.2), o[1] + h - 0.15, o[2], false);
};

const clockTex = () => canvasTex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#fbf6e8"; g.strokeStyle = INK; g.lineWidth = 14;
  g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.fill(); g.stroke();
  g.lineWidth = 8;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.sin(a) * 84, 128 - Math.cos(a) * 84); g.lineTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 60); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 150); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(128, 128, 10, 0, Math.PI * 2); g.fill();
});
export const wallClock = (root: THREE.Object3D, x: number, y: number, z: number, ry: number, s = 1.6) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: clockTex(), transparent: true }));
  m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m;
};
export const tree = (root: THREE.Object3D, x: number, z: number, s = 1) => {
  box(root, 0.9 * s, 3.5 * s, 0.9 * s, "#7a5233", x, 1.75 * s, z, 0.05);
  box(root, 4.0 * s, 2.8 * s, 4.0 * s, "#5f9e3d", x, 4.4 * s, z, 0.06);
  box(root, 2.6 * s, 1.9 * s, 2.6 * s, "#6fb048", x, 6.5 * s, z, 0.06);
};

export class World {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  cast: Record<string, Char> = {};
  extras: Char[] = [];      // the people who belong to a place (shared between sets; the Director places them per set)
  board: FlipSign;          // a plot sign: its text changes on cue (show(text, framesSince) every frame)
  constructor() {
    const R = this.root;
    R.add(sky());
    R.add(new THREE.HemisphereLight("#dfeeff", "#b49f80", 1.25));
    this.sun = new THREE.DirectionalLight("#fff3dc", 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.04;
    R.add(this.sun); R.add(this.sun.target);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), toon("#7fae55"));
    grass.rotation.x = -Math.PI / 2; grass.position.y = -0.05; grass.receiveShadow = true; R.add(grass);

    // ================= PLAZA (example set: a paved square in front of a building, one plot sign) =================
    const P = O.PLAZA;
    const ft = floorTex("#d8d2c4", "#cbc4b4"); ft.repeat.set(8, 6);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), texMat(ft)); pad.rotation.x = -Math.PI / 2; pad.position.set(P[0], 0.02, P[2]); pad.receiveShadow = true; R.add(pad);
    const winX = [-10, -3.5, 3.5, 10];
    wall(R, P, true, -12, -16, 16, 12, 1.0, "#d9b48f", winX.map((x) => [x, 3.6, 3.0, 7.4] as Hole));
    arch(R, 32, 0.6, 1.4, "#efe0c4", P[0], 12.3, P[2] - 12);
    sign(R, "TOWN HALL", "#1f2a44", "#ffffff", 8, 1.6, P[0], 9.6, P[2] - 11.4, 0, 90);
    box(R, 0.3, 4.6, 0.3, "#33363d", P[0] + 7, 2.3, P[2] - 3, 0.03);
    this.board = new FlipSign(R, 5.0, 2.6, "#15171c", "#ffb22e", P[0] + 7, 5.6, P[2] - 2.8, -0.3, false, "#4a4d55");
    tree(R, P[0] - 13, P[2] - 6, 1.2); tree(R, P[0] + 14, P[2] + 8, 1.1);
    cloud(R, P[0] - 40, 46, P[2] - 90, 2.4); cloud(R, P[0] + 30, 52, P[2] - 110, 2.8);

    // ================= cast =================
    // The hero owns ONE signature piece nobody else wears, readable at thumbnail size, no letters or logos; the crowd's outfit
    // fits the world. Placeholder look below: pick the real outfit at the script stage.
    const L = (o: Partial<Look>): Look => ({ skin: "#e8b48f", shirt: "#7d8a99", pants: "#3d4352", hair: "#3b2a20", ...o });
    this.cast.hero = new Char(L({ skin: "#b57a52", shirt: "#1f2f57", pants: "#c9b08a", hair: "#1e1714", hairStyle: "short", blazer: true }));
    this.cast.friend = new Char(L({ skin: "#f0c7a2", shirt: "#8b5cc8", pants: "#3d4352", hair: "#7a3e1d", hairStyle: "long" }));
    Object.values(this.cast).forEach((ch) => R.add(ch.root));
    // extras: calmer colours than the main cast, no twins (vary skin, hair, shirt); give each a seed for its idle loop
    const r = rng(42);
    const shirts = ["#c49a2c", "#8a8f98", "#2d5a3a", "#6e1f2b", "#8fb8de", "#5c6233"];
    const skins = ["#f1c6a6", "#d9a07c", "#8d5a3b", "#e8b48f", "#b57a52", "#f0d0b0"];
    for (let i = 0; i < 4; i++) {
      const k = new Char(L({ skin: skins[i], shirt: shirts[i], hair: ["#3b2a20", "#151515", "#7a4a2a", "#c9a35a"][i], hairStyle: (["short", "messy", "short", "pony"] as const)[i] }));
      k.root.userData.seed = r() * 100;
      this.extras.push(k); R.add(k.root);
    }
  }
}
