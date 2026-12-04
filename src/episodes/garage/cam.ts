// YOU'RE NOT BEHIND (garage). Camera, INTEGRATOR-owned. One static stage camera PER ROOM with a slow push (the competitor's grammar);
// the long garage scene reframes on each speaker. camFor(scene, t): world point (cx, cy) at the screen centre, zoom z.
import { clamp, ease } from "../../kit/core";
import { SCENES, SceneId } from "./tl";

export type Cam = { cx: number; cy: number; z: number };
type CK = [number, number, number, number]; // frame, cx, cy, z

const MIDDLE = (a: number, b: number, dx = 24): CK[] => [[a, 540, 1000, 1.0], [b, 540 + dx, 1010, 1.08]];
const KEYS: Record<SceneId, CK[]> = {
  reunion: [[0, 540, 985, 1.0], [130, 560, 995, 1.04], [215, 610, 1010, 1.1], [300, 760, 1080, 1.32]], // slow push onto him gripping his fist
  junkyard: MIDDLE(300, 390),
  helpwanted: MIDDLE(390, 480, 40),
  redo: MIDDLE(480, 570, -20),
  night3am: MIDDLE(570, 660),
  certified: MIDDLE(660, 750, -30),
  open: MIDDLE(750, 840),
  booked: MIDDLE(840, 930, 20),
  garage: [
    [930, 540, 1000, 0.92],   // wide: the tow truck drags the smoking red car in
    [975, 470, 1040, 1.0],
    [990, 400, 1070, 1.12],   // Tom: IT DIED ON THE HIGHWAY
    [1040, 420, 1065, 1.1],
    [1050, 760, 990, 1.0],    // the mechanic points up: ASK THE OWNER
    [1068, 840, 880, 1.02],   // the office door on the mezzanine
    [1100, 760, 1040, 1.0],   // follow him down the stairs
    [1125, 560, 1090, 1.08],  // Tom: ...YOU OWN THIS?
    [1145, 600, 1110, 1.1],   // at the hood (Tom still in frame)
    [1168, 540, 1120, 1.08],  // the ROAR (drop): Tom at 260 + the whole car + him at the hood in frame
    [1180, 600, 1100, 1.12],  // Tom: ONE MINUTE? THAT'S IT?
    [1218, 620, 1090, 1.12],  // ONE MINUTE. AND TEN YEARS.
    [1275, 560, 1060, 1.04],
  ],
  street: [[1275, 540, 1000, 0.95], [1350, 470, 1000, 1.0]],
};

export const camFor = (id: SceneId, t: number): Cam => {
  const k = KEYS[id], sc = SCENES.find((s) => s.id === id)!;
  const tt = clamp(t, sc.start, sc.end);
  if (tt <= k[0][0]) return { cx: k[0][1], cy: k[0][2], z: k[0][3] };
  for (let i = 1; i < k.length; i++) {
    if (tt <= k[i][0]) {
      const a = k[i - 1], b = k[i], u = ease.inOut(clamp((tt - a[0]) / (b[0] - a[0])));
      return { cx: a[1] + (b[1] - a[1]) * u, cy: a[2] + (b[2] - a[2]) * u, z: a[3] + (b[3] - a[3]) * u };
    }
  }
  const l = k[k.length - 1];
  return { cx: l[1], cy: l[2], z: l[3] };
};
/** svg transform for a scene's world group */
export const camTransform = (id: SceneId, t: number, dx = 0): string => {
  const c = camFor(id, t);
  return `translate(${540 + dx} 960) scale(${c.z}) translate(${-c.cx} ${-c.cy})`;
};
/** world -> screen (for the HUD) */
export const toScreen = (id: SceneId, t: number, p: [number, number], dx = 0): [number, number] => {
  const c = camFor(id, t);
  return [540 + dx + (p[0] - c.cx) * c.z, 960 + (p[1] - c.cy) * c.z];
};
