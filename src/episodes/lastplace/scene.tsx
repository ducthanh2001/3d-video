// LAST PLACE + NEVER QUIT = ?  The assembled scene (integrator): world + cast + YOU + HUD under ONE camera (cam.ts).
//
// Draw order (back to front):
//   defs (WorldDefs, HudDefs, LPDefs) · Sky · Back · Stands · Scoreboard · Beams · Track · [fans still behind the barrier]
//   · Barrier · [rivals (world lanes), far officials / fans, YOU, near officials / fans, fans who vaulted the barrier]
//   · Confetti · HUD (never shaken, never blurred)
// Rivals: cast.ts runs them on its own depth grid (DEPTH_DY 44); here every rival is put on the world lane of his own number
// (laneY / laneScale / perspX from world.tsx), so #1 runs in lane 1, #2 in lane 2 and so on, and the far-lane figures slide
// with the same ground perspective as the finish line.
import React from "react";
import { V, clamp, ease, hash, lerp, poly } from "../../kit/core";
import { walk } from "../../kit/hero";
import { CastFig, fansAt, officialsAt, rivalsAt } from "./cast";
import { CastLayer, LPDefs, YouFig } from "./figs";
import { PoseX, YouState, solveX, youAt, youHead, youKnee, youMainAt, youWorld } from "./you";
import { Cam, WHIP, camAt, shakeAt, toScreen, whipSpeed } from "./cam";
import { B, RED, S, SERIF, sm } from "./tl";
import {
  BARRIER_TOP, Back, Barrier, Beams, Confetti, P_ST, ROOF_V, Scoreboard, Sky, Stands, TRACK_FAR, Track, WorldDefs, camTransform, laneScale,
  laneY, perspX,
} from "./world";
import {
  Caption, Counter, CrowdHeckles, CrowdLol, FanShouts, youLineBox, Heartbeat, HudDefs, LINES, OfficialLine, RedVignette, Region, RivalLine, Snap, Title, YouLines,
  bubbleBox,
} from "./hud";

// ---------------------------------------------------------------- cast placement
type Placed = CastFig & { n?: number };
/** a rival on the world lane of his number */
const placeRival = (f: CastFig & { n: number }, cam: Cam): Placed => {
  const y = laneY(f.n), s = S * laneScale(f.n), x = perspX(cam, f.x, y);
  const head = youWorld({ x, y, rot: f.rot, flip: f.flip }, solveX(f.pose).head, s);
  return { ...f, x, y, s, head, depth: -y / 44 };
};
export const rivalsPlaced = (t: number, cam: Cam): Placed[] => rivalsAt(t).map((f) => placeRival(f, cam));
/** #1 (the winner) placed; during the loop tail (810+) the one still standing at the finish */
const winnerPlaced = (t: number, cam: Cam): Placed => placeRival(rivalsAt(Math.min(t, 809.9))[0], cam);

// ---------------------------------------------------------------- fans vaulting the barrier (604-680), then cheering in the far lanes
type Climber = { i: number; x0: number; start: number; land: number; tx: number; ty: number; ph: number };
const CLIMB_N = 12;
const CLIMBERS: Climber[] = Array.from({ length: CLIMB_N }, (_, i) => {
  const x0 = 2180 + i * 130 + (hash(i * 3.7) - 0.5) * 70;
  const start = 603 + Math.floor(hash(i * 5.1) * 12);
  // they end up round YOU (2400-3040), leaving #1 (x 3230) alone on the right
  return { i, x0, start, land: start + 14, tx: 2400 + (i / (CLIMB_N - 1)) * 640 + (hash(i * 9.1) - 0.5) * 40, ty: -300 - 110 * hash(i * 2.3), ph: hash(i * 7.7) * 6 };
});
const FAR_S = S * 0.62;
const H0 = 188; // hip height (kit HIP_H)
const vaultPose = (u: number): PoseX => {
  // 0: hands on the rail, 0.5: hip over the rail (legs swing over), 1: landing crouch
  const a: PoseX = { hip: [-10, -H0 + 20], lean: 30, head: 0, hN: [60, 70], hF: [50, 74], fN: [20, 0], fF: [-20, 0], elbow: 1 };
  const b: PoseX = { hip: [0, -H0 - 30], lean: 60, head: 10, hN: [30, 150], hF: [10, 150], fN: [110, -120], fF: [70, -100], elbow: 1 };
  const c: PoseX = { hip: [0, -H0 + 50], lean: 18, head: -10, hN: [70, 20], hF: [-60, 30], fN: [36, 0], fF: [-36, 0], elbow: 1 };
  const mix = (p: PoseX, q: PoseX, k: number): PoseX => ({
    hip: [lerp(p.hip[0], q.hip[0], k), lerp(p.hip[1], q.hip[1], k)], lean: lerp(p.lean, q.lean, k), head: lerp(p.head, q.head, k),
    hN: [lerp(p.hN[0], q.hN[0], k), lerp(p.hN[1], q.hN[1], k)], hF: [lerp(p.hF[0], q.hF[0], k), lerp(p.hF[1], q.hF[1], k)],
    fN: [lerp(p.fN[0], q.fN[0], k), lerp(p.fN[1], q.fN[1], k)], fF: [lerp(p.fF[0], q.fF[0], k), lerp(p.fF[1], q.fF[1], k)], elbow: 1,
  });
  return u < 0.5 ? mix(a, b, ease.inOut(u / 0.5)) : mix(b, c, ease.inOut((u - 0.5) / 0.5));
};
const cheerPose = (t: number, ph: number): PoseX => {
  const j = Math.max(0, Math.sin(t * 0.45 + ph)), w = Math.sin(t * 0.6 + ph * 2);
  return { hip: [0, -H0 - j * 26], lean: -4, head: -20, hN: [44 + w * 16, -128], hF: [-36 - w * 12, -124], fN: [20, -j * 26], fF: [-20, -j * 26], elbow: -1 };
};
/** the vaulters at frame t: [behind the barrier, in front of it] */
const climbersAt = (t: number, cam: Cam): [CastFig[], CastFig[]] => {
  const back: CastFig[] = [], front: CastFig[] = [];
  if (t < 600 || t >= 834) return [back, front];
  const tt = Math.min(t, 809.9);
  for (const c of CLIMBERS) {
    let x = c.x0, y = BARRIER_TOP - 36, s = FAR_S * 0.95, pose: PoseX, flip = c.tx < c.x0;
    if (tt < c.start) {
      // standing at the rail, arms up (the stands rose at 600)
      pose = cheerPose(tt, c.ph);
    } else if (tt < c.land) {
      const u = (tt - c.start) / (c.land - c.start);
      y = lerp(BARRIER_TOP - 36, TRACK_FAR - 8, ease.inOut(u)) - 120 * Math.sin(Math.PI * u);
      s = lerp(FAR_S * 0.95, FAR_S, u);
      pose = vaultPose(u);
      flip = false;
    } else {
      // run down onto the far lanes toward YOU, then jump and cheer
      const T = 28, u = clamp((tt - c.land) / T), e = 1 - Math.pow(1 - u, 1.8);
      x = lerp(c.x0, c.tx, e); y = lerp(TRACK_FAR - 8, c.ty, e); s = lerp(FAR_S, S * laneScale(2), e);
      const run = walk(((tt - c.land) * 0.09) + c.ph, 1.1);
      pose = u < 1 ? (run as PoseX) : cheerPose(tt, c.ph);
      if (u >= 1) flip = c.tx > 2960;
    }
    const xx = perspX(cam, x, y);
    const f: CastFig = { kind: "fan", id: 100 + c.i, x: xx, y, s, pose, flip, depth: -y / 44, op: 1, head: [0, 0] };
    f.head = youWorld({ x: xx, y, flip }, solveX(pose).head, s);
    (tt < c.start + (c.land - c.start) * 0.5 ? back : front).push(f);
  }
  return [back, front];
};

// ---------------------------------------------------------------- a soft dark halo under YOU (separates the orange from the stands / crowd)
const YouShadow: React.FC<{ st: YouState; a?: number }> = ({ st, a = 0.62 }) => {
  const j = solveX(st.pose);
  const d = [poly(j.hip, j.kF, j.aF), poly(j.sh, j.eF, j.wF), poly(j.hip, j.sh, j.neck), poly(j.hip, j.kN, j.aN), poly(j.sh, j.eN, j.wN)].join(" ");
  return (
    <g opacity={a} transform={`translate(${st.x.toFixed(2)} ${st.y.toFixed(2)}) scale(${(st.flip ? -1 : 1) * S} ${S}) rotate(${(st.rot ?? 0).toFixed(2)})`} filter="url(#pw-b16)">
      <path d={d} fill="none" stroke="#000" strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={j.head[0]} cy={j.head[1]} r={52} fill="#000" />
    </g>
  );
};

// ---------------------------------------------------------------- the officials leave the crawl + the 1 M close-up alone
/** after he breaks free they back away to a far lane and fade to 0.3 (410-450), are gone 540-604, and fade back in where the
 *  cast has them clapping (604-614) */
const offsBackedAway = (t: number, offs: CastFig[]): CastFig[] => {
  if (t < 405 || t >= 614) return offs;
  if (t >= 540 && t < 604) return [];
  return offs.map((f) => {
    if (t >= 604) return { ...f, op: f.op * sm(604, 614, t) };
    const k = ease.inOut(clamp((t - 410) / 35));
    const y = lerp(f.y, -380 - 30 * f.id, k), s = lerp(f.s, S * (0.66 - 0.03 * f.id), k);
    const op = f.op * lerp(1, 0.3, sm(412, 450, t)) * (1 - sm(528, 540, t));
    return { ...f, y, s, op, depth: -y / 44, head: youWorld({ x: f.x, y, rot: f.rot, flip: f.flip }, solveX(f.pose).head, s) };
  });
};

// ---------------------------------------------------------------- HUD helpers
const smoothHead = (t: number): V => {
  // bubbles should not jitter with every hop: average the head over ±4 f (never across the snap / falls)
  let x = 0, y = 0, n = 0;
  for (let k = -4; k <= 4; k += 2) { const h = youHead(t + k); x += h[0]; y += h[1]; n++; }
  return [x / n, y / n];
};
/** the LOL bits start in the stands and float up out of them (into the haze above the roof when the shot is wide) */
const standsRegion = (cam: Cam): Region => {
  const yBot = cam.ay + (-560 - cam.cy * P_ST) * cam.z;
  return { x0: 60, y0: 520, x1: 1020, y1: Math.max(800, Math.min(1500, yBot)) };
};
void ROOF_V;
/** SNAP: the cracks + flash stay on the knee; the word lifts off the body once he hits the track (never on top of him) */
const SnapAt: React.FC<{ t: number; knee: V }> = ({ t, knee }) => {
  if (t < B.snap || t > 40) return null;
  const lift = 120 * ease.inOut(clamp((t - 13) / 9));
  if (lift < 0.5) return <Snap t={t} knee={knee} />;
  // hud's Snap draws the word at knee + (215, -105) rotated -8: keep its cracks + flash on the knee (word clipped out) and
  // redraw the same word lifted clear of the body
  const tx = knee[0] + 215, ty = knee[1] - 105, r = (-8 * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
  const box = ([[-165, -86], [165, -86], [165, 28], [-165, 28]] as V[]).map(([x, y]) => `${(tx + x * c - y * sn).toFixed(1)} ${(ty + x * sn + y * c).toFixed(1)}`);
  const wx = tx - 30 * lift / 120, wy = ty - lift, op = 1 - sm(32, 40, t);
  const txt = { x: 0, y: 0, textAnchor: "middle" as const, fontFamily: SERIF, fontWeight: 700, fontSize: 86, letterSpacing: 4 };
  return (
    <g>
      <clipPath id="lp-snapA"><path clipRule="evenodd" d={`M-10 -10H1090V1930H-10Z M${box.join(" L")}Z`} /></clipPath>
      <g clipPath="url(#lp-snapA)"><Snap t={t} knee={knee} /></g>
      <g opacity={op} transform={`translate(${wx.toFixed(1)} ${wy.toFixed(1)}) rotate(-8)`}>
        <text {...txt} fill={RED} filter="url(#lph-b16)" opacity={0.85}>SNAP</text>
        <text {...txt} fill="#ff4a3e" stroke="#000" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">SNAP</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the scene
/** scoreboard placement: in frame for "#4 · DNF?" (40-60) and the "#4 · LAST PLACE" flip (640+), clear of the title + counter */
// before the drop: low in the stands, left of centre (under the counter at 40-150, out of frame in the close-ups 530-600);
// after it (moved under the burst pull-back, back under the whip): a big screen above the roof, centred over the toss, between
// the caption (430-650) and the fans' shouts (~850-1150).
// [u, v] at parallax P_ST (the board belongs to the stands). Switched while both spots are out of frame: in the close-up (580)
// and in the middle of the whip (821, under the blur).
const BOARD_PRE: V = [89, -700], BOARD_POST: V = [1395, -1409];
export const boardAt = (t: number): V => (t >= 580 && t < 821 ? BOARD_POST : BOARD_PRE);
/** ring fans that would stand round #1 (x > 3080) are moved left: after the drop #1 stands ALONE at the right of the crowd */
const FAN_SHIFT = new Map<number, number>();
const fanShift = (id: number) => {
  if (!FAN_SHIFT.size) fansAt(760).forEach((f, i) => FAN_SHIFT.set(f.id, f.id >= 4 && f.x > 3000 ? f.x - (2990 - 44 * (i % 5)) : 0));
  return FAN_SHIFT.get(id) ?? 0;
};
const shiftFans = (fs: CastFig[]): CastFig[] => fs.map((f) => { const d = fanShift(f.id); return d ? { ...f, x: f.x - d, head: [f.head[0] - d, f.head[1]] as V } : f; });
export const LastPlaceScene: React.FC<{ t: number; camO?: Cam; hud?: boolean; fx?: boolean; cast?: boolean }> = ({ t, camO, hud = true, fx = true, cast = true }) => {
  const cam = camO ?? camAt(t);
  const sh = camO || !fx ? [0, 0] : shakeAt(t);
  const blur = camO ? 0 : Math.min(36, whipSpeed(t) * 0.22);

  // ---- cast
  // #1 leaves the 1 M close-up alone too: fades out 528-540, back 600-612 (already standing alone at the line)
  const r1 = t >= 528 && t < 612 ? (t < 570 ? 1 - sm(528, 540, t) : sm(600, 612, t)) : 1;
  const rivals = rivalsPlaced(t, cam).map((f) => (f.n === 1 && r1 < 1 ? { ...f, op: f.op * r1 } : f)).filter((f) => f.op > 0.001);
  const inTail = t >= 810 && t < WHIP[1];
  const frozen = 809.9;
  const offs = inTail ? officialsAt(frozen) : offsBackedAway(t, officialsAt(t));
  const fans = shiftFans(inTail ? fansAt(frozen) : fansAt(t));
  const board = boardAt(t);
  if (inTail) rivals.push(winnerPlaced(t, cam));
  const [climbBack, climbFront] = climbersAt(t, cam);
  const people = [...offs, ...fans];
  const far = cast ? [...rivals, ...climbFront, ...people.filter((f) => f.depth > 0)] : [];
  const near = cast ? people.filter((f) => f.depth <= 0) : [];
  // up on the fans' hands he is above everyone: draw him over the whole crowd so the orange always reads
  const carried = t >= 660 && t < 810;

  // ---- HUD anchors (screen)
  const ts = (p: V): V => toScreen(cam, p);
  // the metres-to-go counter must never go back up (hop sway / the officials' shove): running max of his x
  let youX = -Infinity;
  for (let f = 0; f <= Math.min(t, 606); f++) youX = Math.max(youX, youMainAt(f).x);
  const head = ts(smoothHead(Math.min(t, 809)));
  const win = winnerPlaced(t, cam);
  const winHead = ts(win.head);
  const offHead: V = offs.length ? ts(offs[0].head) : [540, 1000];
  const rivalBox = bubbleBox(LINES.rival, winHead, -60).region;
  const offBox = bubbleBox(LINES.official, offHead, 0).region;
  const stands = standsRegion(cam);
  const avoid: Region[] = [];
  if (t >= B.winnerMock[0] - 2 && t <= B.winnerMock[1]) avoid.push(rivalBox);
  if (t >= LINES.official.a - 2) avoid.push(offBox);
  const topY = ts([0, -800])[1];
  const fanRegion: Region = { x0: 40, y0: Math.max(430, topY - 300), x1: 1040, y1: Math.max(750, topY - 6) };

  const world = (
    <g>
      <Sky t={t} cam={cam} />
      <Back t={t} cam={cam} />
      <Stands t={t} cam={cam} />
      <Scoreboard t={t} cam={cam} u={board[0]} v={board[1]} P={P_ST} />
      <Beams t={t} cam={cam} />
      <Track t={t} cam={cam} />
      <g transform={camTransform(cam)}><CastLayer figs={climbBack} /></g>
      <Barrier t={t} cam={cam} />
      <g transform={camTransform(cam)}>
        <CastLayer figs={far} />
        {inTail && <YouFig t={frozen} st={youMainAt(t)} showSweat={false} />}
        {carried && <CastLayer figs={near} />}
        <YouShadow st={youAt(t)} />
        <YouFig t={t} />
        {!carried && <CastLayer figs={near} />}
      </g>
      <Confetti t={t} cam={cam} />
    </g>
  );
  return (
    <g>
      <defs><WorldDefs /><HudDefs />
        {blur > 0.5 && <filter id="lp-whip" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} /></filter>}
      </defs>
      <LPDefs />
      <g transform={`translate(${sh[0].toFixed(2)} ${sh[1].toFixed(2)})`} filter={blur > 0.5 ? "url(#lp-whip)" : undefined}>{world}</g>
      {hud && (
        <g>
          <RedVignette t={t} />
          <Heartbeat t={t} />
          <Title t={t} />
          <Counter t={t} x={youX} />
          <SnapAt t={t} knee={ts(youKnee(t))} />
          <YouLines t={t} head={head} />
          <RivalLine t={t} head={winHead} dx={-60} />
          <OfficialLine t={t} head={offHead} />
          <CrowdLol t={t} region={stands} avoid={avoid} />
          <CrowdHeckles t={t} region={stands} avoid={(f: number) => [youLineBox(f, ts(smoothHead(Math.min(f, 809))))]} />
          <FanShouts t={t} region={fanRegion} />
          <Caption t={t} />
        </g>
      )}
    </g>
  );
};
