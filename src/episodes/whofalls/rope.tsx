// WHO FALLS FIRST?  ROPE (agent ROPE). World coords. Pure function of t.
// The rope runs: left tail (lying on the left pillar) -> left holders (back -> front) -> across the chasm -> right holders
// (front -> back) -> right tail lying on the right pillar. It bends round the rock lips instead of cutting through rock.
// Geometry comes ONLY from gripsAt(t) (the casts' hand points) + the contract in tl.ts. Jerk waves come from scripted beats plus
// releases detected by probing gripsAt at earlier frames (still pure).
import React from "react";
import { V } from "../../kit/core";
import { gripsAt, Grip } from "./cast";
import { BLOOD, B, FLAG_X, LEFT_EDGE, LIP, LOOP_AT, RED, RIGHT_EDGE, TEAM, TOP_Y, Who, loopT, ropeShift, sm } from "./tl";

type GripsFn = (t: number) => Grip[];

// ---------------------------------------------------------------- look
const R = 4.6;                    // rope radius (9.2 px thick)
const G = TOP_Y - R + 0.5;        // y of a rope lying on a pillar top
const RR = 9;                     // rounding radius of the rock lip the rope bends over
const C_OUT = "#140f0a", C_BASE = "#bba27a", C_DARK = "#6f5839", C_HI = "#f0e4c8", C_STRAND = "#5a4630";

// ---------------------------------------------------------------- helpers
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const len = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const nrm = (a: V, b: V): V => { const l = len(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const f1 = (n: number) => n.toFixed(1);
const ptsD = (ps: V[]) => ps.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("");
/** the left rock edge: the lip sticks out to LIP.x1 until it breaks (LIP.break), then the edge is the broken face from LIP.x0 */
const edgeL = (tt: number) => (tt < LIP.break ? LIP.x1 : LIP.x0);
const edgeR = () => RIGHT_EDGE;
// the inner walls as world.tsx draws them (lip face / break line, then the slightly widening chasm walls)
const LIP_FACE: V[] = [[LIP.x1, TOP_Y], [LIP.x1 + 3, 1006], [LIP.x1 - 2, 1017], [569, 1032], [564, 1047], [561, 1062], [556, 1077]];
const BREAK_FACE: V[] = [[LIP.x0, TOP_Y], [509, 1013], [517, 1022], [521, 1038], [532, 1049], [541, 1064], [556, 1077]];
const R_FACE: V[] = [[RIGHT_EDGE, TOP_Y], [1037, 1007], [1043, 1019], [1040, 1033], [1043, 1040]];
const interpY = (pl: V[], y: number) => {
  for (let i = 1; i < pl.length; i++) if (y <= pl[i][1]) { const [a, b] = [pl[i - 1], pl[i]]; return a[0] + (b[0] - a[0]) * ((y - a[1]) / (b[1] - a[1] || 1)); }
  return pl[pl.length - 1][0];
};
const wallL = (y: number, tt: number) => (y > 1077 ? 556 - 0.018 * (y - 1077) : interpY(tt < LIP.break ? LIP_FACE : BREAK_FACE, y));
const wallR = (y: number) => (y > 1040 ? 1043 + 0.018 * (y - 1040) : interpY(R_FACE, y));
/** a quadratic Bezier, interior points only */
const bez = (a: V, c: V, b: V, n: number): V[] => {
  const out: V[] = [];
  for (let i = 1; i < n; i++) { const u = i / n, v = 1 - u; out.push([v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]); }
  return out;
};

/** valid holding grips (the casts decide; hands far down the chasm are ignored as a safety net) */
const holders = (gf: GripsFn, t: number) =>
  gf(t).filter((g) => g.holding && g.hands.length > 0 && g.hands.every((h) => Number.isFinite(h[0]) && Number.isFinite(h[1]) && h[1] < 1680));
const meanX = (g: Grip) => g.hands.reduce((s, h) => s + h[0], 0) / g.hands.length;

// ---------------------------------------------------------------- events (jerks / releases)
type Ev = { te: number; who?: Who; p?: V; A: number };
type Rel = Ev & { team: "left" | "right" };
const SCRIPTED: Ev[] = [
  { te: -4, A: 11 },                                  // the new rope jerked taut at the end of the loop pre-roll (from LOOP_AT)
  { te: 30, who: "talent", A: 14 },                   // TALENT's big opening yanks ("TOO EASY.")
  { te: 60, who: "talent", A: 14 },
  { te: 90, who: "talent", A: 14 },
  { te: 120, who: "motivation", A: 6 },               // LET'S GO burst
  { te: 665, who: "talent", A: 16 },                  // TALENT's show-off one-handed yank "WATCH THIS."
  { te: 686, who: "discipline", A: 18 },              // the lip breaks (680): he drops and the rope snaps taut on his weight
  { te: B.stomp, who: "motivation", A: 22 },          // the stomp / grab on the drop (810)
  { te: 828, who: "talent", A: 22 },                  // STRUGGLE heaves: right (big snap)
  { te: 842, who: "motivation", A: 16 },              //   left
  { te: 852, who: "talent", A: 17 },                  //   right
  { te: 864, who: "motivation", A: 19 },              //   left, final
];
/** releases: who held at an earlier frame but not now (probe back 40 frames, step 2, refined to the exact frame) */
const releasesAt = (gf: GripsFn, t: number): Rel[] => {
  const now = new Set(holders(gf, t).map((g) => g.who));
  const out: Rel[] = [];
  const found = new Set<Who>();
  const sameSeg = (a: number) => (t >= LOOP_AT) === (a >= LOOP_AT);
  for (let k = 2; k <= 40; k += 2) {
    const tp = t - k;
    if (!sameSeg(tp)) break;
    for (const g of holders(gf, tp)) {
      if (now.has(g.who) || found.has(g.who)) continue;
      found.add(g.who);
      const h1 = holders(gf, tp + 1).find((x) => x.who === g.who); // exact release frame
      out.push({ te: loopT(h1 ? tp + 2 : tp + 1), p: (h1 ?? g).hands[0], A: 9, team: TEAM[g.who] });
    }
  }
  return out;
};

// ---------------------------------------------------------------- the path
type Seg = "free" | "ground" | "arc" | "hang";
type Node = { p: V; seg: Seg; pin?: boolean; span?: boolean; sagK?: number; tailL?: boolean };

/** rounded-corner arc round a rock lip. side L: rock at x<=ex, y>=TOP (traversed top -> chasm). side R: rock at x>=ex (chasm -> top). */
const arcNodes = (prev: V, next: V, side: "L" | "R", ex: number): V[] => {
  const corner: V = [ex, TOP_Y];
  const ang = (d: V) => Math.atan2(-d[0], d[1]); // left-hand normal n = (dy, -dx)
  let a1 = ang(nrm(prev, corner)), a2 = ang(nrm(corner, next));
  const c: V = side === "L" ? [ex - RR, TOP_Y + RR] : [ex + RR, TOP_Y + RR];
  if (side === "L") { a1 = clamp(a1, -Math.PI / 2, 0); a2 = clamp(a2, -Math.PI / 2, 0); }
  else {
    const fix = (a: number) => (a > 0 ? a - 2 * Math.PI : a);
    a1 = clamp(fix(a1), -Math.PI, -Math.PI / 2); a2 = clamp(fix(a2), -Math.PI, -Math.PI / 2);
  }
  if (a2 - a1 < 0.04) return [];
  const n = Math.max(2, Math.ceil((a2 - a1) / 0.3));
  const out: V[] = [];
  for (let i = 0; i <= n; i++) { const a = a1 + (a2 - a1) * (i / n); out.push([c[0] + (RR + R) * Math.cos(a), c[1] + (RR + R) * Math.sin(a)]); }
  return out;
};
/** insert lip arcs wherever a free segment would cut through rock */
const withCorners = (ns: Node[], tt: number): Node[] => {
  const eL = edgeL(tt), eR = edgeR();
  const out: Node[] = [];
  for (let i = 0; i < ns.length; i++) {
    const a = ns[i];
    out.push(a);
    const b = ns[i + 1];
    if (!b || (a.seg !== "free" && a.seg !== "hang")) continue;
    const A = a.p, Bp = b.p;
    let side: "L" | "R" | null = null;
    if (A[0] <= eL + 3 && A[1] <= TOP_Y + 2) {
      if (Bp[0] > eL) { const y = A[1] + (Bp[1] - A[1]) * (eL - A[0]) / (Bp[0] - A[0]); if (y > TOP_Y - R - 1) side = "L"; }
      else if (Bp[1] > TOP_Y + 4) side = "L";
    }
    if (!side && Bp[0] >= eR - 3 && Bp[1] <= TOP_Y + 2) {
      if (A[0] < eR) { const y = Bp[1] + (A[1] - Bp[1]) * (Bp[0] - eR) / (Bp[0] - A[0]); if (y > TOP_Y - R - 1) side = "R"; }
      else if (A[1] > TOP_Y + 4) side = "R";
    }
    if (!side) continue;
    const arc = arcNodes(A, Bp, side, side === "L" ? eL : eR);
    out.push(...arc.map((p, j): Node => ({ p, seg: j < arc.length - 1 ? "arc" : a.seg, span: a.span, sagK: a.sagK })));
  }
  return out;
};

const TAIL_L0 = -10, TAIL_R0 = 1630;
/** where the left tail's end lies (x): rides the rope; during the tail slide (692-810) it snakes to x 420 by 810 */
const tailEndL = (tt: number) => {
  const sh = ropeShift(tt);
  if (tt < 692) return TAIL_L0 + sh;
  const e0 = TAIL_L0 + ropeShift(692);
  if (tt < 810) return e0 + (420 - e0) * Math.pow((tt - 692) / 118, 1.55);
  return 420 + (sh - ropeShift(810));
};
/** the STRUGGLE (816-872): the rope is bar-straight and trembles hard */
const strainAt = (tt: number) => sm(813, 818, tt) * (1 - sm(870, 877, tt));
/** slackness 0..1 (the new rope thrown across in the pre-roll; the instant DISCIPLINE drops) */
const slackAt = (tt: number) => (tt < -6 ? 1 - sm(-14, -6, tt) : 0) + 0.45 * (sm(680, 684, tt) - sm(685, 691, tt));

type Built = { nodes: Node[]; hang: boolean; leftHands: V[]; rightHands: V[]; looped: V[]; byWho: Map<Who, V[]> };

const build = (gf: GripsFn, t: number, tt: number, rel: Rel[]): Built | null => {
  const hs = holders(gf, t);
  const L = hs.filter((g) => TEAM[g.who] === "left").sort((a, b) => meanX(a) - meanX(b));
  const Rt = hs.filter((g) => TEAM[g.who] === "right").sort((a, b) => meanX(a) - meanX(b));
  if (!L.length && !Rt.length) return null;
  const eL = edgeL(tt), eR = edgeR();
  const kFree = 0.012 + 0.17 * slackAt(tt) - 0.009 * strainAt(tt);
  const ns: Node[] = [];
  const byWho = new Map<Who, V[]>();
  const looped: V[] = [];
  const handsOf = (g: Grip) => [...g.hands].sort((a, b) => a[0] - b[0]);

  // ---- left tail
  const tE = tailEndL(tt);
  if (L.length) {
    const H = handsOf(L[0])[0];
    if (H[1] > TOP_Y - 18 && H[0] > eL - 30) {
      // the back-most left holder is below the lip (DISCIPLINE hanging): tail runs up over the lip and lies on the pillar
      const gx = eL - 14, e = Math.min(tE, gx - 24);
      ns.push({ p: [e, G], seg: "ground", tailL: true }, { p: [gx, G], seg: "free", sagK: 0.004 });
    } else {
      const drop = clamp(0.55 * (G - H[1]), 16, 85);
      const gx = H[0] - drop, e = Math.min(tE, H[0] - 14);
      if (e < gx - 6) {
        // lies on the rock, then curls up into the back hand (tangent to the ground, nearly vertical under the hand)
        ns.push({ p: [e, G], seg: "ground", tailL: true }, { p: [gx, G], seg: "arc" });
        for (const p of bez([gx, G], [H[0] - drop * 0.12, G - 3], H, 7)) ns.push({ p, seg: "arc" });
      } else ns.push({ p: [Math.min(e, H[0] - 8), Math.min(G, H[1] + 34)], seg: "free", sagK: 0.1, tailL: true });
    }
  } else {
    ns.push({ p: [Math.min(tE, eL - 40), G], seg: "ground", tailL: true }, { p: [eL - 14, G], seg: "free", sagK: kFree, span: true });
  }
  // ---- left holders (back -> front)
  const leftHands: V[] = [];
  L.forEach((g, gi) => {
    const hh = handsOf(g);
    byWho.set(g.who, hh);
    hh.forEach((h, hi) => {
      const last = gi === L.length - 1 && hi === hh.length - 1;
      ns.push({ p: h, seg: "free", pin: true, sagK: last ? kFree : 0.012, span: last && Rt.length > 0 });
      leftHands.push(h);
      if (g.looped) looped.push(h);
    });
  });
  // ---- right holders (front -> back)
  const rightHands: V[] = [];
  Rt.forEach((g) => {
    const hh = handsOf(g);
    byWho.set(g.who, hh);
    hh.forEach((h) => { ns.push({ p: h, seg: "free", pin: true, sagK: 0.012 }); rightHands.push(h); if (g.looped) looped.push(h); });
  });
  let hang = false;
  if (Rt.length) {
    // ---- right tail
    const H = rightHands[rightHands.length - 1];
    const lastI = ns.length - 1;
    if (H[1] > TOP_Y - 18 && H[0] < eR + 30) {
      // the back-most right holder is in the chasm (dragged off): the tail follows him over the right lip
      const c: V = [eR, TOP_Y];
      const rem = 280 - len(H, c);
      ns[lastI].sagK = 0.02;
      if (rem > 0) ns.push({ p: [eR + 14, G], seg: "ground" }, { p: [eR + 14 + rem, G], seg: "ground" });
      else { const u = 280 / len(H, c); ns.push({ p: [H[0] + (c[0] - H[0]) * u, H[1] + (c[1] - H[1]) * u + 20], seg: "ground" }); }
    } else {
      const drop = clamp(0.55 * (G - H[1]), 16, 85);
      const gx = H[0] + drop;
      const e = clamp(TAIL_R0 + ropeShift(tt), H[0] + 14, H[0] + 280);
      if (e > gx + 6) {
        ns[lastI].seg = "arc";
        for (const p of bez(H, [H[0] + drop * 0.12, G - 3], [gx, G], 7)) ns.push({ p, seg: "arc" });
        ns.push({ p: [gx, G], seg: "ground" }, { p: [e, G], seg: "ground" });
      } else ns.push({ p: [Math.max(e, H[0] + 8), Math.min(G, H[1] + 34)], seg: "ground" });
    }
  } else {
    // ---- nobody on the right: the free end hangs down the left wall and swings after the last release
    hang = true;
    const last = ns[ns.length - 1];
    last.sagK = 0.03; last.span = true;
    const lipBelow: V = [wallL(TOP_Y + 18, tt) + R + 1, TOP_Y + 18];
    ns.push({ p: lipBelow, seg: "hang", span: true });
    const rr = rel.filter((e) => e.team === "right").sort((a, b) => b.te - a.te)[0];
    const k = rr ? tt - rr.te : 99;
    const th = 0.5 * Math.exp(-k / 15) * Math.abs(Math.cos(k * 0.2)) + 0.025 + 0.015 * Math.sin(tt * 0.11);
    const hangLen = clamp(380 + 3 * (ropeShift(tt) + 60), 260, 760);
    let p: V = lipBelow;
    for (let s = 14; s <= hangLen; s += 14) {
      const u = s / hangLen;
      const phi = th * Math.pow(u, 0.8) + 0.04 * Math.sin(s * 0.018 - tt * 0.25) * u;
      const ny = p[1] + 14 * Math.cos(phi);
      p = [Math.max(wallL(ny, tt) + R + 1, p[0] + 14 * Math.sin(phi)), ny];
      ns.push({ p, seg: "hang", span: true });
    }
  }
  return { nodes: withCorners(ns, tt), hang, leftHands, rightHands, looped, byWho };
};

type S = { p: V; s: number; mask: number; span: boolean; pin: boolean; ground: boolean };
/** densify the nodes into samples (~5 px), with sag on free segments */
const densify = (ns: Node[]): S[] => {
  const out: S[] = [];
  let s = 0;
  for (let i = 0; i < ns.length; i++) {
    const a = ns[i], b = ns[i + 1];
    if (!b) { out.push({ p: a.p, s, mask: 0, span: !!a.span, pin: true, ground: false }); break; }
    const l = len(a.p, b.p);
    const n = Math.max(1, Math.ceil(l / 5));
    const free = a.seg === "free";
    const sag = free ? l * (a.sagK ?? 0.012) : 0;
    for (let j = 0; j < n; j++) {
      const u = j / n;
      out.push({
        p: [a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u + sag * 4 * u * (1 - u)],
        s: s + l * u, mask: free ? Math.min(1, 6 * u * (1 - u)) : a.seg === "hang" ? 0.5 : 0,
        span: !!a.span, pin: (j === 0 && !!a.pin) || i === 0 && j === 0, ground: a.seg === "ground",
      });
    }
    s += l;
  }
  return out;
};

const RopeBody: React.FC<{ pts: V[]; ss: number[] }> = ({ pts, ss }) => {
  if (pts.length < 2) return null;
  const tan: V[] = pts.map((_, i) => nrm(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]));
  const off = (k: number) => pts.map((p, i): V => [p[0] - tan[i][1] * k, p[1] + tan[i][0] * k]);
  const d = ptsD(pts);
  // twisted strands: a diagonal mark every 6.5 px of rope + a short lit edge on each strand
  let marks = "", lights = "";
  const total = ss[ss.length - 1];
  let j = 0;
  for (let s = 3; s < total - 2; s += 6.5) {
    while (j < ss.length - 2 && ss[j + 1] < s) j++;
    const u = clamp((s - ss[j]) / Math.max(0.001, ss[j + 1] - ss[j]), 0, 1);
    const p: V = [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u];
    const T = tan[j], N: V = [-T[1], T[0]];
    marks += `M${f1(p[0] - N[0] * 3.9 - T[0] * 2.4)} ${f1(p[1] - N[1] * 3.9 - T[1] * 2.4)}L${f1(p[0] + N[0] * 3.9 + T[0] * 2.4)} ${f1(p[1] + N[1] * 3.9 + T[1] * 2.4)}`;
    const q: V = [p[0] + T[0] * 2.6, p[1] + T[1] * 2.6];
    lights += `M${f1(q[0] - N[0] * 3.4 - T[0] * 1.6)} ${f1(q[1] - N[1] * 3.4 - T[1] * 1.6)}L${f1(q[0] - N[0] * 0.6 + T[0] * 0.3)} ${f1(q[1] - N[1] * 0.6 + T[1] * 0.3)}`;
  }
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke={C_OUT} strokeWidth={R * 2 + 2.6} />
      <path d={d} stroke={C_BASE} strokeWidth={R * 2} />
      <path d={ptsD(off(2.5))} stroke={C_DARK} strokeWidth={3.6} opacity={0.9} />
      <path d={marks} stroke={C_STRAND} strokeWidth={1.5} opacity={0.85} />
      <path d={lights} stroke={C_HI} strokeWidth={1.1} opacity={0.6} />
      <path d={ptsD(off(-2.6))} stroke={C_HI} strokeWidth={1.3} opacity={0.45} />
    </g>
  );
};

const subPath = (pts: V[], ss: number[], a: number, b: number): V[] => pts.filter((_, i) => ss[i] >= a && ss[i] <= b);
const nearestI = (pts: V[], p: V) => {
  let bi = 0, bd = 1e9;
  for (let i = 0; i < pts.length; i++) { const d = (pts[i][0] - p[0]) ** 2 + (pts[i][1] - p[1]) ** 2; if (d < bd) { bd = d; bi = i; } }
  return bi;
};

// ---------------------------------------------------------------- the flag (tied at the rope centre)
const Flag: React.FC<{ p: V; ang: number; tt: number }> = ({ p, ang, tt }) => {
  const L = 72, w0 = 10.5, w1 = 7;
  const fl = (y: number) => Math.sin(tt * 0.42 + y * 0.09) * (y / L) * 4.5;
  const side = (sgn: number) => {
    const pts: V[] = [];
    for (let i = 0; i <= 6; i++) { const y = (L * i) / 6; pts.push([sgn * (w0 + (w1 - w0) * (i / 6)) + fl(y), y]); }
    return pts;
  };
  const body = [...side(-1), [fl(L - 12), L - 13] as V, ...side(1).reverse()]; // V-cut end
  return (
    <g transform={`translate(${f1(p[0])} ${f1(p[1])}) rotate(${((ang * 180) / Math.PI).toFixed(2)})`}>
      <ellipse cx={0} cy={L * 0.45} rx={26} ry={44} fill={RED} opacity={0.18} filter="url(#wfr-glow)" />
      <path d={ptsD(body) + "Z"} fill={RED} stroke="#5a0b08" strokeWidth={1.4} strokeLinejoin="round" />
      <path d={ptsD([[fl(4) - 2.5, 6], [fl(L * 0.5) - 2, L * 0.5], [fl(L - 16) - 1.5, L - 16]])} stroke="#a9150f" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.85} />
      <path d={ptsD([[fl(4) + 4.5, 6], [fl(L * 0.45) + 4, L * 0.45]])} stroke="#ff8a7f" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
      <ellipse cx={0} cy={-1} rx={7.5} ry={7} fill="#c81f17" stroke="#4a0906" strokeWidth={1.4} />
      <path d="M-5 -3 L5 2" stroke="#ff6b60" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- exports
export const RopeDefs: React.FC = () => (
  <defs>
    <filter id="wfr-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation={10} /></filter>
  </defs>
);

/** the rope through every holder's hands, sag over the chasm, the loose tails, the red flag at the centre, blood smears.
 *  `grips` overrides gripsAt (test compositions only). */
export const Rope: React.FC<{ t: number; grips?: GripsFn }> = ({ t, grips = gripsAt }) => {
  const tt = loopT(t);
  const rel = releasesAt(grips, t);
  const bt = build(grips, t, tt, rel);
  if (!bt) return null;
  const S0 = densify(bt.nodes);
  let pts: V[] = S0.map((x) => [x.p[0], x.p[1]] as V);
  for (let pass = 0; pass < 2; pass++) {
    pts = pts.map((p, i) => {
      if (i === 0 || i === pts.length - 1 || S0[i].pin) return p;
      const a = pts[i - 1], b = pts[i + 1];
      return [0.25 * a[0] + 0.5 * p[0] + 0.25 * b[0], 0.25 * a[1] + 0.5 * p[1] + 0.25 * b[1]] as V;
    });
  }
  const ss = S0.map((x) => x.s);
  const tanAt = (i: number) => nrm(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]);

  // ---- tension vibration + jerk waves (perpendicular, masked to the free spans: hands hold the rope still)
  const both = bt.leftHands.length > 0 && bt.rightHands.length > 0;
  const vib = both ? 1 - Math.min(1, slackAt(tt)) : 0;
  const waves: { s0: number; k: number; A: number }[] = [];
  for (const e of [...SCRIPTED, ...rel]) {
    const k = tt - e.te;
    if (k < 0 || k > 40) continue;
    const src = e.p ?? (e.who ? bt.byWho.get(e.who)?.[0] : undefined) ?? ([FLAG_X(t), 900] as V);
    waves.push({ s0: ss[nearestI(pts, src)], k, A: e.A });
  }
  const strain = strainAt(tt);
  const snake = sm(692, 699, tt) * (1 - sm(806, 813, tt));
  const tEnd = tailEndL(tt), eL = edgeL(tt);
  pts = pts.map((p, i) => {
    const m = S0[i].mask;
    let d = 0;
    if (m > 0) {
      d += vib * m * (0.9 * Math.sin(ss[i] * 0.11 + t * 2.7) + 0.45 * Math.sin(ss[i] * 0.23 - t * 3.9));
      if (strain > 0) d += vib * strain * m * (1.7 * Math.sin(ss[i] * 0.21 + t * 5.3) + 1.0 * Math.sin(ss[i] * 0.47 - t * 7.1) + 0.6 * Math.sin(ss[i] * 0.9 + t * 11.3));
      for (const w of waves) {
        const dist = Math.abs(ss[i] - w.s0), front = 34 * w.k;
        const env = Math.exp(-((dist - front) ** 2) / (2 * 55 * 55));
        d += m * w.A * Math.exp(-w.k / 13) * (env * Math.sin((dist - front) / 15) + 0.35 * Math.exp(-dist / 160) * Math.sin(w.k * 1.25));
      }
    }
    let q: V = p;
    if (d !== 0) { const T = tanAt(i); q = [p[0] - T[1] * d, p[1] + T[0] * d]; }
    // the loose left tail snakes toward the edge: travelling humps, the end flicks
    if (snake > 0 && S0[i].ground && p[0] < eL - 16) {
      const hump = Math.max(0, Math.sin(ss[i] * 0.075 - tt * 0.85));
      const endK = Math.max(0, 1 - (p[0] - tEnd) / 40);
      q = [q[0], q[1] - snake * (hump * 3.2 + endK * (3 + 3 * Math.sin(tt * 0.9)))];
    }
    // never inside the rock: pillar tops, then the inner wall faces (hands stay where the casts put them)
    if (q[0] < eL - 6 && q[1] > G) q = [q[0], G];
    if (q[0] > RIGHT_EDGE + 6 && q[1] > G) q = [q[0], G];
    if (!S0[i].pin && q[1] > TOP_Y + 2) {
      const wl = wallL(q[1], tt) + R, wr = wallR(q[1]) - R;
      if (q[0] < wl && q[0] > wl - 90) q = [wl, q[1]];
      if (q[0] > wr && q[0] < wr + 90) q = [wr, q[1]];
    }
    return q;
  });

  // ---- the flag: x = FLAG_X on the across span; along the hanging end when nobody holds the right side
  const fx = FLAG_X(t);
  let fi = -1, bd = 1e9;
  if (bt.hang) {
    const lh = bt.leftHands[bt.leftHands.length - 1];
    const target = (lh ? ss[nearestI(pts, lh)] : 0) + Math.max(30, fx - (lh ? lh[0] : LEFT_EDGE));
    for (let i = 0; i < pts.length; i++) if (S0[i].span && Math.abs(ss[i] - target) < bd) { bd = Math.abs(ss[i] - target); fi = i; }
  } else {
    for (let i = 0; i < pts.length; i++) if (S0[i].span && Math.abs(pts[i][0] - fx) < bd) { bd = Math.abs(pts[i][0] - fx); fi = i; }
  }
  const vel = ropeShift(t) - ropeShift(t - 1);
  let ang = 0.07 * Math.sin(tt * 0.21) + 0.035 * Math.sin(tt * 0.57) + clamp(-vel * 0.07, -0.55, 0.55);
  for (const w of waves) ang += 0.045 * w.A * Math.exp(-w.k / 12) * Math.sin(w.k * 0.6);

  // ---- rope burn smears where DISCIPLINE (after 560) grips; light rope burn under TALENT's hands in the struggle (after 840)
  const smears: { d: string; op: number }[] = [];
  const addSmear = (who: Who, op: number) => {
    const hh = bt.byWho.get(who);
    if (op <= 0.01 || !hh) return;
    hh.forEach((h, k) => {
      const s0 = ss[nearestI(pts, h)];
      for (const [a, b] of [[-27, -13], [9, 19], [-44, -38]] as const) {
        const sp = subPath(pts, ss, s0 + a + k * 3, s0 + b + k * 3);
        if (sp.length >= 2) smears.push({ d: ptsD(sp), op });
      }
    });
  };
  addSmear("discipline", 0.55 * sm(560, 600, tt));
  addSmear("talent", 0.3 * sm(840, 860, tt));

  return (
    <g>
      <RopeBody pts={pts} ss={ss} />
      {smears.map((s, i) => (
        <g key={i} opacity={s.op} strokeLinecap="round" fill="none">
          <path d={s.d} stroke={BLOOD} strokeWidth={5} />
          <path d={s.d} stroke="#7a0a0e" strokeWidth={2} opacity={0.7} />
        </g>
      ))}
      {bt.looped.map((h, i) => {
        const T = tanAt(nearestI(pts, h));
        const a = (Math.atan2(T[1], T[0]) * 180) / Math.PI;
        return (
          <g key={`lp${i}`} transform={`translate(${f1(h[0])} ${f1(h[1])}) rotate(${a.toFixed(1)})`} fill="none" strokeLinecap="round">
            <ellipse cx={0} cy={0} rx={6.5} ry={10.5} stroke={C_OUT} strokeWidth={7.4} />
            <ellipse cx={0} cy={0} rx={6.5} ry={10.5} stroke={C_BASE} strokeWidth={4.8} />
            <path d="M-5 -7 L3 -9 M-6 1 L5 -2 M-4 8 L5 5" stroke={C_STRAND} strokeWidth={1.3} />
            <path d="M5 8 Q14 14 11 22" stroke={C_OUT} strokeWidth={6.6} />
            <path d="M5 8 Q14 14 11 22" stroke={C_BASE} strokeWidth={4.2} />
          </g>
        );
      })}
      {fi >= 0 && <Flag p={pts[fi]} ang={ang} tt={tt} />}
    </g>
  );
};
