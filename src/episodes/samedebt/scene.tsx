// SAME DEBT. TWO COUPLES.  Integrator: the whole frame (both fixed lanes + HUD) as a pure function of t.
// The panels never move; each lane has its own camera INSIDE its panel (laneCam): HOLD pushes in at ~1.55 and follows the couple +
// the rock up the slope (summit / dream house kept off-frame or peeking until ~430), goes tight in the silence, pulls out fast on the
// drop; RUN is static with a small push at the crush and a slow push on the growing rock. One mild HOLD shake on the drop (480).
// LOOP: the world drops a fresh −$40,000 rock 556-570; the cast replays its pre-roll (t-600) from 570. The world is
// switched to the pre-roll at the same frame (LOOP_CUT) under a quick dark dip, so the RUN home is back and 599 -> 0 is seamless.
import React from "react";
import { V } from "../../kit/core";
import { DROP, FILM, LANES, LANE_H, LANE_W, LaneId, PUSH_HITS, SILENCE, fmtDebt, groundY, rockX, sm } from "./tl";
import {
  Boulder, DreamHouse, Effects, FloorReflection, Ground, Home, HospitalRock, LaneFront, LaneStage, LoopRock, Rubble, RockNumber,
  SDWorldDefs, LOOP_LAND, CREST_ZERO, CRUMBLE, rockCenter, rockNumber,
} from "./world";
import { Bubbles, Caption, ChunkPop, HospitalPop, HudDefs, Heads, LaneLabels, SilenceVignette, Title } from "./hud";
import { INTEREST_POPS, RED, SANS } from "./tl";
import { Fig, figJoints, figsAt, sweatAt } from "./cast";
import { FigureSD, SDDefs, ShadowSD, SweatSD } from "./figs";

export const BG = "#0b0b0e";
/** the frame where the world + cast jump to the pre-roll (t - 600) for the loop; the new rock lands here */
export const LOOP_CUT = LOOP_LAND; // 570
/** world/cast time: the pre-roll (negative) from the loop cut */
export const worldT = (t: number) => (t >= LOOP_CUT ? t - FILM : t);

// ---------------------------------------------------------------- per-lane camera (lane-local; the panel itself never moves)
/** cx, cy = lane-local point shown at the panel centre (540, 400); z = zoom. Identity = { 540, 400, 1 }. */
export type Cam = { cx: number; cy: number; z: number };
const ID_CAM: Cam = { cx: LANE_W / 2, cy: LANE_H / 2, z: 1 };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** keep the view inside the lane (never shows past its edges) */
const clampCam = (c: Cam): Cam => {
  const hw = LANE_W / 2 / c.z, hh = LANE_H / 2 / c.z;
  return { z: c.z, cx: Math.min(LANE_W - hw, Math.max(hw, c.cx)), cy: Math.min(LANE_H - hh, Math.max(hh, c.cy)) };
};
const mixCam = (c: Cam, w: number): Cam => clampCam({ z: lerp(1, c.z, w), cx: lerp(ID_CAM.cx, c.cx, w), cy: lerp(ID_CAM.cy, c.cy, w) });
/** HOLD follow target at t. The shot frames the whole contact group: the couple (~260 px left of the rock, feet down the slope)
 *  + the rock with its number. Zoom = as close as that group allows (1.25 with the big early rock -> 1.6 as it shrinks: the climb
 *  gets closer as it gets harder). Averaged over the last ~10 frames so the operator lags a little. */
const holdGroup = (t: number) => {
  let x = 0, y = 0, z = 0, n = 0;
  for (let k = -10; k <= 0; k += 2.5) {
    const c = rockCenter("hold", Math.min(t + k, CREST_ZERO - 1)), r = c.r;
    const top = c.cy - r - 50, bot = c.cy + r + 0.69 * (r + 200) + 24; // rock top (+ room for PAID) .. the pushers' feet
    const left = c.cx - r - 270, right = c.cx + r + 40;
    x += (left + right) / 2; y += (top + bot) / 2; z += Math.min(1.6, LANE_H / (bot - top), LANE_W / (right - left)); n++;
  }
  return { x: x / n, y: y / n, z: z / n };
};
const holdFollow = (t: number): Cam => {
  const g = holdGroup(t);
  // the +HOSPITAL BILL rock (362-400) rolls in from the right: widen + look right; silence: tight on the faces + the rock (the nod)
  const hosp = sm(350, 362, t) * (1 - sm(392, 412, t));
  const sil = sm(SILENCE[0] - 4, SILENCE[0] + 14, t);
  let sx = g.x, sy = g.y;
  if (sil > 0) {
    const r0 = rockCenter("hold", Math.min(t, CREST_ZERO - 1));
    const hs = castAt("hold", worldT(t)).map((f) => figJoints(f).head);
    const hx = hs.reduce((a, h) => a + h[0], 0) / hs.length, hy = hs.reduce((a, h) => a + h[1], 0) / hs.length;
    sx = (hx + r0.cx) / 2; sy = (hy + r0.cy) / 2 + 20;
  }
  const z = lerp(lerp(g.z, Math.min(g.z, 1.3), hosp), 1.8, sil);
  return { z, cx: lerp(g.x + 120 * hosp, sx, sil), cy: lerp(g.y, sy, sil) };
};
export const laneCam = (lane: LaneId, t: number): Cam => {
  if (lane === "hold") {
    const w = sm(55, 110, t) * (1 - sm(DROP, DROP + 18, t)); // in by 110, fast pull-out on the drop (full lane by ~498)
    return w <= 0 ? ID_CAM : mixCam(holdFollow(t), w);
  }
  // RUN: a small push toward the crush (30-60), then a slow push on the growing rock (120-420, max 1.15), full lane again by 555
  const crush = 0.08 * sm(28, 42, t) * (1 - sm(70, 110, t)), grow = 0.15 * sm(120, 420, t) * (1 - sm(500, 555, t));
  if (crush + grow <= 0) return ID_CAM;
  const kc = crush / (crush + grow);
  return clampCam({ z: 1 + crush + grow, cx: lerp(300, 215, kc), cy: lerp(400, 560, kc) });
};
const camT = (c: Cam) => (c.z === 1 && c.cx === ID_CAM.cx && c.cy === ID_CAM.cy ? undefined
  : `translate(${ID_CAM.cx} ${ID_CAM.cy}) scale(${c.z.toFixed(5)}) translate(${(-c.cx).toFixed(2)} ${(-c.cy).toFixed(2)})`);
/** parallax: the spotlight / haze layer moves at half the camera */
const halfCam = (c: Cam): Cam => ({ z: 1 + (c.z - 1) * 0.5, cx: lerp(ID_CAM.cx, c.cx, 0.5), cy: lerp(ID_CAM.cy, c.cy, 0.5) });
/** lane-local point -> SCREEN point through the lane's camera (bubble / pop anchors follow the camera) */
export const toScreen = (lane: LaneId, t: number, p: V): V => {
  const c = laneCam(lane, t);
  return [ID_CAM.cx + (p[0] - c.cx) * c.z, ID_CAM.cy + (p[1] - c.cy) * c.z + LANES[lane].y0];
};
/** HOLD-lane drop shake (lane-local translate), mild and short */
const holdShake = (t: number): V => {
  const k = t - DROP;
  if (k < 0 || k > 12) return [0, 0];
  const a = 7 * Math.exp(-k / 3.5);
  return [a * Math.sin(k * 2.9 + 0.6), a * 0.8 * Math.cos(k * 3.7)];
};
/** loop: a quick dark dip of both lanes (the HUD caption stays lit on top) hides the switch to the pre-roll at LOOP_CUT */
export const loopDip = (t: number) => 0.94 * (t < LOOP_CUT ? sm(LOOP_CUT - 9, LOOP_CUT - 1, t) : 1 - sm(LOOP_CUT, LOOP_CUT + 12, t));

// ---------------------------------------------------------------- the cast as drawn
/** RUN man: nudged right while he is NOT touching the rock, so he is not cropped by the left edge (flat floor there, feet stay on it).
 *  +28 from his leap (18-30) until he walks to the rock (198-212); +40 while he trudges to the edge (308-352) and after. */
export const runManDx = (tw: number) => 28 * sm(18, 30, tw) * (1 - sm(198, 212, tw)) + 40 * sm(308, 352, tw);
export const castAt = (lane: LaneId, tw: number): Fig[] =>
  figsAt(lane, tw).map((f) => (lane === "run" && f.id === "man" ? { ...f, x: f.x + runManDx(tw) } : f));

// ---------------------------------------------------------------- the rock number, kept clear of heads + hands
const estW = (s: string) => { let w = 0; for (const ch of s) w += ch === "," ? 0.28 : ch === "−" ? 0.62 : 0.58; return w; };
/** number nudge at one frame: shift right/left (and shrink when squeezed from both sides) so no head / hand covers it */
const nudge1 = (lane: LaneId, tw: number) => {
  const c = rockCenter(lane, tw), r = Math.max(c.r, 110), v = rockNumber(lane, tw);
  if (c.r < 20) return { dx: 0, sc: 1 };
  const fs = Math.min(86, Math.max(66, r * 0.46)), w = Math.min(fs * estW(fmtDebt(v)), Math.max(1.84 * r, 2.1 * Math.min(r, 130)));
  const ny = c.cy - c.r * 0.04, L = c.cx - w / 2, R = c.cx + w / 2;
  let needR = 0, needL = 0;
  for (const f of castAt(lane, tw)) {
    const j = figJoints(f);
    const pts: [number, number, number][] = [[j.head[0], j.head[1], j.headR], [j.handN[0], j.handN[1], 13 * f.s], [j.handF[0], j.handF[1], 13 * f.s]];
    for (const [x, y, rad] of pts) {
      if (Math.abs(y - ny) > fs * 0.42 + rad) continue;
      if (x < c.cx) needR = Math.max(needR, x + rad + 8 - L);
      else needL = Math.max(needL, R - (x - rad - 8));
    }
  }
  const cap = 0.38 * c.r;
  if (needR > 0 && needL > 0) return { dx: Math.max(-cap, Math.min(cap, (needR - needL) / 2)), sc: Math.max(0.72, (w - needR - needL) / w) };
  const need = needR - needL, dx = Math.max(-cap, Math.min(cap, need));
  return { dx, sc: Math.max(0.72, 1 - (2 * (Math.abs(need) - Math.abs(dx))) / w) };
};
/** smoothed over a few frames so the number glides instead of twitching with the tremble */
export const numberNudge = (lane: LaneId, tw: number) => {
  // RUN: off during the escape (0-60): the woman's leap crosses the rock and the number must not jump around
  const g = lane === "run" ? sm(60, 75, tw) : 1;
  if (g <= 0) return { dx: 0, sc: 1 };
  const ks = [-6, -3, 0, 3, 6].map((k) => nudge1(lane, tw + k));
  return { dx: (g * ks.reduce((a, q) => a + q.dx, 0)) / ks.length, sc: 1 - g * (1 - Math.min(...ks.map((q) => q.sc))) };
};
/** HOLD after the crumble: the gold $0 floats up off the crest and settles LEFT of the hug (the world's default path ends on their heads) */
const ZERO_TO: V = [596, 196];
const HoldZero: React.FC<{ tw: number }> = ({ tw }) => {
  const c0 = rockCenter("hold", CRUMBLE[0] - 0.01), k = tw - CRUMBLE[0];
  const u = 1 - Math.pow(1 - Math.min(1, Math.max(0, k / 24)), 3);
  const x = c0.cx + (ZERO_TO[0] - c0.cx) * u, y = c0.cy + (ZERO_TO[1] - c0.cy) * u - 110 * Math.sin(Math.PI * u);
  const op = 1 - sm(548, 566, tw), sc = 1 + 0.12 * Math.sin(Math.min(k, 8) * 0.39);
  return op > 0 ? <RockNumber x={x} y={y} r={110} value={0} op={op} scale={sc} /> : null;
};
const LaneNumber: React.FC<{ lane: LaneId; tw: number }> = ({ lane, tw }) => {
  if (lane === "hold" && tw >= CRUMBLE[0]) return <HoldZero tw={tw} />;
  const c = rockCenter(lane, tw), n = numberNudge(lane, tw);
  const pulse = lane === "hold" && tw >= CREST_ZERO && tw < CREST_ZERO + 8 ? 1 + 0.18 * Math.sin(((tw - CREST_ZERO) / 8) * Math.PI) : 1;
  return <RockNumber x={c.cx + n.dx} y={c.cy - c.r * 0.04} r={Math.max(c.r, 110)} value={rockNumber(lane, tw)} scale={n.sc * pulse} />;
};

// ---------------------------------------------------------------- one lane (lane-local)
const Cast: React.FC<{ figs: Fig[]; lane: LaneId; tw: number; shadows?: boolean; sweat?: boolean }> = ({ figs, lane, tw, shadows = true, sweat = true }) => (
  <g>
    {shadows && figs.map((f) => <ShadowSD key={`s${f.id}`} f={f} />)}
    {figs.map((f) => <FigureSD key={f.id} f={f} />)}
    {sweat && <SweatSD drops={sweatAt(lane, tw)} />}
  </g>
);

/** dust kicked up where the loop rock lands (the world's own landing puffs are tied to the late timeline) */
const LoopDust: React.FC<{ lane: LaneId; t: number }> = ({ lane, t }) => {
  const k = (t - LOOP_CUT) / 22;
  if (k < 0 || k > 1) return null;
  const x = rockX(lane, -30), e = 1 - Math.pow(1 - k, 3);
  return (
    <g opacity={Math.pow(1 - k, 1.3)}>
      {[-2, -1, 0, 1, 2].map((j) => {
        const px = x + j * 70 + j * 30 * e, py = groundY(px) - 8 - 16 * e;
        return <circle key={j} cx={px} cy={py} r={(30 + Math.abs(j) * 6) * (0.5 + 0.9 * e)} fill={`url(#sdw-dust-${lane})`} />;
      })}
    </g>
  );
};

/** numbers=false hides the −$ number on the rock (thumbnail: the big ThumbText carries it) */
export const LaneSD: React.FC<{ lane: LaneId; t: number; shake?: V; numbers?: boolean; cam?: boolean }> = ({ lane, t, shake = [0, 0], numbers = true, cam = true }) => {
  const tw = worldT(t);
  const figs = castAt(lane, tw);
  const fl = loopDip(t);
  const c = cam ? laneCam(lane, t) : ID_CAM;
  return (
    <g transform={`translate(0 ${LANES[lane].y0})`}>
      <g clipPath="url(#sdw-lane-clip)">
        <rect x={0} y={0} width={LANE_W} height={LANE_H} fill={BG} />
        <g transform={`translate(${shake[0].toFixed(2)} ${shake[1].toFixed(2)})`}>
          <g transform={camT(halfCam(c))}><LaneStage lane={lane} t={tw} /></g>
          <g transform={camT(c)}>
          <DreamHouse lane={lane} t={tw} />
          <Ground lane={lane} t={tw} />
          <FloorReflection>
            <Home lane={lane} t={tw} />
            <Boulder lane={lane} t={tw} showNumber={false} />
            {figs.map((f) => <FigureSD key={f.id} f={f} sep={0} />)}
          </FloorReflection>
          <Home lane={lane} t={tw} />
          <HospitalRock lane={lane} t={tw} showTag={false} />
          <Boulder lane={lane} t={tw} showNumber={false} />
          {numbers && <LaneNumber lane={lane} tw={tw} />}
          {t < LOOP_CUT && <LoopRock lane={lane} t={t} />}
          <Cast figs={figs} lane={lane} tw={tw} />
          <Rubble lane={lane} t={tw} />
          <Effects lane={lane} t={tw} interestPops={false} />
          <LoopDust lane={lane} t={t} />
          </g>
          <LaneFront lane={lane} t={tw} />
        </g>
        {fl > 0 && <rect x={0} y={0} width={LANE_W} height={LANE_H} fill={BG} opacity={fl} />}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- HUD
/** screen heads for the bubbles: lane-local joints + the lane's y0 */
export const screenHeads = (t: number): Heads => {
  const tw = worldT(t);
  const h = (lane: LaneId, id: "man" | "woman"): V => {
    const f = castAt(lane, tw).find((q) => q.id === id)!;
    const j = figJoints(f);
    return toScreen(lane, t, j.top); // anchor on the top of the head, through the lane camera
  };
  return { runMan: h("run", "man"), runWoman: h("run", "woman"), holdMan: h("hold", "man"), holdWoman: h("hold", "woman") };
};
/** "+INTEREST" pops ON the RUN rock, just UNDER its number (above it the man jabs / the YOUR FAULT! bubble sits; the world's own pop
 *  sat on that bubble). The world still draws the red ring. Baseline anchor = rock centre + 0.5 r. */
const interestOnRock = (f: number, t: number): V => {
  const c = rockCenter("run", f + 3);
  return toScreen("run", t, [c.cx + numberNudge("run", worldT(t)).dx, c.cy + c.r * 0.5]);
};
const INT_FS = 54, INT_LIFE = 32;
/** "+INTEREST" bigger than the HUD pop (42 px is too small on the rock): pops in (back ease), barely drifts, fades */
const InterestOnRock: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const u = t - at;
  if (u < 0 || u > INT_LIFE) return null;
  const [x, y0] = interestOnRock(at, t), y = y0 + INT_FS * 0.35 - 8 * (u / INT_LIFE); // follows the camera + the number's nudge
  const op = sm(0, 3, u) * (1 - sm(INT_LIFE - 10, INT_LIFE, u));
  const k = Math.min(1, u / 6), sc = 0.55 + 0.45 * (1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)) ;
  const txt = { x, y, textAnchor: "middle" as const, fontFamily: SANS, fontWeight: 900, fontSize: INT_FS, letterSpacing: 1 };
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)} ${(y - INT_FS * 0.35).toFixed(1)}) scale(${sc.toFixed(3)}) translate(${(-x).toFixed(1)} ${(-(y - INT_FS * 0.35)).toFixed(1)})`}>
      <text {...txt} fill={RED} filter="url(#sdh-b10)" opacity={0.85}>+INTEREST</text>
      <text {...txt} fill="#ff5a4e" stroke="#160405" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">+INTEREST</text>
    </g>
  );
};
/** heads are the TOP of the head, so the tail stops just above the hair line */
const BUBBLE_PLACE = { runMan: { gap: 10, lift: 70 }, runWoman: { gap: 10, lift: 70 }, holdBoth: { gap: 10, lift: 70 }, holdWoman: { gap: 10, lift: 70, dx: -110 } }; // I GOT YOU. shifted left, off the rock number
/** "PAID $3,000" starts just above the rock's top-left, through the camera (the HUD default reads the un-zoomed contract rock) */
const chunkAnchor = (f: number, t: number): V => { const c = rockCenter("hold", f); const p = toScreen("hold", t, [c.cx, c.cy - c.r]); return [p[0] - 20, p[1] - 10]; };
/** +HOSPITAL BILL in screen space (the world tag scales with the zoom and ran off the right edge): above the main rock */
const hospAnchor = (t: number): V => { const c = rockCenter("hold", 380); const p = toScreen("hold", t, [c.cx, c.cy - c.r]); return [p[0] - 120, Math.max(LANES.hold.y0 + 78, p[1] - 70)]; };
/** chunk pops: all but the crest one (the world shows the gold $0 there) */
const CHUNKS = PUSH_HITS.filter((f) => f < DROP);

export const HudSD: React.FC<{ t: number }> = ({ t }) => {
  const heads = screenHeads(t);
  const labelsOp = 1 - sm(578, 597, t); // labels are not on frame 0: fade them before the loop
  return (
    <g>
      <SilenceVignette t={t} />
      <Title t={t} />
      <g opacity={labelsOp}><LaneLabels t={t} /></g>
      <g>{INTEREST_POPS.map((f) => <InterestOnRock key={f} t={t} at={f} />)}</g>
      <g>{CHUNKS.map((f) => <ChunkPop key={f} t={t} at={f} anchor={chunkAnchor(f, t)} />)}</g>
      <HospitalPop t={t} anchor={hospAnchor(t)} />
      <Bubbles t={t} heads={heads} place={BUBBLE_PLACE} avoidPops={false} />
      <Caption t={t} />
    </g>
  );
};

// ---------------------------------------------------------------- the whole frame
export const SDAllDefs: React.FC = () => (
  <>
    <SDWorldDefs />
    <defs><HudDefs /></defs>
    <SDDefs />
  </>
);

export const SameDebtScene: React.FC<{ t: number; hud?: boolean }> = ({ t, hud = true }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill={BG} />
    <LaneSD lane="run" t={t} />
    <LaneSD lane="hold" t={t} shake={holdShake(t)} />
    {hud && <HudSD t={t} />}
  </g>
);
