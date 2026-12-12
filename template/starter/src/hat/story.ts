// STARTER shot plan + per-frame direction. Reusable machinery (keep): word anchors W(), chant beats H()/HUSS, cue parsing F(),
// the shot list S()/k(), camAt (smootherstep glides, creep-in on every hold, flip-kicks), the Director scaffold.
// Story content (replace): SHOTS, KICKS, the per-set blocks in Director.update.
//
// Timing rules (SKILL.md step 5):
//  - W(line, word): line and word are 0-BASED. line = non-empty line of story/script.txt, word = whitespace token in that line.
//    W(0, 0) = the first word of the script. It throws a clear error when the line or word does not exist.
//  - H(i, j) = frame of beat j of chant triple i, measured from the final voice by clip_huss.py (story/voice/huss_beats.json).
//  - Every motion or event frame is written as W(line, word) +- n or H(i, j) +- n, never as a literal number, so a new voice
//    take moves everything with it.
//  - Shots: S(start, "name", "SET", [k(frame, camPos, lookAt, fov), ...], creep?) on ONE line each (shots.py reads them).
//    camPos and lookAt are RELATIVE to O[SET]. With a single key the key's frame is ignored (the camera holds that key and
//    creeps in); with two or more keys it glides between them with smootherstep.
//  - Cut at W(line, word) - 2 (0-3 frames before the word). Chant: one S() per beat at H(i, j) - 1.
// Every frame is a pure function of f: no state carried between frames, so any range renders alone.
import * as THREE from "three";
import words from "./words.json";
import beats from "../../story/voice/huss_beats.json";
import cues from "../../story/cues.json";
import reel from "../../reel.json";
import { smooth, sched } from "./kit";
import { World, O } from "./world";
import { Char, Expr } from "./chars";

export const FPS = reel.fps;
export const TOTAL = reel.frames; // set in reel.json (clip_huss.py --set-frames): voice length + about 0.9 s hold
const byLine: { w: string; s: number }[][] = [];
for (const w of words as { w: string; line: number; s: number }[]) (byLine[w.line] ||= []).push(w);
export const W = (l: number, i: number) => {
  const ln = byLine[l];
  if (!byLine.length) throw new Error(`W(${l}, ${i}): src/hat/words.json is empty. Make the voice, then run words.py on the edited voice (SKILL.md step 3).`);
  if (!ln) throw new Error(`W(${l}, ${i}): words.json has no line ${l} (it has lines 0-${byLine.length - 1}; lines are 0-based non-empty lines of story/script.txt).`);
  if (!ln[i]) throw new Error(`W(${l}, ${i}): line ${l} "${ln.map((x) => x.w).join(" ")}" has no word ${i} (it has words 0-${ln.length - 1}).`);
  return Math.round(ln[i].s * FPS);
};
export const HUSS: number[][] = ((beats as { HUSS?: number[][] }).HUSS) ?? [];
export const H = (i: number, j: number) => {
  if (!HUSS[i] || HUSS[i][j] === undefined) throw new Error(`H(${i}, ${j}): story/voice/huss_beats.json has ${HUSS.length} chant triples. Run clip_huss.py first.`);
  return HUSS[i][j];
};
/** a frame written as text in story/cues.json: "W(9,0)+2", "H(1,0)-1", "HUSS[1][0]", or a number */
export const F = (e: string | number): number => {
  if (typeof e === "number") return e;
  const m = e.replace(/\s/g, "").match(/^(?:W\((\d+),(\d+)\)|H\((\d+),(\d+)\)|HUSS\[(\d+)\]\[(\d+)\]|(-?\d+))([+-]\d+)?$/);
  if (!m) throw new Error(`cue frame "${e}": use W(line,word)+-n, H(i,j)+-n or a number`);
  const base = m[1] ? W(+m[1], +m[2]) : m[3] ? H(+m[3], +m[4]) : m[5] ? H(+m[5], +m[6]) : +m[7];
  return base + (m[8] ? +m[8] : 0);
};

type V = [number, number, number];
type SetName = keyof typeof O;
type Key = { f: number; p: V; l: V; fov: number };
type Shot = { a: number; name: string; set: SetName; keys: Key[]; creep?: number };
const k = (f: number, p: V, l: V, fov: number): Key => ({ f, p, l, fov });
const S = (a: number, name: string, set: SetName, keys: Key[], creep?: number): Shot => ({ a, name, set, keys, creep });

// ---------------- the shot list (replace) ----------------
// Hook: a character big and readable by 1.5 s, the rule visible with the sound off. Player camera elsewhere: FOV 55-70,
// 2-6 units above head height looking down, 9-16 units away. Start every later shot at W(line, word) - 2.
export const SHOTS: Shot[] = [
  S(0, "hook", "PLAZA", [k(0, [1.4, 6.6, 12.5], [1.0, 4.2, -1], 50)], 0.0015),
];
const KICKS: number[] = []; // frames of impacts that get the 7-frame flip-kick, e.g. [W(23, 4) + 2]
export const shotAt = (f: number) => { let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].a <= f) i++; return i; };

const add3 = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const camAt = (f: number) => {
  const s = SHOTS[shotAt(f)], K = s.keys, o = O[s.set];
  let p = K[0].p, l = K[0].l, fov = K[0].fov;
  for (let i = 0; i + 1 < K.length; i++) {
    if (f >= K[i].f) {
      const t = smooth((f - K[i].f) / Math.max(1, K[i + 1].f - K[i].f));
      p = lerp3(K[i].p, K[i + 1].p, t); l = lerp3(K[i].l, K[i + 1].l, t); fov = K[i].fov + (K[i + 1].fov - K[i].fov) * t;
    }
  }
  const c = (s.creep ?? 0.0012) * (f - s.a);   // every hold creeps in
  p = lerp3(p, l, Math.min(0.3, c));
  let kick = 0;
  for (const kf of KICKS) { const d = f - kf; if (d >= 0 && d < 7) kick += (d % 2 ? -1 : 1) * (1 - d / 7) * 0.16; }
  return { p: add3(p, o), l: add3([l[0] + kick, l[1] + kick * 0.6, l[2]], o), fov, roll: kick * 0.04, set: s.set };
};

// ---------------- stickers (2D overlay, kept inside the Shorts safe box: x 11-83 %, y 12.5-58 %) ----------------
// They live in story/cues.json so audio/sfx.py places a sound on each one too:
//   { "t": "75 MIN", "at": "W(9,0)+2", "dur": 30, "x": 50, "y": 20, "sfx": "pop", "g": 0.8 }   (optional c, size, bubble)
export type Stk = { t: string; at: number; dur: number; x: number; y: number; c?: string; size?: number; bubble?: boolean };
export const STICKERS: Stk[] = ((cues as { stickers?: (Omit<Stk, "at"> & { at: string | number })[] }).stickers ?? []).map((s) => ({ ...s, at: F(s.at) }));

// ---------------- direction (the scaffold; add a block per set) ----------------
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz);
const blinkAt = (f: number, seed: number) => ((f + Math.floor(seed * 37)) % 71) < 3;
const talking = (f: number, wins: [number, number][]) => wins.some(([a, b]) => f >= a && f < b) && ((f >> 2) & 1) === 0;
void yawTo; void talking; void sched; void THREE; // used by the per-set blocks you add 

export class Director {
  constructor(public w: World) {}
  put(c: Char, set: SetName, x: number, y: number, z: number, ry: number) {
    const o = O[set]; c.root.visible = true; c.root.position.set(o[0] + x, o[1] + y, o[2] + z); c.root.rotation.y = ry;
  }

  update(f: number, cam: THREE.PerspectiveCamera) {
    const w = this.w, c = w.cast, shot = SHOTS[shotAt(f)].name;
    const ca = camAt(f), set = ca.set;
    // hide everything, then show only what this frame needs
    const all = [...Object.values(c), ...w.extras];
    all.forEach((ch) => { ch.rest(); ch.root.visible = false; ch.beard.visible = false; });

    cam.position.set(...ca.p); cam.fov = ca.fov; cam.up.set(0, 1, 0); cam.lookAt(...ca.l);
    cam.rotateZ(ca.roll); cam.updateProjectionMatrix();

    // the sun follows the set so every place is lit the same way
    const o = O[set];
    w.sun.position.set(o[0] + 28, 60, o[2] + 42); w.sun.target.position.set(o[0], 0, o[2]); w.sun.target.updateMatrixWorld();

    // ---------- plot signs: [frame, text] schedules, e.g. [[0, "ROUND 1|ON TIME"], [W(0, 7), "ROUND 1|2 HRS LATE"]] ----------
    const [bt, bs] = sched<string>([[0, "TODAY|ON TIME"]], f);
    w.board.show(bt, bs);

    // ---------- PLAZA (example block: the hero and a friend face the camera; extras do the place's activity) ----------
    if (set === "PLAZA") {
      this.put(c.hero, "PLAZA", -0.2, 0, 0, 0.15);
      c.hero.setFace("smug" as Expr, false, blinkAt(f, 0.3));
      this.put(c.friend, "PLAZA", 2.8, 0, -1.2, -0.35);
      c.friend.setFace("suspicious", false, blinkAt(f, 0.6));
      w.extras.forEach((e, i) => {
        this.put(e, "PLAZA", -9 + i * 5.5, 0, -7 - (i % 2) * 1.5, (i % 2 ? -0.4 : 0.4));
        e.head.rotation.y = Math.sin(f * 0.03 + e.root.userData.seed) * 0.2; // calm idle, never in sync (random phase)
        e.setFace(i % 2 ? "bored" : "neutral", false, blinkAt(f, i * 0.37));
      });
      void shot; void smooth;
    }

    w.root.updateMatrixWorld(true);
  }
}
