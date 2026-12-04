// The one camera of "Edge": a pure function of the frame, read by the 3D set (Stage) AND the 2D figure layer (project),
// so they never drift. Shots follow the beats in events.ts; the cuts are hard (a key pair one frame apart).
import { clamp, ease, lerp } from "../../kit/core";
import { Cam3, CamKey3, camTrack, lerp3 } from "../hits/engine";
import { EDGE_X, GOLD_CENTER, GROUND_Y, Q, YOU_DESK } from "./events";
import { youX, youZ } from "./motion";

const E = EDGE_X, gY = GROUND_Y;
void GOLD_CENTER;
type V3 = [number, number, number];
const cut = (f: number, a: Omit<CamKey3, "f">, b: Omit<CamKey3, "f">, e: CamKey3["e"] = "inOut"): CamKey3[] => [{ ...a, f }, { ...b, f: f + 1, e }];

const KEYS: CamKey3[] = [
  // 1 · the line walks to the open edge (wide 3/4 from the camera side, the EXIT sign and the fog beyond)
  { f: 0, pos: [1.6, 2.1, 8.6], target: [4.7, 0.85, 0], fov: 48 },
  { f: 26, pos: [1.9, 2.05, 8.2], target: [4.8, 0.85, 0], fov: 48 },
  // whip left to YOU at his desk, blindfolded, pulling the band down
  { f: 33, pos: [-4.4, 1.55, 6.8], target: [-1.8, 0.95, 2.8], fov: 44, e: "inOut" },
  { f: 56, pos: [-4.2, 1.5, 6.5], target: [-1.8, 0.95, 2.8], fov: 42 },
  // 2 · (56-104 follows the run, see camAt) then the struggle at the lip: medium two-shot from inside
  { f: 104, pos: [3.1, 1.65, 6.0], target: [5.1, 0.95, 0.2], fov: 46 },
  { f: 196, pos: [3.4, 1.6, 5.6], target: [5.3, 0.95, 0.1], fov: 46 },
  // the teeter: low, OUTSIDE the tower over the drop, looking back at his heels on the crumbling lip
  ...cut(196, { pos: [3.4, 1.6, 5.6], target: [5.3, 0.95, 0.1], fov: 46 }, { pos: [7.7, -0.35, 2.9], target: [5.8, 0.75, 0.0], fov: 44 }),
  { f: 236, pos: [7.6, -0.25, 2.7], target: [5.8, 0.8, 0.0], fov: 44 },
  // he throws himself sideways; walker 5 walks on past and off
  ...cut(236, { pos: [7.6, -0.25, 2.7], target: [5.8, 0.8, 0.0], fov: 44 }, { pos: [2.6, 1.7, 7.4], target: [5.4, 0.7, 0.6], fov: 46 }),
  { f: 266, pos: [2.9, 1.75, 7.0], target: [5.5, 0.6, 0.7], fov: 46 },
  // alone on his knees at the lip: over the shoulder, down into the fog
  ...cut(266, { pos: [2.9, 1.75, 7.0], target: [5.5, 0.6, 0.7], fov: 46 }, { pos: [3.9, 2.7, 2.6], target: [7.8, -3.2, 0.9], fov: 52 }),
  { f: 330, pos: [4.1, 2.6, 2.5], target: [8.0, -3.6, 0.9], fov: 50 },
  // 3 · he turns to the empty office and rips the badge off: medium from inside, the sky behind him
  ...cut(330, { pos: [4.1, 2.6, 2.5], target: [8.0, -3.6, 0.9], fov: 50 }, { pos: [2.4, 1.45, 4.6], target: [5.4, 1.05, 1.0], fov: 44 }),
  { f: 396, pos: [2.8, 1.4, 4.2], target: [5.4, 1.0, 1.0], fov: 42 },
  // (396-452: the 2D close-up of the badge covers the frame)
  // 4 · straight down: low on the carpet by the thrown badge, YOU at the lip looking down; the camera rushes past him,
  //     over the lip and dives through the fog (the drop at Q.burst)
  ...cut(452, { pos: [2.8, 1.4, 4.2], target: [5.4, 1.0, 1.0], fov: 42 }, { pos: [3.7, 0.42, 2.5], target: [6.3, 0.75, 0.6], fov: 50 }),
  { f: 456, pos: [4.1, 0.55, 2.2], target: [6.6, 0.4, 0.6], fov: 50, e: "in" },
  { f: 462, pos: [E + 0.5, 0.9, 1.4], target: [E + 2.4, -6, 0.8], fov: 54, e: "linear" },
  { f: Q.burst, pos: [E + 1.3, -2.0, 1.2], target: [E + 2.6, -10, 0.8], fov: 56, e: "linear" },
  { f: 474, pos: [13.6, gY + 4.2, 1.2], target: [9.6, gY + 0.8, 0.4], fov: 60, e: "linear" },
  // 5 · lying on the money, looking up: notes in the foreground, the six jumping against the sky, the tower behind them
  { f: 482, pos: [12.9, gY + 0.95, 0.8], target: [8.6, gY + 3.0, 0.3], fov: 70, e: "out" },
  { f: Q.tiltUp[0], pos: [12.8, gY + 0.9, 0.9], target: [8.4, gY + 3.3, 0.3], fov: 68 },
  // tilt up the tower to YOU, tiny at the lip (he stays in the top half, the words go under him)
  { f: Q.tiltUp[1], pos: [12.8, gY + 0.9, 0.9], target: [6.6, -3.2, 0.5], fov: 50 },
  { f: Q.end, pos: [12.8, gY + 0.9, 0.9], target: [5.95, -0.45, 0.6], fov: 22, e: "inOut" },
];

/** follow YOU while he runs from his desk to the line (56-104) */
const runCam = (f: number): Cam3 => {
  const x = youX(f), z = youZ(f);
  return { pos: [x - 2.2, 1.55, z + 5.4], target: [x + 1.4, 0.95, z * 0.5], fov: 46 };
};

export const camAt = (f: number): Cam3 => {
  const k = camTrack(f, KEYS);
  if (f > Q.run[0] - 4 && f < Q.run[1] + 6) {
    const r = runCam(clamp(f, Q.run[0], Q.run[1]));
    const a = ease.inOut(clamp((f - (Q.run[0] - 4)) / 10)), b = 1 - ease.inOut(clamp((f - (Q.run[1] - 4)) / 10));
    const w = Math.min(a, b);
    const blend = (p: V3, q: V3) => lerp3(p, q, w);
    return { pos: blend(k.pos, r.pos), target: blend(k.target, r.target), fov: lerp(k.fov, r.fov, w), roll: k.roll };
  }
  return k;
};
void YOU_DESK;
