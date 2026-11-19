// Scene 6 (seats) of "Your doubters are your future audience." (SCRIPT-doubters-audience.md v3): "Let them laugh. / Save them a seat."
// An empty theatre before the show, seen from the stage: the stage lip in the foreground, the carpet, the FRONT ROW of red velvet
// seats, rows behind sinking into the dark, a balcony rail. YOU (white, bow tie + gold lapel pin) walks the front row left to right,
// one calm step per seat, bends and drapes a gold RESERVED card over each seat back (SEATS 1 -> 4), straightens, turns and looks
// back along the row. Flip (t 76): the camera pushes onto card 1 and dollies along the row, pausing on each card so its second line
// reads (HE LAUGHED. / SHE POINTED. / THEY SAID NO. / GIVE UP!), then pushes in on GIVE UP!; the balcony-rail stage lights behind
// it flare gold. Last 6 frames: a whip pan right (blur + streaks) into the loop cut back to frame 0 of scene 1.
// Camera lines: wide drift, 2.5 s, inertia, following YOU | push-in on detail, 0.3 s, ease-in-out, onto card 1 | track, 1.3 s,
// stepped ease-in-out, card 1 -> 4 | push in, 0.7 s, ease-in-out, onto GIVE UP! | whip pan right, 0.2 s, ease-in.
// Sound cues (local frames): card taps 3, 20, 37, 54 (+ SEATS pops) · flip whoosh/push 76 · card stops 85, 98, 110, 123 ·
// gold light bang 128 · whip 145.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, Joints, Pose, STRIDE, mixPose, solvePose, walk } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { inertia } from "../../kit/motion";
import { Count, GOLD, YOU_LOOK, YouTag, cam, rnd, shake } from "./common";

const INK = "#0b0b0d", BLACK = '"Segoe UI Black", "Segoe UI", Arial, sans-serif';
const H = HIP_H, AR = BONE.uArm + BONE.fArm;
// ---------------------------------------------------------------- world (px at z 1; screen y 1290 = camera centre)
const CY = 1290;
const S = 1.8; // YOU's scale (1.75 m ~ 693 px)
const FY = 1765; // YOU's floor line (carpet)
const SFY = 1688; // front-row floor line
const TOPY = 1331; // top of the front-row seat backs = where the card folds over
const SP = 200; // seat pitch
const X = [360, 560, 760, 960]; // the four reserved seats
const LINES = [["HE", "LAUGHED."], ["SHE", "POINTED."], ["THEY", "SAID NO."], ["GIVE", "UP!"]];
const CW = 172, CH = 156; // card front panel
const CARD_CY = TOPY + 78; // card centre (camera target)
// ---------------------------------------------------------------- timing
const T = [3, 20, 37, 54]; // card touches the seat back
const FLIP = 76, FLARE = 128, WHIP = 145;
const RD = 205; // YOU's root stands this far left of the seat he is placing on
const P = X.map((x) => x - RD);
const FF = (0.5 * SP) / S; // foot offset (local) front/back in the placing stance: one step per seat, planted feet

// ---------------------------------------------------------------- colour helpers
const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
const mc = (a: string, b: string, u: number) => { const A = hx(a), B = hx(b), k = clamp(u); return `#${h2(lerp(A[0], B[0], k))}${h2(lerp(A[1], B[1], k))}${h2(lerp(A[2], B[2], k))}`; };
const shade = (a: string, f: number) => { const A = hx(a); return `#${h2(A[0] * f)}${h2(A[1] * f)}${h2(A[2] * f)}`; };
const flareAt = (t: number) => ease.out(clamp((t - FLARE) / 8));

// ---------------------------------------------------------------- camera
type CamS = { fx: number; fy: number; z: number };
const camAt = (t: number): CamS => {
  if (t < FLIP) { const u = inertia(t / FLIP); return { fx: 530 + 150 * u, fy: 1300, z: 1.1 + 0.06 * u }; }
  const w0: CamS = { fx: 680, fy: 1300, z: 1.16 };
  const C1 = 85, ZD = 2.25;
  if (t < C1) { const u = ease.inOut((t - FLIP) / (C1 - FLIP)); return { fx: lerp(w0.fx, X[0], u), fy: lerp(w0.fy, CARD_CY, u), z: lerp(w0.z, ZD, u) }; }
  // the dolly: glide card to card, a slow drift through each pause (never a dead stop)
  const keys: [number, number, number][] = [[C1, 91, 98], [98, 103, 110], [110, 116, 123]];
  let fx = X[0];
  for (let k = 0; k < 3; k++) {
    const [a, b, c] = keys[k];
    if (t < a) break;
    if (t < b) { fx = X[k] + 6 * ((t - a) / (b - a)); break; }
    if (t < c) { fx = lerp(X[k] + 6, X[k + 1], ease.inOut((t - b) / (c - b))); break; }
    fx = X[k + 1];
  }
  let z = ZD, fy = CARD_CY;
  if (t >= 123) { const u = ease.inOut((t - 123) / (WHIP - 123)); z = lerp(ZD, 3.7, u); fy = lerp(CARD_CY, CARD_CY - 4, u); fx = X[3] + 4 * u; }
  if (t >= WHIP) fx += 470 * ease.in((t - WHIP) / 6);
  return { fx, fy, z };
};
/** a parallax layer at depth factor p (1 = the front row, < 1 further back, > 1 nearer the lens) */
const layer = (c: CamS, p: number, sh: V) =>
  `translate(${sh[0]} ${sh[1]}) ` + cam(1 + (c.z - 1) * p, 540 + (c.fx - 540) * p, CY + (c.fy - CY) * p, 540, CY);

// ---------------------------------------------------------------- YOU
const bumpIO = (t: number, at: number, up: number, hold: number, down: number) =>
  t < at ? ease.inOut((t - (at - up)) / up) : t <= at + hold ? 1 : 1 - ease.inOut((t - at - hold) / down);
/** feet in world x (index 0 = near leg, 1 = far leg) + their lift (world px) */
const feetAt = (t: number) => {
  const x: [number, number] = [P[0] + FF * S, P[0] - FF * S], lift: [number, number] = [0, 0];
  for (let k = 0; k < 3; k++) { // the trailing foot swings past to become the front foot of the next seat
    const i = 1 - (k % 2), u = clamp((t - (T[k] + 4)) / 10);
    if (u <= 0) continue;
    x[i] = lerp(P[k] - FF * S, P[k + 1] + FF * S, ease.inOut(u));
    lift[i] = u < 1 ? Math.sin(Math.PI * u) * 30 * S : 0;
  }
  { // closing half step after the last card: the back (near) foot comes up beside the front one
    const u = clamp((t - 57) / 8);
    if (u > 0) { x[0] = lerp(P[3] - FF * S, P[3] + FF * S - 50, ease.inOut(u)); lift[0] = Math.sin(Math.PI * u) * 14 * S; }
  }
  return { x, lift };
};
const rootAt = (t: number) => {
  let x = P[0];
  for (let k = 0; k < 3; k++) x += SP * ease.inOut((t - (T[k] + 3)) / 12);
  x += (FF * S - 25) * ease.inOut((t - 56) / 10);
  return x;
};
const STAND_X = P[3] + FF * S - 25; // where he stands to look back
const WALK0 = 85, WALK_V = 13;
const walkDist = (t: number) => { const d = t - WALK0; return d <= 0 ? 0 : d < 8 ? (WALK_V * d * d) / 16 : WALK_V * (d - 4); };
const NEUTRAL = (fN: V, fF: V): Pose => ({ hip: [0, -H], lean: 0, head: 2, hN: [4, AR - 6], hF: [-4, AR - 6], fN, fF });

type YouS = { x: number; pose: Pose; flip: boolean; kc: number; held: boolean; stack: number };
/** which card is in play: the first card not yet released */
const cardInPlay = (t: number) => { for (let k = 0; k < 4; k++) if (t < T[k] + 7) return k; return 4; };
const toLocal = (base: Pose, rx: number, w: V): V => { const sh = solvePose(base).sh; return [(w[0] - rx) / S - sh[0], (w[1] - FY) / S - sh[1]]; };

const youAt = (t: number): YouS => {
  if (t >= WALK0) { // walking off stage-right, out of the shots that read the cards
    const d = walkDist(t);
    return { x: STAND_X + d, pose: walk(0.25 + d / (2 * STRIDE * S)), flip: false, kc: 4, held: false, stack: 0 };
  }
  const x = rootAt(t), f = feetAt(t);
  const kc = cardInPlay(t), held = kc < 4 && t < T[kc];
  const stack = Math.max(0, 3 - [T[0] + 7, T[1] + 7, T[2] + 7].filter((p) => t >= p).length);
  // bend and reach: a bow into each card, up between seats
  let b = 0, r = 0, k0 = 0;
  for (let k = 0; k < 4; k++) {
    const bb = bumpIO(t, T[k], 8, 2, 7), rr = bumpIO(t, T[k], 7, 2, 6);
    if (bb > b) b = bb;
    if (rr > r) { r = rr; k0 = k; }
  }
  b = clamp(b); r = clamp(r);
  const stepU = clamp((((t - 6) % 17) + 17) % 17 / 12), bob = t < 57 ? Math.sin(Math.PI * stepU) * 5 : 0;
  const fl: V = [(f.x[0] - x) / S, -f.lift[0] / S], ff: V = [(f.x[1] - x) / S, -f.lift[1] / S];
  const base: Pose = { hip: [lerp(0, -12, b), -H + 3 + 22 * b - bob], lean: lerp(5, 30, b), head: lerp(-2, 22, b), hN: [0, 0], hF: [0, 0], fN: fl, fF: ff, elbow: 1 };
  const carry: V = [44, 78];
  const hand = r > 0 ? toLocal(base, x, [X[k0] - 10, TOPY + 2]) : carry;
  const hN: V = [lerp(carry[0], hand[0], ease.inOut(r)), lerp(carry[1], hand[1], ease.inOut(r))];
  const free = clamp((t - T[3] - 2) / 8);
  const hF: V = stack > 0 || held ? [lerp(32, 24, b), lerp(84, 92, b)] : [lerp(32, -4, free), lerp(84, AR - 8, free)];
  let pose: Pose = { ...base, hN, hF };
  let flip = false;
  if (t >= 61) { // turn to look back along the row (through a square-on neutral so the flip does not pop)
    const neutralR = NEUTRAL(fl, ff), neutralL = NEUTRAL([-fl[0], fl[1]], [-ff[0], ff[1]]);
    const lookL: Pose = { ...neutralL, lean: 3, head: 16, hN: [16, AR - 16], hF: [-6, AR - 8] };
    if (t < 66) pose = mixPose(pose, neutralR, ease.inOut((t - 61) / 5));
    else if (t < 80) {
      flip = true;
      const nod = 12 * Math.sin(Math.PI * clamp((t - 71) / 8));
      pose = mixPose(neutralL, { ...lookL, head: 16 + nod }, ease.inOut((t - 66) / 6));
    } else if (t < 83) { flip = true; pose = mixPose(lookL, neutralL, ease.inOut((t - 80) / 3)); }
    else pose = neutralR;
  }
  return { x, pose, flip, kc, held, stack };
};
/** world joints for a YOU state */
const worldJ = (y: YouS) => { const j = solvePose(y.pose), k = y.flip ? -1 : 1, w = (p: V): V => [y.x + k * p[0] * S, FY + p[1] * S]; return { j, wN: w(j.wN), head: w(j.head) }; };

/** performer details in LOCAL coords: a bow tie and a gold lapel pin */
const Outfit = (j: Joints) => {
  const dx = j.sh[0] - j.hip[0], dy = j.sh[1] - j.hip[1], n = Math.hypot(dx, dy) || 1, d: V = [dx / n, dy / n], fw: V = [-d[1], d[0]];
  const at = (a: number, f: number): V => [j.sh[0] - d[0] * a + fw[0] * f, j.sh[1] - d[1] * a + fw[1] * f];
  const bt = at(-6, 9), pin = at(30, 7), l0 = at(-4, 12), l1 = at(54, 2);
  return (
    <g>
      <path d={`M${l0[0]} ${l0[1]} L${l1[0]} ${l1[1]}`} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      <path d={`M${bt[0]} ${bt[1]} l-9 -6 l0 12 Z M${bt[0]} ${bt[1]} l9 -6 l0 12 Z`} fill={INK} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={bt[0]} cy={bt[1]} r={3.2} fill={INK} />
      <circle cx={pin[0]} cy={pin[1]} r={5} fill={GOLD} stroke={INK} strokeWidth={1.6} />
      <circle cx={pin[0] - 1.5} cy={pin[1] - 1.6} r={1.6} fill="#fff6d8" />
    </g>
  );
};
/** the stack of folded cards in the far hand (LOCAL coords, drawn behind the body) */
const Stack = (j: Joints, n: number) => {
  if (n <= 0) return null;
  const [x, y] = j.wF;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => <rect key={i} x={x - 18 + i * 2} y={y - 22 - i * 3} width={76} height={40} rx={4} fill={i === n - 1 ? "#ffc84e" : "#c98d1e"} stroke={INK} strokeWidth={2} />)}
    </g>
  );
};

// ---------------------------------------------------------------- the cards
const Icon: React.FC<{ k: number; x: number; y: number; c: string }> = ({ k, x, y, c }) => (
  <g fill={c} stroke="none">
    <circle cx={x} cy={y} r={8} />
    {k === 0 && <path d={`M${x - 9} ${y - 2} Q${x - 8} ${y - 13} ${x} ${y - 13} Q${x + 8} ${y - 13} ${x + 9} ${y - 2} Z M${x + 6} ${y - 4} L${x + 19} ${y - 2} L${x + 17} ${y + 1} L${x + 6} ${y} Z`} />}
    {k === 1 && <path d={`M${x - 6} ${y - 6} Q${x - 20} ${y - 2} ${x - 15} ${y + 14} Q${x - 10} ${y + 4} ${x - 4} ${y - 1} Z`} />}
    {k === 2 && <path d={`M${x - 11} ${y + 7} Q${x} ${y + 13} ${x + 11} ${y + 7} L${x + 11} ${y + 12} Q${x} ${y + 18} ${x - 11} ${y + 12} Z M${x + 4} ${y + 12} l3 10 l5 -1 l-3 -10 Z`} />}
    {k === 3 && <path d={`M${x - 9} ${y - 1} Q${x - 8} ${y - 13} ${x} ${y - 13} Q${x + 8} ${y - 13} ${x + 9} ${y - 1} Z M${x - 10} ${y - 3} h20 v4 h-20 Z`} />}
    {k === 3 && <circle cx={x} cy={y - 16} r={4} />}
  </g>
);
/** a gold RESERVED card folded over a seat back: (x, y) = the centre of the fold */
const Card: React.FC<{ k: number; x: number; y: number; rot?: number; glint?: number; light?: number }> = ({ k, x, y, rot = 0, glint = -1, light = 0 }) => {
  const x0 = x - CW / 2, ink = "#1c1306";
  const fs = (s: string) => Math.min(31, 154 / (s.length * 0.68));
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x0 + 5} y={y + 8} width={CW} height={CH} rx={6} fill="#000" opacity={0.35} />
      <rect x={x0} y={y} width={CW} height={CH} rx={6} fill={mc("#f2b23a", "#ffd977", light)} stroke={INK} strokeWidth={2.5} />
      <rect x={x0} y={y + CH * 0.55} width={CW} height={CH * 0.45} rx={6} fill="#b5760f" opacity={0.18 * (1 - light)} />
      <rect x={x0 + 7} y={y + 9} width={CW - 14} height={CH - 16} rx={4} fill="none" stroke="#6b4508" strokeWidth={1.6} opacity={0.75} />
      <text x={x} y={y + 33} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={20} letterSpacing={2.6} fill={ink}>RESERVED</text>
      <line x1={x0 + 22} y1={y + 43} x2={x0 + CW - 22} y2={y + 43} stroke={ink} strokeWidth={2} />
      <text x={x} y={y + 76} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={fs(LINES[k][0])} fill={ink}>{LINES[k][0]}</text>
      <text x={x} y={y + 107} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={fs(LINES[k][1])} fill={ink}>{LINES[k][1]}</text>
      <Icon k={k} x={x} y={y + 132} c="#4a300a" />
      {glint >= 0 && glint <= 1 && (
        <g>
          <defs><clipPath id={`s6clip${k}`}><rect x={x0} y={y} width={CW} height={CH} rx={6} /></clipPath></defs>
          <g clipPath={`url(#s6clip${k})`} style={{ mixBlendMode: "screen" }}>
            <path d={`M${x0 - 60 + glint * (CW + 160)} ${y - 10} l40 0 l-70 ${CH + 20} l-40 0 Z`} fill="#fff6d0" opacity={0.75} />
          </g>
        </g>
      )}
      {/* the fold over the top of the seat back */}
      <rect x={x0 - 2} y={y - 8} width={CW + 4} height={11} rx={5} fill={mc("#d99a26", "#ffe08a", light)} stroke={INK} strokeWidth={2} />
    </g>
  );
};

// ---------------------------------------------------------------- the house
const LAMPS = [60, 330, 600, 870, 1140];
const BackWall: React.FC<{ t: number; L: number }> = ({ t, L }) => (
  <g>
    <rect x={-1500} y={-400} width={4200} height={2000} fill={mc("#0a0706", "#2a1608", L)} />
    {/* balcony seats + rail */}
    {Array.from({ length: 50 }, (_, i) => { const x = -900 + i * 70; return <rect key={i} x={x - 26} y={846} width={52} height={40} rx={10} fill={mc("#1a0a08", "#5a2414", L)} />; })}
    <path d="M-1500 892 Q560 852 2600 892 L2600 944 Q560 904 -1500 944 Z" fill={mc("#1b100a", "#6a3a18", L)} stroke={INK} strokeWidth={2} />
    <path d="M-1500 892 Q560 852 2600 892" fill="none" stroke={mc("#4a3220", "#ffd27a", L)} strokeWidth={3} />
    {/* under-balcony: doors */}
    <rect x={-1500} y={944} width={4200} height={140} fill={mc("#050404", "#1c0e06", L)} />
    {[-300, 200, 920, 1420].map((x) => <rect key={x} x={x - 22} y={972} width={44} height={60} fill={mc("#140c08", "#3a2010", L)} stroke={mc("#2a1a10", "#8a5a26", L)} strokeWidth={2} />)}
    {/* wall sconces, warm and dim */}
    {[-60, 1180].map((x) => <g key={x}><Glow at={[x, 1010]} r={110} color="#ffb060" a={0.5} /><rect x={x - 7} y={1000} width={14} height={20} rx={4} fill="#ffd9a0" /></g>)}
    {/* the front-of-house stage lights on the balcony rail: dark until the flare */}
    {LAMPS.map((lx, i) => {
      const ly = 928, on = L * (0.85 + 0.15 * Math.sin(t * 0.7 + i));
      return (
        <g key={lx}>
          <rect x={lx - 16} y={ly - 6} width={32} height={26} rx={5} fill="#141010" stroke={INK} strokeWidth={2} />
          <circle cx={lx} cy={ly + 14} r={9} fill={mc("#3a2a1c", "#fff6d8", L)} />
          {on > 0 && <Glow at={[lx, ly + 14]} r={320} color={GOLD} a={0.95 * on} />}
        </g>
      );
    })}
  </g>
);
/** a row of seats behind the front row; k = 1 (nearest) .. 9 */
const BackRow: React.FC<{ k: number; L: number }> = ({ k, L }) => {
  const d = Math.pow(0.86, k), w = SP * d, top = TOPY - 52 * k + 1.6 * k * k;
  const f = lerp(0.62, 0.2, (k - 1) / 8), back = shade(mc("#6a2620", "#b4502c", L * 0.8), f), rim = shade(mc("#8a5a3a", "#ffc870", L), f * 1.2);
  const out: React.ReactNode[] = [];
  for (let i = -16; i <= 22; i++) {
    const x = 560 + (i + (k % 2) * 0.5) * w;
    out.push(
      <g key={i}>
        <rect x={x - 0.44 * w} y={top} width={0.88 * w} height={1.3 * w} rx={0.2 * w} fill={back} stroke={INK} strokeWidth={Math.max(1, 2.4 * d)} />
        <path d={`M${x - 0.3 * w} ${top + 0.05 * w} Q${x} ${top - 0.02 * w} ${x + 0.3 * w} ${top + 0.05 * w}`} fill="none" stroke={rim} strokeWidth={Math.max(1, 3 * d)} strokeLinecap="round" />
      </g>,
    );
  }
  return <g>{out}</g>;
};
/** one front-row seat (front view, seat down) */
const Seat: React.FC<{ x: number; n: number; L: number }> = ({ x, n, L }) => {
  const top = TOPY, bw = 176, cush = 1494;
  return (
    <g>
      <rect x={x - bw / 2} y={top} width={bw} height={cush - top + 18} rx={42} fill="url(#s6vel)" stroke={INK} strokeWidth={3} />
      <rect x={x - bw / 2 + 18} y={top + 22} width={bw - 36} height={cush - top - 26} rx={30} fill="none" stroke="#2a0c09" strokeWidth={2.5} opacity={0.55} />
      {[-30, 0, 30].map((dx) => <line key={dx} x1={x + dx} y1={top + 30} x2={x + dx} y2={cush - 6} stroke="#2a0c09" strokeWidth={2} opacity={0.35} />)}
      <path d={`M${x - 66} ${top + 7} Q${x} ${top - 3} ${x + 66} ${top + 7}`} fill="none" stroke={mc("#b0703e", "#ffd77a", L)} strokeWidth={3 + 3 * L} strokeLinecap="round" opacity={0.85} />
      {/* the seat cushion (down): its front roll, and the dark under-seat */}
      <rect x={x - 80} y={cush + 52} width={160} height={SFY - cush - 52} fill="#0b0605" />
      <rect x={x - 84} y={cush - 10} width={168} height={22} rx={10} fill={mc("#6a2a22", "#a24a2c", L)} stroke={INK} strokeWidth={2.5} />
      <rect x={x - 86} y={cush + 8} width={172} height={46} rx={18} fill="url(#s6velD)" stroke={INK} strokeWidth={3} />
      <path d={`M${x - 70} ${cush + 14} L${x + 70} ${cush + 14}`} stroke={mc("#9a5238", "#e8a060", L)} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
      {/* brass seat number */}
      <rect x={x - 17} y={cush + 24} width={34} height={17} rx={4} fill="#a07a34" stroke={INK} strokeWidth={1.5} />
      <text x={x} y={cush + 37} textAnchor="middle" fontFamily={BLACK} fontWeight={900} fontSize={12} fill="#2a1a06">A{n}</text>
    </g>
  );
};
const Armrest: React.FC<{ x: number; L: number }> = ({ x, L }) => (
  <g>
    <rect x={x - 11} y={1430} width={22} height={SFY - 1430} fill="#1c120d" stroke={INK} strokeWidth={2.5} />
    <rect x={x - 17} y={1412} width={34} height={26} rx={11} fill={mc("#3e2416", "#7a4a26", L)} stroke={INK} strokeWidth={2.5} />
    <path d={`M${x - 10} 1417 L${x + 10} 1417`} stroke={mc("#a06a3c", "#ffd07a", L)} strokeWidth={2.5} strokeLinecap="round" />
  </g>
);
const FrontRow: React.FC<{ L: number }> = ({ L }) => {
  const seats: React.ReactNode[] = [];
  for (let i = -6; i <= 9; i++) seats.push(<Seat key={`s${i}`} x={360 + i * SP} n={9 + i} L={L} />);
  for (let i = -6; i <= 10; i++) seats.push(<Armrest key={`a${i}`} x={360 + i * SP - SP / 2} L={L} />);
  return <g>{seats}</g>;
};
const Carpet: React.FC = () => (
  <g>
    <rect x={-1500} y={SFY - 6} width={4200} height={600} fill="#1e0b09" />
    <rect x={-1500} y={SFY - 6} width={4200} height={26} fill="#000" opacity={0.45} />
    {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${-1400 + i * 140} ${SFY + 40 + (i % 3) * 30} l30 -10 l30 10 l-30 10 Z`} fill="none" stroke="#3a1712" strokeWidth={2} opacity={0.6} />)}
  </g>
);
/** the near stage edge: boards + the dark hoods of the edge lights */
const StageLip: React.FC<{ t: number; L: number }> = ({ t, L }) => {
  const y0 = 1846;
  return (
    <g>
      <rect x={-1500} y={y0} width={4200} height={600} fill={mc("#17100b", "#3a2412", L)} />
      {Array.from({ length: 40 }, (_, i) => { const xb = -1500 + i * 110; return <line key={i} x1={xb} y1={y0} x2={560 + (xb - 560) * 1.5} y2={y0 + 400} stroke="#0b0705" strokeWidth={2.5} />; })}
      <line x1={-1500} y1={y0} x2={2700} y2={y0} stroke={mc("#5a3c24", "#ffcf72", L)} strokeWidth={4} />
      {[-230, 60, 350, 640, 930, 1220].map((x, i) => (
        <g key={x}>
          <Glow at={[x, y0 + 6]} r={90 + 260 * L} color={L > 0 ? GOLD : "#ff9a4a"} a={0.35 + 0.6 * L * (0.9 + 0.1 * Math.sin(t + i))} />
          <path d={`M${x - 48} ${y0 + 46} L${x - 48} ${y0 + 16} Q${x} ${y0 - 6} ${x + 48} ${y0 + 16} L${x + 48} ${y0 + 46} Z`} fill="#120c09" stroke={INK} strokeWidth={2.5} />
          <path d={`M${x - 40} ${y0 + 15} Q${x} ${y0 - 2} ${x + 40} ${y0 + 15}`} fill="none" stroke={mc("#6a4a30", "#fff0b0", L)} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};
/** gold beams from the balcony-rail lights toward the stage (drawn in the back layer, behind the seats) */
const Beams: React.FC<{ t: number; L: number }> = ({ t, L }) => {
  if (L <= 0) return null;
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={L}>
      <defs>
        <linearGradient id="s6beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6a0" stopOpacity={0.6} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></linearGradient>
      </defs>
      {LAMPS.map((x, i) => {
        const sw = Math.sin(t * 0.05 + i * 1.7) * 30, spread = 120 + i * 8;
        return <path key={x} d={`M${x - 6} 942 L${x + 6} 942 L${x + (560 - x) * 0.35 + spread + sw} 1900 L${x + (560 - x) * 0.35 - spread + sw} 1900 Z`} fill="url(#s6beam)" />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the scene
export const Scene6: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t), L = flareAt(t), sh = shake(t, FLARE, 9, 16);
  const y = youAt(t), wj = worldJ(y);
  // the held card swings against the hand's motion
  const vx = wj.wN[0] - worldJ(youAt(t - 1)).wN[0];
  const heldRot = clamp(-vx * 0.35, -8, 8);
  const settle = (k: number) => { const d = t - T[k]; return d < 0 ? 0 : 4 * Math.sin(d * 0.8) * Math.exp(-d / 6); };
  const nPlaced = T.filter((x) => t >= x).length;
  const tagOp = 1 - clamp((t - 72) / 5);
  const whipU = clamp((t - WHIP) / 6), blur = whipU > 0 ? 6 + 46 * ease.in(whipU) : 0;
  const velTop = mc("#7a2c24", "#c4602f", L), velMid = mc("#55201a", "#8a3a22", L), velBot = mc("#2a0d0a", "#4a1a10", L);
  const pop = 1 + 0.2 * Math.max(0, ...T.map((x) => (t >= x && t < x + 8 ? Math.sin(((t - x) / 8) * Math.PI) : 0)));
  return (
    <g>
      <defs>
        <linearGradient id="s6vel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={velTop} /><stop offset="0.5" stopColor={velMid} /><stop offset="1" stopColor={velBot} /></linearGradient>
        <linearGradient id="s6velD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mc("#5a221b", "#9a4428", L)} /><stop offset="1" stopColor="#1e0907" /></linearGradient>
        <filter id="s6whip" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter>
      </defs>
      <g filter={whipU > 0 ? "url(#s6whip)" : undefined}>
        <g transform={layer(c, 0.3, sh)}><BackWall t={t} L={L} /></g>
        {[9, 8, 7, 6, 5, 4, 3, 2, 1].map((k) => <g key={k} transform={layer(c, Math.pow(0.86, k) * 0.9 + 0.1, sh)}><BackRow k={k} L={L} /></g>)}
        <g transform={layer(c, 0.45, sh)}><Beams t={t} L={L} /></g>
        <g transform={layer(c, 1, sh)}>
          {/* a dim warm work light over the front row */}
          <Glow at={[600, 1260]} r={760} color="#ff9a50" a={0.16 + 0.2 * L} />
          <Carpet />
          <FrontRow L={L} />
          {X.map((x, k) => t >= T[k] && <Card key={k} k={k} x={x} y={TOPY} rot={settle(k)} light={k === 3 ? L : L * 0.5} glint={k === 3 ? (t - 130) / 10 : -1} />)}
          {/* the card in hand hangs from the fingers: drawn under the body so the hand grips its fold */}
          {y.held && <Card k={y.kc} x={wj.wN[0] + 10} y={wj.wN[1] - 2} rot={heldRot} />}
          <Hero x={y.x} y={FY} s={S} pose={y.pose} flip={y.flip} look={YOU_LOOK} shadow={0.5} behind={(j) => Stack(j, y.stack)} hold={Outfit} />
          {/* motes drifting in the warm light */}
          <g opacity={0.5 + 0.5 * L}>
            {Array.from({ length: 26 }, (_, i) => {
              const px = 120 + rnd(i * 3.1) * 980, py = 1000 + ((((rnd(i * 7.7) * 700 - t * (0.3 + rnd(i) * 0.4)) % 700) + 700) % 700);
              return <circle key={i} cx={px + Math.sin(t * 0.04 + i) * 8} cy={py} r={1.5 + rnd(i * 5.3) * 2} fill={L > 0 ? "#ffe2a0" : "#e8c8a0"} opacity={0.35 * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.05 + i)))} />;
            })}
          </g>
        </g>
        <g transform={layer(c, 1.25, sh)}><StageLip t={t} L={L} /></g>
      </g>
      {/* gold flare wash + lens ghosts (screen space) */}
      {L > 0 && (
        <g>
          <Glow at={[540, 760]} r={900} color={GOLD} a={0.35 * L} />
          {[[300, 840, 60], [720, 1260, 34], [880, 1520, 90]].map(([x, yy, r], i) => <circle key={i} cx={x} cy={yy} r={r} fill={GOLD} opacity={0.1 * L} style={{ mixBlendMode: "screen" }} />)}
        </g>
      )}
      {/* whip streaks */}
      {whipU > 0 && Array.from({ length: 18 }, (_, k) => (
        <rect key={k} x={-200 + rnd(k * 1.3) * 900 - whipU * 600} y={660 + rnd(k * 2.9) * 1260} width={300 + rnd(k * 4.1) * 700} height={3 + rnd(k) * 4} fill={k % 3 ? "#fff" : GOLD} opacity={0.5 * whipU} />
      ))}
      {/* labels */}
      {tagOp > 0 && <YouTag x={wj.head[0]} y={wj.head[1] - 62} size={46} op={tagOp} />}
      {t >= T[0] && <Count x={540} y={760} label="SEATS" value={`${nPlaced}`} k={pop} op={1 - clamp((t - FLIP) / 6)} c={nPlaced >= 4 ? GOLD : "#f2f2f2"} />}
    </g>
  );
};
