// CAST-P agent: the PERFECTIONIST (grey, id 'man', FIG_S) + his notebook, pencil, ruler and tape measure + his floor label.
// Pure function of t. FigureSD draws white, so the figure goes through a grey colour-matrix filter (as in shots/cast.tsx).
// ASSUMPTIONS (WORLD draws the bench): the bench is centred on cellToWorld(START_CELL) x, its seat top SEAT_PX (~34 px)
// above the feet line y; he sits on its centre facing right (+x). He walks IN FRONT of it (+14 px y) to the west hedge
// of START_CELL (hedge base x = MAZE_X0 + 3*CELL) to measure it, and stands ON its seat (on tiptoe) at 263-287.
// Timeline: 0-330 plan (writes with ruler + pencil; look-up 96-116; tape-measures the west hedge 150-220; climbs the bench
// 250-295); 316-322 shuts the notebook, 322-332 nods (HUD 'PERFECT.'); 330-420 runs P_KEYS reading the open notebook;
// 420-478 lost at the dead end (reads, looks up at the hedge, turns, slumps, leans to the chalk line ~468); 478-583 follows
// the chalk, near hand trailing low; 583-598 out through the gate to (2.85, -0.6); 600-632 hands on knees; then stands;
// 698-706 fades out; 708-722 fades in on the bench (frame-0 pose: notebook closed, opening 744 -> 10, so 749 -> 0 matches).
import React from "react";
import { V, clamp, lerp, lerpV } from "../../kit/core";
import { CELL, FIG_S, INK, MAZE_X0, WHITE, cellToWorld, hedgeHAt, keysAt } from "./tl";
import { AT_KEYS, P_KEYS, START_CELL } from "./mazeData";
import { FigG, FigureSD, headOf } from "./figs";
import {
  AR, G_RUN, Gait, H, Ph, PoseX, St, breath, elb, figJoints, fr, gait, P_HANDS_KNEES, P_SLUMP, P_STAND, play, shOf, shift, sm, trem,
} from "./rig";

const S = FIG_S;
const SEAT_L = 100;                                      // bench seat height, local units (= 42 px; matches world's bench)
const BX = cellToWorld(P_KEYS[0][1], P_KEYS[0][2], 0)[0];  // bench outside the entrance (left of it)  // bench centre x (540)
const HOOK_X = MAZE_X0 + START_CELL[0] * CELL + 10;      // the west hedge face of the start cell (hedge base + half thickness)
const KEYS2: [number, number, number][] = [...P_KEYS, [598, 2.85, -0.6]]; // + out through the gate
const LOOP_IN = 706;
const tl = (t: number) => (t >= LOOP_IN ? t - 750 : t);  // plan-time (the loop replays the frame-0 pose)

// ---------------------------------------------------------------- the notebook (book units: spread 72 x 26)
const BOOK_K = 1.4;                                      // local units per book unit
const BOOK_L: V = [62, -130];                            // lap: book centre (local, sitting pose)
const LAP_SY = 0.9;                                      // seen from the high camera: the page is foreshortened
const ROUTE: V[] = [[-30, 7], [-19, 7], [-19, -5], [-5, -5], [-5, 6], [11, 6], [11, -7], [29, -7]];
const RLEN = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
const RTOT = RLEN.reduce((a, b) => a + b, 0);
/** point at fraction k of the route + the direction of its segment + the drawn polyline up to it */
const routeAt = (k: number): { p: V; dir: V; pts: V[] } => {
  let d = clamp(k) * RTOT;
  const pts: V[] = [ROUTE[0]];
  for (let i = 0; i < RLEN.length; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1], dir: V = [(b[0] - a[0]) / RLEN[i], (b[1] - a[1]) / RLEN[i]];
    if (d <= RLEN[i] || i === RLEN.length - 1) { const m = Math.min(d, RLEN[i]), p: V = [a[0] + dir[0] * m, a[1] + dir[1] * m]; pts.push(p); return { p, dir, pts }; }
    d -= RLEN[i]; pts.push(b);
  }
  return { p: ROUTE[ROUTE.length - 1], dir: [1, 0], pts };
};
const pageToLocal = (p: V): V => [BOOK_L[0] + p[0] * BOOK_K, BOOK_L[1] + p[1] * BOOK_K * LAP_SY];
/** pencil progress along the page route (a new version every ~70 frames); full once he runs */
const penFrac = (t: number) => { const q = tl(t); return q >= 330 ? 1 : 0.15 + 0.85 * fr(q / 70 + 0.4); };

type BookMode = "lap" | "hand" | "front";
const bookMode = (t: number): BookMode => {
  const q = tl(t);
  if (q < 152 || (q >= 222 && q < 252) || (q >= 296 && q < 330)) return "lap";
  if (t >= 330 && t < 452) return "front";
  return "hand";
};
/** 0 closed .. 1 open */
const bookOpen = (t: number): number => {
  const q = tl(t);
  if (q < 152) return sm(-6, 10, q);
  if (q >= 222 && q < 252) return sm(222, 229, q);
  if (q >= 296 && q < 330) return sm(296, 301, q) * (1 - sm(316, 321, q));
  if (t >= 330 && t < 452) return sm(333, 340, t) * (1 - sm(444, 451, t));
  return 0;
};

// ---------------------------------------------------------------- poses (local units, facing +x)
/** the ruler along the current route segment, offset beside it (local coords, two ends) */
const rulerAt = (t: number): [V, V] => {
  const r = routeAt(penFrac(t)), n: V = [-r.dir[1], r.dir[0]];
  const c: V = [r.p[0] + n[0] * 3 - r.dir[0] * 6, r.p[1] + n[1] * 3 - r.dir[1] * 6];
  return [pageToLocal([c[0] - r.dir[0] * 20, c[1] - r.dir[1] * 20]), pageToLocal([c[0] + r.dir[0] * 20, c[1] + r.dir[1] * 20])];
};
/** sitting on the bench, notebook on the lap: ruler in the far hand, pencil in the near hand drawing the route */
const sitW = (t: number): PoseX => {
  const q = tl(t), b = breath(t, 1.3, 0.09), open = bookOpen(t);
  const look = sm(96, 102, q) * (1 - sm(110, 116, q));                     // looks up when the action taker runs past
  const nod = t >= 322 && t < 333 ? Math.max(0, Math.sin(((t - 322) / 5.5) * 2 * Math.PI)) : 0;
  const head = lerp(lerp(16, 30, open), -4, look) + 18 * nod;
  const p: PoseX = { hip: [0, -SEAT_L - 6 + b * 0.8], lean: 16 + b * 0.6, head, hN: [0, 0], hF: [0, 0], fN: [86, 0], fF: [104, 0], elbow: 1 };
  const sh = shOf(p), rel = (l: V): V => [l[0] - sh[0], l[1] - sh[1]];
  // resting hands: near hand on the book's outer edge, far hand on its spine side
  const restN = rel([BOOK_L[0] + 34 * BOOK_K, BOOK_L[1] - 4]), restF = rel([BOOK_L[0] - 14 * BOOK_K, BOOK_L[1] - 4]);
  const tip = pageToLocal(routeAt(penFrac(t)).p);
  const wN = rel([tip[0] - 4, tip[1] - 15]);
  const rul = rulerAt(t), wF = rel([lerp(rul[0][0], rul[1][0], 0.18), lerp(rul[0][1], rul[1][1], 0.18) - 6]);
  const w = sm(0.6, 1, open);
  p.hN = lerpV(restN, wN, w); p.hF = lerpV(restF, wF, w);
  return p;
};
/** standing, notebook closed in the far hand at his side */
const standBook = (t: number, head = 2): PoseX => { const p = P_STAND(t, 2.1, head); return { ...p, hF: [-2, AR - 12] }; };
/** squatting at the hedge foot, hooking the tape end on the ground (x = root world x, d = facing) */
export const squat = (x: number, d: number) => (t: number): PoseX => {
  const b = breath(t, 0.7, 0.2);
  const p: PoseX = { hip: [-6, -80 + b], lean: 68, head: 18, hN: [0, 0], hF: [-30, 120], fN: [26, 0], fF: [-22, 0], elbow: 1 };
  const sh = shOf(p), hx = (HOOK_X + 4 - x) / (d * S);
  p.hN = [hx - sh[0], -4 - sh[1]];
  return p;
};
/** standing, near hand pulled up to the top of the hedge with the tape case, head up reading it */
export const reach = (x: number, d: number, head: number) => (t: number): PoseX => {
  const b = breath(t, 0.9, 0.12);
  const p: PoseX = { hip: [0, -H + 1 + b], lean: -4, head, hN: [0, 0], hF: [-2, AR - 12], fN: [16, 0], fF: [-14, 0], elbow: 1 };
  const sh = shOf(p), hx = (HOOK_X + 6 - x) / (d * S), hy = -hedgeHAt(t) / S + 8;
  p.hN = [hx - sh[0], hy - sh[1]];
  return elb(p, [34, 30], [-6, 60]);
};
/** on the bench seat on tiptoe, near hand shading the eyes, swaying for balance */
const tiptoe = (t: number): PoseX => {
  const b = breath(t, 3.1, 0.14), sw = trem(t, 1.6, 4);
  const p: PoseX = { hip: [sw, -H - 10 + b], lean: -3 + sw * 0.6, head: -14 + Math.sin(t * 0.16) * 6, hN: [30, -46], hF: [-4, AR - 12], fN: [12, 0], fF: [-12, 0], elbow: -1 };
  return elb(shift(p, [0, -SEAT_L - 8]), [44, -4], [-6, 62]);
};
/** running poses: gait by distance travelled + arm override */
const G_P: Gait = { ...G_RUN, L: 104 };
const G_F: Gait = { ...G_RUN, lean: 20 };
const runBook = (t: number): PoseX => {
  const p = gait(distAt(t) / ((S * G_P.L) / G_P.duty), G_P);
  const glance = Math.sin(t * 0.21) > 0.75 ? 1 : 0;                         // short glances up from the page
  const bob = Math.sin(t * 1.3) * 3;
  return { ...p, head: lerp(26, -6, glance), hN: [44, 50 + bob], hF: [54, 42 + bob], elbow: 1 };
};
const runTrail = (t: number): PoseX => {
  const p = gait(distAt(t) / ((S * G_F.L) / G_F.duty), G_F);
  return { ...p, head: 12, hN: [86, 100 + Math.sin(t * 0.9) * 3], hF: [30, 48], elbow: 1 };   // near hand low, fingers along the chalk line
};
const readStand = (t: number): PoseX => { const p = P_STAND(t, 5.2, 34); return { ...p, lean: 6, hN: [40, 44], hF: [50, 38], elbow: 1 }; };
const lookHedge = (t: number): PoseX => { const p = P_STAND(t, 5.2, -24); return { ...p, lean: -4, hN: [26, 84], hF: [34, 76], elbow: 1 }; };
const slump = (t: number): PoseX => { const p = P_SLUMP(t, 6.3, 42); return { ...p, hF: [-2, AR - 6] }; };
const notice = (t: number): PoseX => {
  const b = breath(t, 7.7, 0.2);
  return elb({ hip: [8, -H + 16 + b], lean: 30, head: 24, hN: [72, 96], hF: [-6, AR - 14], fN: [34, 0], fF: [-28, 0], elbow: 1 }, [30, 70], [-10, 70]);
};
const bent = (t: number): PoseX => P_HANDS_KNEES(t * 1.3, 8.1);

// ---------------------------------------------------------------- path (330-598)
const segs = KEYS2.slice(1).map((k, i) => {
  const a = KEYS2[i], [ax, ay] = cellToWorld(a[1], a[2], 0), [bx, by] = cellToWorld(k[1], k[2], 0);
  return { f0: a[0], f1: k[0], len: Math.hypot(bx - ax, by - ay), dx: k[1] - a[1] };
});
/** cumulative world distance along his route at t (drives the gait phase) */
const distAt = (t: number) => segs.reduce((s, g) => s + (g.f1 <= g.f0 ? 0 : g.len * clamp((t - g.f0) / (g.f1 - g.f0))), 0);
/** facing along his route: the current segment's x direction, else the last one that had one */
const facingAt = (t: number): boolean => {
  let last = 0, cur = 0;
  for (const g of segs) {
    if (g.f0 > t) { if (!last && g.dx) last = Math.sign(g.dx); if (last) break; continue; }
    if (g.dx) last = Math.sign(g.dx);
    if (t < g.f1 && g.dx) cur = Math.sign(g.dx);
  }
  return (cur || last || 1) < 0;
};
const cellAt = (t: number): [number, number] => (t >= LOOP_IN ? [P_KEYS[0][1], P_KEYS[0][2]] : keysAt(KEYS2, t));
const pathX = (t: number) => cellToWorld(...cellAt(t), t)[0];

// ---------------------------------------------------------------- phases (St.x = absolute world x)
const L1 = cellToWorld(1, 1, 0)[0];
const fixed = (x: number, flip: boolean, pf: (t: number) => PoseX) => (t: number): St => ({ x, pose: pf(t), flip });
export const holdBook = (_t: number, p: PoseX): PoseX => ({ ...p, hF: [-2, AR - 12] });
const PH: Ph[] = [
  [0, fixed(BX, false, sitW)],
  // stands at the entrance, studies the maze, back to his plan
  [150, fixed(BX + 38, false, (t) => standBook(t)), 8],
  [220, fixed(BX, false, sitW), 9],
  // climb onto the bench, look over the hedges
  [250, fixed(BX + 38, false, (t) => standBook(t)), 8],
  [258, fixed(BX + 38, true, (t) => standBook(t, -4)), 5],
  [263, fixed(BX, true, tiptoe), 9],
  [278, fixed(BX, false, tiptoe), 5],
  [287, fixed(BX + 38, false, (t) => standBook(t, 8)), 8],
  [295, fixed(BX, false, sitW), 9],
  // run the paper route
  [330, (t) => ({ x: pathX(t), pose: runBook(t), flip: facingAt(t) }), 6],
  // lost at the dead end (already X'd)
  [420, fixed(L1, true, readStand), 8],
  [442, fixed(L1, true, lookHedge), 6],
  [450, fixed(L1, false, lookHedge), 6],
  [456, fixed(L1, false, slump), 8],
  [467, fixed(L1, false, notice), 8],
  // follow the chalk line out
  [478, (t) => ({ x: pathX(t), pose: runTrail(t), flip: facingAt(t) }), 6],
  [598, (t) => ({ x: pathX(t), pose: bent(t), flip: true }), 8],
  [632, (t) => ({ x: pathX(t), pose: standBook(t, 14), flip: true }), 14],
  // loop: back on the bench in the frame-0 pose
  [LOOP_IN, fixed(BX, false, sitW), 0],
];
const dyAt = (t: number) => 10 * sm(154, 164, t) * (1 - sm(210, 220, t));   // walks in front of the bench
const opAt = (t: number) => (t < 698 ? 1 : t < LOOP_IN ? 1 - sm(698, 705, t) : sm(708, 722, t));

type PState = { f: FigG; ry: number; d: number };
const stateAt = (t: number): PState => {
  const st = play(t, PH, S), ry = cellToWorld(...cellAt(t), t)[1] + dyAt(t);
  const f: FigG = { id: "man", x: st.x, y: ry, s: S, pose: st.pose, flip: st.flip, rot: 0, op: opAt(t), strain: 0, vx: 0, z: 0 };
  return { f, ry, d: st.flip ? -1 : 1 };
};

// ---------------------------------------------------------------- props
const PAPER = "#f3efe6", COVER = "#3b4452", LINE = "#c3c6cc", PEN = "#2a2d33";
const Notebook: React.FC<{ x: number; y: number; k: number; sy: number; rot: number; open: number; frac: number; d: number }> = ({ x, y, k, sy, rot, open, frac, d }) => {
  const c = 2 * clamp(open) - 1, pts = routeAt(frac).pts;
  const pl = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(d * k).toFixed(3)} ${(k * sy).toFixed(3)})`}>
      <rect x={-38} y={-14} width={76} height={31} rx={2} fill="#000" opacity={0.3} />
      <rect x={-1} y={-14} width={38} height={29} rx={1.5} fill={COVER} stroke={INK} strokeWidth={1} />
      <rect x={0} y={-13} width={36} height={26} fill={PAPER} stroke={INK} strokeWidth={0.8} />
      {[-6, 0, 6].map((ly) => <path key={ly} d={`M3 ${ly} L33 ${ly}`} stroke={LINE} strokeWidth={0.7} />)}
      <g transform={`scale(${c.toFixed(3)} 1)`}>
        <rect x={-36} y={-13} width={36} height={26} fill={c > 0 ? PAPER : COVER} stroke={INK} strokeWidth={0.8} />
        {c > 0 && [-6, 0, 6].map((ly) => <path key={ly} d={`M-33 ${ly} L-3 ${ly}`} stroke={LINE} strokeWidth={0.7} />)}
        {c <= 0 && <path d="M-30 -8 L-14 -8" stroke="#8a93a2" strokeWidth={2} />}
      </g>
      {c > 0.92 && <path d={pl} fill="none" stroke={PEN} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />}
      {c > 0 && <path d="M0 -13 L0 13" stroke="#9aa0a8" strokeWidth={1} />}
    </g>
  );
};
/** the closed notebook held in a hand, hanging along the forearm */
const ClosedBook: React.FC<{ p: V; ang: number }> = ({ p, ang }) => (
  <g transform={`translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(S * BOOK_K).toFixed(3)})`}>
    <rect x={-13} y={-6} width={26} height={36} rx={2} fill={COVER} stroke={INK} strokeWidth={1.4} />
    <rect x={-11} y={-4} width={3} height={32} fill="#525c6c" />
    <rect x={12} y={-4} width={2} height={32} fill={PAPER} opacity={0.8} />
  </g>
);
const GreyFilter: React.FC = () => (
  <filter id="mzp-grey" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values={[0.6, 0.62, 0.67].map((c) => `${(c * 0.3).toFixed(3)} ${(c * 0.59).toFixed(3)} ${(c * 0.11).toFixed(3)} 0 0`).join(" ") + " 0 0 0 1 0"} />
  </filter>
);
/** label under his feet; drops one line lower while the action taker stands on the same spot (frame 0 / the loop) */
const labelDy = (t: number) => {
  if (t >= LOOP_IN || t < 60) return 0; // outside start: labels sit side by side (bench is 170 px left of the entrance)
  if (t > 500) return 0;
  const [ax, ay] = keysAt(AT_KEYS, t), [px, py] = cellAt(t);
  const dd = Math.hypot((ax - px) * CELL, (ay - py) * CELL);
  return 28 * clamp(1 - (dd - 50) / 70);
};
const labelOp = (t: number) => 0.9 * (t < 715 ? 1 - sm(624, 632, t) : sm(715, 725, t));
const ln = (a: V, b: V) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;

/** his floor label alone (world coords, inside the camera group). PF draws it too unless noLabel: the integrator may pass
 *  noLabel and draw <PLabel/> after the front hedges (the hedge in front of his row hides it otherwise, e.g. at the bench). */
export const PLabel: React.FC<{ t: number }> = ({ t }) => {
  const { f, ry } = stateAt(t), op = labelOp(t) * f.op;
  if (op <= 0.01) return null;
  return (
    <text x={f.x - 34 * (t >= LOOP_IN ? 1 : 1 - sm(24, 44, t))} y={ry + 26 + labelDy(t)} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={700} fontSize={22} letterSpacing={1.6}
      fill={WHITE} opacity={op} stroke="#05060b" strokeWidth={4} strokeOpacity={0.6} paintOrder="stroke">PERFECTIONIST</text>
  );
};
export const PF: React.FC<{ t: number; noLabel?: boolean }> = ({ t, noLabel }) => {
  const { f, ry, d } = stateAt(t);
  if (f.op <= 0.01) return null;
  const J = figJoints(f), mode = bookMode(t), open = bookOpen(t);
  const W = (l: V): V => [f.x + d * S * l[0], f.y + S * l[1]];
  // lap notebook + ruler + pencil (sitting)
  const lap = mode === "lap", writing = lap && open > 0.9, lapC = W(BOOK_L);
  const rul = rulerAt(t), r0 = W(rul[0]), r1 = W(rul[1]);
  const tipL = pageToLocal(routeAt(penFrac(t)).p), tip = W(tipL), penTop = W([tipL[0] - 7, tipL[1] - 26]);
  // the notebook held open in front (running / reading)
  const mid = lerpV(J.handN, J.handF, 0.5), front: V = [mid[0] + d * 3, mid[1] - 7];
  // the tape measure (174-204): hook on the ground at the hedge face, case in the near hand; retracts 198-202
  const tapeOp = 0 * sm(172, 175, t); // (tape-measure beat removed: he stays outside the maze)
  const ext = t >= 176 && t < 202, ret = sm(198, 202, t), hook: V = [HOOK_X + 4, ry];
  const tapeBot = lerpV(hook, J.handN, ret);
  const fa = (Math.atan2(J.handF[1] - J.elbowF[1], J.handF[0] - J.elbowF[0]) * 180) / Math.PI - 90;
  return (
    <g opacity={f.op}>
      <defs><GreyFilter /></defs>
      <ellipse cx={f.x} cy={ry + 2} rx={24} ry={6} fill="#000" opacity={0.42} filter="url(#sdf-shadow)" />
      {!noLabel && <PLabel t={t} />}
      {mode === "hand" && <ClosedBook p={J.handF} ang={fa} />}
      <g filter="url(#mzp-grey)"><FigureSD f={{ ...f, part: "body" }} /></g>
      {tapeOp > 0.01 && ext && <path d={ln(tapeBot, J.handN)} stroke="#e2c25a" strokeWidth={2.2} opacity={tapeOp} />}
      {tapeOp > 0.01 && ext && ret < 0.05 && <rect x={hook[0] - 2} y={hook[1] - 3} width={4} height={3} fill="#9a9a9a" />}
      {lap && <Notebook x={lapC[0]} y={lapC[1]} k={S * BOOK_K} sy={LAP_SY} rot={0} open={open} frac={penFrac(t)} d={d} />}
      {writing && <path d={ln(r0, r1)} stroke="#3a2c18" strokeWidth={3.4} strokeLinecap="round" />}
      {writing && <path d={ln(r0, r1)} stroke="#d4b77e" strokeWidth={2.2} strokeLinecap="round" />}
      {mode === "front" && <Notebook x={front[0]} y={front[1]} k={S * BOOK_K} sy={0.85} rot={-8 * d} open={open} frac={1} d={d} />}
      <g filter="url(#mzp-grey)"><FigureSD f={{ ...f, part: "nearArm" }} /></g>
      {writing && (
        <g strokeLinecap="round">
          <path d={ln(penTop, tip)} stroke="#1b1c20" strokeWidth={2.8} />
          <path d={ln(penTop, tip)} stroke="#e0b64a" strokeWidth={1.8} />
        </g>
      )}
      {tapeOp > 0.01 && (
        <g transform={`translate(${J.handN[0].toFixed(1)} ${J.handN[1].toFixed(1)})`} opacity={tapeOp}>
          <rect x={-4.5} y={-4.5} width={9} height={9} rx={2.5} fill="#d9b23c" stroke="#15161a" strokeWidth={1.2} />
          <circle r={1.8} fill="#15161a" />
        </g>
      )}
    </g>
  );
};
/** feet row + 0.5 (the scene floors it): feet at the centre of row r -> r */
export const pRow = (t: number): number => cellAt(t)[1] + 0.5;
export const pHead = (t: number): { x: number; y: number; r: number } | null => {
  const { f } = stateAt(t);
  return f.op < 0.5 ? null : headOf(f);
};
