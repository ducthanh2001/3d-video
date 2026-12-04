// SAME SALARY. TWO COUPLES.  Per-lane camera (INTEGRATOR-owned). The panels never move; each lane has a camera INSIDE its panel.
// HUD anchors (speech bubbles) use toScreen() so they follow the camera.
import { V } from "../../kit/core";
import { DROP, LANES, LANE_H, LANE_W, LaneId, loopT, sm } from "./tl";

export type Cam = { cx: number; cy: number; z: number };
export const ID_CAM: Cam = { cx: LANE_W / 2, cy: LANE_H / 2, z: 1 };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const clampCam = (c: Cam): Cam => {
  const hw = LANE_W / 2 / c.z, hh = LANE_H / 2 / c.z;
  return { z: c.z, cx: Math.min(LANE_W - hw, Math.max(hw, c.cx)), cy: Math.min(LANE_H - hh, Math.max(hh, c.cy)) };
};
/** gentle moves only: EARN pushes in on the twist (the second-job pour + the empty bucket), FIX pushes in on the brim (silence),
 *  both pull back out on the drop. */
export const laneCam = (lane: LaneId, t: number): Cam => {
  const tt = loopT(t);
  if (lane === "earn") {
    const w = sm(296, 330, tt) * (1 - sm(380, 430, tt));
    return clampCam({ z: 1 + 0.16 * w, cx: lerp(540, 600, w), cy: lerp(400, 470, w) });
  }
  const w = sm(430, 466, tt) * (1 - sm(DROP, DROP + 16, tt));
  return clampCam({ z: 1 + 0.22 * w, cx: lerp(540, 600, w), cy: lerp(400, 430, w) });
};
export const camTransform = (c: Cam) =>
  `translate(${ID_CAM.cx} ${ID_CAM.cy}) scale(${c.z.toFixed(5)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`;
/** lane-local point -> SCREEN point (1080x1920) through the lane's camera */
export const toScreen = (lane: LaneId, t: number, p: V): V => {
  const c = laneCam(lane, t);
  return [ID_CAM.cx + (p[0] - c.cx) * c.z, LANES[lane].y0 + ID_CAM.cy + (p[1] - c.cy) * c.z];
};
