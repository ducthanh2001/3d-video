// TIMEMONEY the red ball (TIME). OWNED BY THE GIRL agent. One ball, one holder at a time:
//  her hands (0-96, 128-171, 578-600: drawn INSIDE her figure, between her body and her near arm, so it sits in the girl's
//  "back" slot and Dad passes in front of it) · rolling on the floor 96-104 to Dad's back foot, a small rebound, resting
//  (he steps over it ~108) · at BALL_REST 171-322 (front of the top face, in front of Dad's legs) · Dad's near hand 322-386
//  (rests until his grip closes at 330, blends to handsDad(t)[0] + [0,20] by 332, then follows it) · 386 it slips: parabolic hops under one gravity, energy lost per bounce, spin = distance / r
//  bouncing down the 3 levels, rolling on the bottom floor, stopping against Death's feet, resting there to the end.
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import { BALL_R, BALL_REST, B, DEATH, groundY } from "./tl";
import { BallShape } from "./figs";
import { ROLL, girlBall, heldRot1, rollStart, HELD_ROT0 } from "./castGirl";
import { handsDad } from "./castDad";

const R = BALL_R;
/** the ball's contact (centre) height over each level: a few px forward of the feet line, toward the front edge */
const FWD = 8;
const contactY = (x: number) => groundY(x) + FWD - R;
const STOP_X = DEATH.x - 45 - R; // centre x when it rests against Death's front foot
const PICK0 = 330, PICK_HAND = 332; // his hand closes on the top of the ball at 330-332 (DAD agent), then it hangs under his grip

type BS = { x: number; y: number; rot: number; sq: number; floor: number };

// ---------------------------------------------------------------- the fall (designed parabolic hops, computed once)
// gravity G px/f^2 (cartoon-fast, ~2x real at this scale); each hop: start, apex height above the start, landing point.
// It slips from his hand, drops past the slab edge onto step 1, one hop per step (energy lost each time), two small hops on
// the floor, a decelerating roll, and it knocks against Death's front foot with a tiny rebound.
type Hop = { t0: number; x0: number; y0: number; x1: number; y1: number; vy0: number; T: number; hit: number };
const G = 4;
let HOPS: Hop[] | null = null;
let ROLLP: { t0: number; x0: number; v0: number; a: number; tw: number } | null = null;
/** impact frames (for the sound agent): every bounce after the drop + the knock on Death's foot */
export const BALL_IMPACTS: number[] = [];
const plan = () => {
  const t0 = B.DROP_BALL, a0 = handsDad(t0)[0];
  const lands: { x: number; h: number }[] = [
    { x: 990, h: 0 }, { x: 1160, h: 30 }, { x: 1330, h: 24 }, { x: 1410, h: 16 }, { x: 1452, h: 5 },
  ];
  const hops: Hop[] = [];
  let ts = t0, xs = a0[0], ys = a0[1] + 20, hit = 1;
  for (let i = 0; i < lands.length; i++) {
    const L = lands[i], ye = contactY(L.x), vy0 = i === 0 ? 2 : -Math.sqrt(2 * G * L.h);
    const T = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * G * (ye - ys))) / G;
    hops.push({ t0: ts, x0: xs, y0: ys, x1: L.x, y1: ye, vy0, T, hit });
    hit = clamp((vy0 + G * T) / 30);
    ts += T; xs = L.x; ys = ye;
    BALL_IMPACTS.push(Math.round(ts));
  }
  const last = hops[hops.length - 1], v0 = (last.x1 - last.x0) / last.T, dist = STOP_X - xs, a = (0.64 * v0 * v0) / (2 * dist);
  ROLLP = { t0: ts, x0: xs, v0, a, tw: (0.4 * v0) / a }; // reaches his foot at 60% of its speed
  BALL_IMPACTS.push(Math.round(ts + ROLLP.tw));
  HOPS = hops;
};
const fallAt = (t: number): { x: number; y: number; rot: number; sq: number } => {
  if (!HOPS || !ROLLP) plan();
  const hops = HOPS as Hop[], rp = ROLLP as NonNullable<typeof ROLLP>, x0 = hops[0].x0, r1 = heldRot1();
  let sq = 0;
  for (let i = 1; i < hops.length; i++) { const d = t - hops[i].t0; if (d >= 0 && d < 3) sq = Math.max(sq, hops[i].hit * (1 - d / 3)); }
  { const d = t - rp.t0; if (d >= 0 && d < 3) sq = Math.max(sq, 0.3 * (1 - d / 3)); }
  for (const h of hops) {
    if (t < h.t0 + h.T) {
      const u = Math.max(0, t - h.t0), x = lerp(h.x0, h.x1, u / h.T), y = h.y0 + h.vy0 * u + 0.5 * G * u * u;
      return { x, y, rot: r1 + (x - x0) / R, sq };
    }
  }
  const tau = t - rp.t0, y = contactY(STOP_X);
  let x: number;
  if (tau < rp.tw) x = rp.x0 + rp.v0 * tau - 0.5 * rp.a * tau * tau;
  else { const k = tau - rp.tw; x = STOP_X - 5 * Math.sin(Math.PI * clamp(k / 7)) * (k < 7 ? 1 : 0); }
  return { x, y, rot: r1 + (x - x0) / R, sq };
};

const stateAt = (t: number): BS | null => {
  const held = girlBall(t);
  if (held) return null; // drawn inside her figure
  const rest: BS = { x: BALL_REST[0], y: BALL_REST[1] - R, rot: heldRot1(), sq: 0, floor: BALL_REST[1] };
  if (t >= 578) return null;
  if (t >= ROLL.T0 && t < 171) {
    const r = rollStart();
    if (t < ROLL.T1) {
      const u = (t - ROLL.T0) / (ROLL.T1 - ROLL.T0), e = 1 - (1 - u) * (1 - u) * 0.85 - 0.15 * (1 - u); // quick push, slowing
      const x = lerp(r.x, ROLL.x1, e), y = lerp(r.y, ROLL.y1, e);
      return { x, y, rot: HELD_ROT0 - (r.x - x) / R, sq: 0, floor: y + R };
    }
    // hits his foot: small rebound, then rests (he steps over it ~108)
    const k = ease.out((t - ROLL.T1) / 5), x = lerp(ROLL.x1, ROLL.xRest, k);
    return { x, y: ROLL.y1, rot: HELD_ROT0 - (r.x - ROLL.x1) / R + (x - ROLL.x1) / R, sq: t < ROLL.T1 + 2 ? 0.5 * (1 - (t - ROLL.T1) / 2) : 0, floor: ROLL.y1 + R };
  }
  if (t < ROLL.T0) return null;
  if (t < PICK0) return rest;
  if (t < B.DROP_BALL) {
    const h0 = handsDad(t)[0], h: [number, number] = [h0[0], h0[1] + 20]; // the ball hangs just under his grip
    const k = t >= PICK_HAND ? 1 : ease.inOut((t - PICK0) / (PICK_HAND - PICK0));
    const x = lerp(rest.x, h[0], k), y = lerp(rest.y, h[1], k);
    return { x, y, rot: rest.rot, sq: 0, floor: groundY(x) + FWD };
  }
  const s = fallAt(t);
  return { ...s, floor: groundY(s.x) + FWD };
};

/** layer "back" = the girl's slot (she draws it inside her figure while holding it); "front" = after all figures */
export const Ball: React.FC<{ t: number; layer: "back" | "front" }> = ({ t, layer }) => {
  if (layer === "back") return null;
  const s = stateAt(t);
  if (!s) return null;
  const h = Math.max(0, s.floor - (s.y + R)), k = clamp(h / 160);
  return (
    <g>
      <ellipse cx={s.x} cy={s.floor - 1} rx={R * (0.95 - 0.45 * k)} ry={R * 0.26 * (1 - 0.4 * k)} fill="#000" opacity={0.55 * (1 - clamp(h / 220))} filter="url(#sdf-shadow)" />
      <BallShape x={s.x} y={s.y} r={R} rot={s.rot} sq={s.sq} />
    </g>
  );
};
/** ball centre in world px (null while the girl holds it: use girlBall from ./castGirl) — for the HUD / sound agent */
export const ballAt = (t: number): { x: number; y: number } | null => { const s = stateAt(t); return s ? { x: s.x, y: s.y } : girlBall(t); };
