// Numeric check for motion pops in "Take the leap" (sudden jumps between two consecutive frames). It only reads the film code.
//  1. joints: world position of every joint (root + joint * S, x mirrored when flip) of every figure function, in its own frame range;
//     a move over 60 px/frame while airborne / jumping / running, or over 40 px/frame otherwise, is listed (top 40 by size)
//  2. roots: root (x, y) moves over 30 px/frame
//  3. camera: screen-space speed of the camera centre over 90 px/frame, or a zoom change over 12 % per frame
// The cuts (210, 420, 608, 736) are skipped: every function is only compared inside its own range.
// Run (tsx is not installed, same way as src/tests/stick/RUN-CHECK.txt):
//   npx esbuild src/episodes/leap/check-motion.ts --bundle --platform=node --format=esm --jsx=automatic --outfile=C:/remotion-tmp/_leap_check.js
//   node C:/remotion-tmp/_leap_check.js            (add a frame number to print every joint around that frame: node ... 475)
import { Pose, solvePose } from "../../kit/hero";
import { CamKey, camAt } from "../../kit/camera";
import { Q } from "./events";
import { __check } from "./scene";

type V = [number, number];
type Fig = { x: number; y: number; pose: Pose; flip?: boolean; air?: boolean };
const S = 0.95;
const FAST = 60, SLOW = 40, ROOT = 30, CAM_PX = 90, CAM_Z = 0.12;
const JOINTS = ["hip", "sh", "neck", "head", "eN", "wN", "eF", "wF", "kN", "aN", "kF", "aF"] as const;
type JName = (typeof JOINTS)[number];

// frames where a big limb speed is expected even on the ground: the run-ups
const running = (name: string, f: number) =>
  (name === "you1" && f <= Q.takeoff) || (name === "waits1" && f <= 38) || (name === "you3" && f >= Q.dash[0] && f <= Q.leap2);

const figs: { name: string; fn: (f: number) => Fig; a: number; b: number }[] = [
  { name: "you1", fn: __check.you1, a: 0, b: Q.camp - 1 },
  { name: "waits1", fn: __check.waits1, a: 0, b: Q.camp - 1 },
  { name: "you2", fn: __check.you2, a: Q.camp, b: Q.storm - 1 },
  { name: "you3", fn: __check.you3, a: Q.storm, b: Q.burst - 1 },
  { name: "you4", fn: __check.you4, a: Q.burst, b: Q.cliff2 - 1 },
  { name: "waits5", fn: __check.waits5, a: Q.cliff2, b: Q.end - 1 },
];
const cams: { name: string; keys: CamKey[]; a: number; b: number }[] = [
  { name: "cam1", keys: __check.cam1(), a: 0, b: Q.camp - 1 },
  { name: "cam2", keys: __check.cam2(), a: Q.camp, b: Q.storm - 1 },
  { name: "cam3", keys: __check.cam3(), a: Q.storm, b: Q.burst - 1 },
  { name: "cam4", keys: __check.cam4(), a: Q.burst, b: Q.cliff2 - 1 },
  { name: "cam5", keys: __check.cam5(), a: Q.cliff2, b: Q.end - 1 },
];

const world = (g: Fig): Record<JName, V> => {
  const j = solvePose(g.pose), sx = g.flip ? -S : S, o = {} as Record<JName, V>;
  for (const n of JOINTS) o[n] = [g.x + j[n][0] * sx, g.y + j[n][1] * S];
  return o;
};
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pad = (s: string | number, n: number) => String(s).padStart(n);
const n1 = (v: number) => v.toFixed(1);

type Hit = { f: number; fn: string; joint: string; d: number; prev: number; next: number; lim: number; note: string };
const hits: Hit[] = [], rootHits: { f: number; fn: string; d: number; dx: number; dy: number; fast: boolean }[] = [];
let bad = 0;
const detail = Number(process.argv[2] ?? NaN);

for (const { name, fn, a, b } of figs) {
  const g: Fig[] = [], w: Record<JName, V>[] = [];
  for (let f = a; f <= b; f++) {
    const fig = fn(f);
    const vals = [fig.x, fig.y, ...Object.values(solvePose(fig.pose)).flat()];
    if (vals.some((v) => !Number.isFinite(v))) { bad++; console.log(`  NaN / infinite value: ${name} frame ${f}`); }
    g.push(fig); w.push(world(fig));
  }
  const mv = (n: JName, f: number) => (f - 1 < a || f > b ? 0 : dist(w[f - 1 - a][n], w[f - a][n]));
  for (let f = a + 1; f <= b; f++) {
    const p = g[f - 1 - a], c = g[f - a];
    const fast = !!p.air || !!c.air || running(name, f);
    const lim = fast ? FAST : SLOW;
    const note = [p.flip !== c.flip ? "flip changes" : "", (p.pose.elbow ?? 1) !== (c.pose.elbow ?? 1) ? "elbow side changes" : "", !!p.air !== !!c.air ? "air flag changes" : "", fast ? "fast" : ""].filter(Boolean).join(", ");
    for (const n of JOINTS) {
      const d = mv(n, f);
      if (d > lim) hits.push({ f, fn: name, joint: n, d, prev: mv(n, f - 1), next: mv(n, f + 1), lim, note });
    }
    const dx = c.x - p.x, dy = c.y - p.y, rd = Math.hypot(dx, dy);
    if (rd > ROOT) rootHits.push({ f, fn: name, d: rd, dx, dy, fast });
    if (Number.isFinite(detail) && Math.abs(f - detail) <= 3)
      console.log(`  [detail] ${name} f${f} root d(${n1(dx)}, ${n1(dy)}) ${note}  ` + JOINTS.map((n) => `${n} ${n1(mv(n, f))}`).join("  "));
  }
}

hits.sort((x, y) => y.d - x.d);
console.log(`\n1. JOINT JUMPS (world px between frame f-1 and f; limit ${FAST} when airborne / running, ${SLOW} otherwise): ${hits.length} over the limit, top 40`);
console.log("   frame  function  joint   jump   (f-1)  (f+1)  limit  note");
for (const h of hits.slice(0, 40)) console.log(`   ${pad(h.f, 5)}  ${h.fn.padEnd(8)}  ${h.joint.padEnd(5)} ${pad(n1(h.d), 6)}  ${pad(n1(h.prev), 6)} ${pad(n1(h.next), 6)}  ${pad(h.lim, 5)}  ${h.note}`);
const byFrame = new Map<string, Hit[]>();
for (const h of hits) { const k = `${h.fn} ${h.f}`; byFrame.set(k, [...(byFrame.get(k) ?? []), h]); }
console.log(`\n   the same, one line per frame (${byFrame.size} frames):`);
for (const [k, v] of [...byFrame.entries()].sort((x, y) => x[1][0].f - y[1][0].f)) console.log(`   ${k.padEnd(13)} ${v.map((h) => `${h.joint} ${n1(h.d)}`).join(", ")}   ${v[0].note}`);

rootHits.sort((x, y) => y.d - x.d);
console.log(`\n2. ROOT JUMPS (root x, y; limit ${ROOT} px/frame): ${rootHits.length}`);
for (const h of rootHits) console.log(`   ${pad(h.f, 5)}  ${h.fn.padEnd(8)} ${pad(n1(h.d), 6)} px  (dx ${n1(h.dx)}, dy ${n1(h.dy)}) ${h.fast ? "airborne / running" : ""}`);

console.log(`\n3. CAMERA (centre speed on screen over ${CAM_PX} px/frame, or zoom change over ${CAM_Z * 100} % per frame)`);
let camHits = 0;
for (const { name, keys, a, b } of cams) {
  let wp = 0, wpf = 0, wz = 0, wzf = 0;
  for (let f = a + 1; f <= b; f++) {
    const p = camAt(f - 1, keys), c = camAt(f, keys);
    const px = Math.hypot((c.x - p.x) * c.z, (c.y - p.y) * c.z), dz = Math.abs(c.z - p.z) / p.z;
    if (px > wp) { wp = px; wpf = f; }
    if (dz > wz) { wz = dz; wzf = f; }
    if (px > CAM_PX || dz > CAM_Z) { camHits++; console.log(`   ${pad(f, 5)}  ${name}  centre ${n1(px)} px/frame  zoom ${(dz * 100).toFixed(1)} %  (z ${p.z.toFixed(3)} -> ${c.z.toFixed(3)})`); }
  }
  console.log(`   ${name}: fastest centre ${n1(wp)} px/frame at frame ${wpf}, largest zoom step ${(wz * 100).toFixed(1)} % at frame ${wzf}`);
}

console.log(`\nRESULT: ${hits.length} joint jumps on ${byFrame.size} frames, ${rootHits.length} root jumps, ${camHits} camera jumps${bad ? `, ${bad} NaN frames` : ""}`);
