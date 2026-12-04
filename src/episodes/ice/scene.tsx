// "WHO MAKES IT OFF THE ICE?": the one continuous scene. Layers: sky (moon, stars, the dawn sun), the forest ring, the ice
// plane (Fresnel gradient + features), cracks, holes, the open lead, EXCUSES' floe, the shatter floes, the bank, then the
// billboards sorted by depth (pines, the flag, the rope coil, the four figures, clipped at the water line when in a hole),
// splashes and chips, the dawn grade, falling snow, and the screen layer (labels + live distance meters, feelings,
// one bubble at a time, the persistent top question, the end captions).
//
// FRAME TIMELINE (30 fps, 900 f; FUNK UNIVERSO from 0:00, build 240-525, near-silence 549-600, drop 600)
//   0-45    ice-level close: the race already running; TALENT's and DISCIPLINE's feet slam down, a white crack TEARS between
//           them (started 4 f before frame 0), both brake, "!"; TALENT: "RUN." (5-40)
//   45-82   crane up/back: the four in the middle of the lake, the spider web spreads (40-80), meters ~160 M
//   82-110  swoop to ice level beside TALENT: his heavy sprint, the crack chasing his heels, a star under every footfall
//   110-212 MOTIVATION bounces, "WATCH THIS." (112-148), the lead opens (96-124), he backs up, runs, slow-mo jump (168-190),
//           hard landing, star, punch-through (194), splash, clings gasping
//   212-290 high angle on EXCUSES (arms crossed): "?" glance (224-240), the ring crack closes (222-246), "IT'LL HOLD."
//           (240-286), his floe breaks free (250) and drifts off, slowly rotating
//   290-336 DISCIPLINE belly-crawling, close and low: stepped strokes, breath, shivering, hairline cracks that hold; 152 -> 151 M
//   336-388 TALENT at 20 M turns back, arms out: "TOO SLOW." (340-384); DISCIPLINE a tiny glowing figure far out: 150 M
//   388-462 the sprint for the shore 20 -> 15 -> 10 -> 5 M, grey slush; the star (431), he breaks through (436), splash, clings
//   462-505 time-lapse from the shore: DISCIPLINE crawls in from far away, meter rolling 146 -> 8 M, the sky deepens
//   505-549 very low: the crack races at his hands (506-533) and stops at his fingertips; water seeps up; he holds his breath
//   549-600 silence: creaks; he crawls the last metres beside TALENT; TALENT reaches: "HELP." (562-598)
//   600     DROP: hard cut to top-down; the whole lake shatters outward from TALENT's hole; the one camera shake
//   600-646 crane up over the shattering lake, back down to the bank (slow motion)
//   636-668 DISCIPLINE log-rolls over the last floes onto the bank (toward camera)
//   668-700 orbit: he pivots, takes the dry pine branch, lies flat, hands it out, hauls TALENT onto the bank
//   700-790 dawn wide from the bank: TALENT wet and shivering; the rope thrown to MOTIVATION (732), hauled in (752-790);
//           EXCUSES tiny far out on his floe: "IT'LL HOLD." (748-788)
//   790-860 low on DISCIPLINE by the finish flag in the gold light: "THE SLOWEST ONE GOT THEM HOME." (796-858)
//   860-900 "WHICH ONE ARE YOU?" (862-); the camera sinks to the ice, a new crack tears through (872-) -> loops to frame 0
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Fig, solve } from "../youcan/figs";
import { Bubble } from "../youcan/ui";
import { ActorS, BRANCH_REST, actors, branchHeld, ropeOut } from "./actors";
import { Basis, CamK, V3, basisAt, lineD, polyD, proj } from "./cam";
import { CRACKS, Cracks, ExcFloe, Holes, IceDefs, IceFeatures, IcePlane, Lead, Shatter, TAL_C, floeOf, waterLineY } from "./ice";
import { CAPS, DROP, GOLD, GREYF, HERO, LINES, Line, MOT_BREAK, MOT_LAND_X, LANE, RED, SANS, SERIF, TAL_BREAK, U, WHITE, capsW, dawn, jit, mix, sm } from "./tl";
import { Bank, Bill, COIL, FarForest, Sky, Snowfall, coilBill, flagBill, treeBills } from "./world";

const CRACKS_LAST = CRACKS.length - 1;
// ================================================================= figures as billboards
type Placed = { a: ActorS; s: number; sx: number; sy: number; flip: boolean; dz: number; k: number };
const place = (B: Basis, a: ActorS): Placed | null => {
  const p = proj(B, a.pos);
  if (!p) return null;
  const d = Math.max(0.3, 0.4), fp = proj(B, [a.pos[0] + Math.cos((a.face * Math.PI) / 180) * d, a.pos[1], a.pos[2] + Math.sin((a.face * Math.PI) / 180) * d]);
  const flip = fp ? fp[0] < p[0] - 0.01 : false;
  return { a, s: p[2] * U, sx: p[0], sy: p[1], flip, dz: B.F / p[2], k: p[2] };
};
const vsq = (B: Basis) => (B.pitch < 70 ? lerp(1, Math.cos((B.pitch * Math.PI) / 180), 0.55) : 1);
const localToScreen = (P: Placed, B: Basis, l: V): V => [P.sx + (P.flip ? -1 : 1) * l[0] * P.s, P.sy + l[1] * P.s * vsq(B)];
export const headScreen = (P: Placed, B: Basis): V => localToScreen(P, B, solve(P.a.pose).head);
const handScreen = (P: Placed, B: Basis, near = true): V => { const j = solve(P.a.pose); return localToScreen(P, B, near ? j.wN : j.wF); };

const FigBill: React.FC<{ P: Placed; B: Basis; t: number }> = ({ P, B, t }) => {
  const { a } = P, hero = !!a.hero;
  const col = hero ? HERO : GREYF;
  const vs = vsq(B);
  let tr = vs !== 1 ? `translate(0 ${P.sy}) scale(1 ${vs.toFixed(4)}) translate(0 ${-P.sy})` : "";
  if (a.roll) {
    // turning about his long axis: squash across the body line (a log rolling toward the camera)
    const cy = P.sy - 22 * P.s, c = Math.cos((a.roll * Math.PI) / 180);
    tr += ` translate(0 ${cy.toFixed(1)}) scale(1 ${(Math.sign(c) * Math.max(0.12, Math.abs(c))).toFixed(3)}) translate(0 ${(-cy).toFixed(1)})`;
  }
  const fig = (pose = a.pose, op = 1, dx = 0) => (
    <g opacity={op} transform={dx ? `translate(${dx * P.k} 0)` : undefined}>
      <Fig x={P.sx} y={P.sy} s={P.s} flip={P.flip} pose={pose} color={col} core={hero ? "#ffffff" : "#c9c9ce"} glow={hero ? 1 : 0} look={a.look} t={t} />
      {a.glasses && <Shades st={{ x: P.sx, y: P.sy, s: P.s, flip: P.flip, pose }} />}
    </g>
  );
  const body = (
    <g transform={tr || undefined}>
      {a.ghosts?.map((g, i) => <g key={i}>{fig(g.pose, g.a, g.dx)}</g>)}
      {fig()}
    </g>
  );
  if (!a.water) return body;
  const wl = waterLineY(B, a.pos[0], a.pos[2]);
  const id = `ic-wc-${a.key}`;
  return (
    <g>
      <defs><clipPath id={id}><rect x={-200} y={-3000} width={1480} height={wl + 3000} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>{body}</g>
      {/* the water line hugging his chest: a bright ring of disturbed water */}
      <ellipse cx={P.sx + (P.flip ? -1 : 1) * 30 * P.s} cy={wl} rx={70 * P.s} ry={Math.max(2, 9 * P.s)} fill="none" stroke="#cfe6f5" strokeWidth={Math.max(1.2, 4 * P.s)} opacity={0.75} />
    </g>
  );
};
/** the top-down sprites (the drop): what a body looks like from straight above */
const TopFig: React.FC<{ P: Placed; B: Basis; t: number }> = ({ P, B, t }) => {
  const { a } = P, k = P.k, hero = !!a.hero, col = hero ? HERO : GREYF;
  const at = (dx: number, dz: number): V => { const s = proj(B, [a.pos[0] + dx, 0.05, a.pos[2] + dz]); return s ? [s[0], s[1]] : [P.sx, P.sy]; };
  const w = Math.max(2.5, 0.11 * k);
  const lines: [V, V][] = [];
  let head: V = at(0, 0);
  const ang = ((a.top === "prone" ? a.face : 0) * Math.PI) / 180, ax = Math.cos(ang), az = Math.sin(ang);
  const A = (along: number, side: number) => at(ax * along - az * side, az * along + ax * side);
  if (a.top === "crawl" || a.top === "prone") {
    const hip = A(0, 0), sh = A(0.6, 0); head = A(0.82, 0);
    const sw = Math.sin(t * 0.3) * 0.08;
    lines.push([hip, sh], [sh, A(0.95, 0.55 + sw)], [sh, A(0.95, -0.55 - sw)], [hip, A(-0.85, 0.42)], [hip, A(-0.85, -0.42)]);
  } else if (a.top === "water") {
    head = A(-0.05, 0);
    lines.push([A(0.08, 0.25), A(0.4, 0.3)], [A(0.08, -0.25), A(0.4, -0.3)]);
  } else {
    head = A(0, 0);
    lines.push([A(-0.05, 0.22), A(0.12, -0.05)], [A(-0.05, -0.22), A(0.12, 0.05)]);
  }
  return (
    <g>
      {hero && <g filter="url(#yc-b6)" opacity={0.8}>{lines.map(([p, q], i) => <line key={`g${i}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={col} strokeWidth={w * 2.2} strokeLinecap="round" />)}</g>}
      {lines.map(([p, q], i) => <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={col} strokeWidth={w} strokeLinecap="round" />)}
      <circle cx={head[0]} cy={head[1]} r={Math.max(3, 0.16 * k)} fill={col} stroke="#060607" strokeWidth={1} />
      {a.look?.hat === "beanie" && <circle cx={head[0]} cy={head[1]} r={Math.max(1.5, 0.07 * k)} fill="#26262b" />}
    </g>
  );
};

// ================================================================= splashes, drips, spray (world particles)
type Drop = { t0: number; c: [number, number]; n: number; seed: number; up: number };
const SPLASHES: Drop[] = [
  { t0: TAL_BREAK, c: TAL_C, n: 46, seed: 3, up: 0.12 },
  { t0: MOT_BREAK, c: [MOT_LAND_X + 0.12, LANE.mot], n: 54, seed: 7, up: 0.14 },
  { t0: 452, c: [TAL_C[0] + 0.5, TAL_C[1]], n: 12, seed: 11, up: 0.06 },
  { t0: 462, c: [TAL_C[0] + 0.45, TAL_C[1] - 0.1], n: 10, seed: 13, up: 0.05 },
  { t0: 205, c: [MOT_LAND_X + 0.5, LANE.mot], n: 12, seed: 17, up: 0.06 },
];
const G = 0.0109; // m / frame^2
const Splash: React.FC<{ B: Basis; t: number }> = ({ B, t }) => {
  const out: React.ReactNode[] = [];
  SPLASHES.forEach((s, si) => {
    const u = t - s.t0;
    if (u < 0 || u > 40) return;
    for (let i = 0; i < s.n; i++) {
      const h = (q: number) => hash(s.seed * 100 + i * 3.7 + q * 1.3);
      const a = h(1) * Math.PI * 2, sp = 0.02 + 0.045 * h(2), vy = s.up * (0.5 + 0.8 * h(3));
      const y = vy * u - 0.5 * G * u * u;
      if (y < -0.05) continue;
      const p = proj(B, [s.c[0] + Math.cos(a) * (0.3 + sp * u), y, s.c[1] + Math.sin(a) * (0.25 + sp * u * 0.8)]);
      if (!p) continue;
      const r = Math.max(1.2, (0.012 + 0.025 * h(4)) * p[2]);
      out.push(<circle key={`${si}_${i}`} cx={p[0]} cy={p[1]} r={r} fill="#e3f2fb" opacity={0.85 * (1 - u / 40)} />);
    }
    // the white crown at the water line
    if (u < 14 && s.n > 30) {
      const ring: V3[] = Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * Math.PI * 2, r = 0.5 + 0.06 * u; return [s.c[0] + Math.cos(a) * r * 1.1, 0.02 + 0.05 * Math.sin(Math.PI * u / 14), s.c[1] + Math.sin(a) * r]; });
      const d = polyD(B, ring);
      if (d) out.push(<path key={`cr${si}`} d={d} fill="none" stroke="#f4fbff" strokeWidth={Math.max(2, 0.05 * (proj(B, [s.c[0], 0, s.c[1]])?.[2] ?? 10))} opacity={0.85 * (1 - u / 14)} />);
    }
  });
  return <g>{out}</g>;
};
/** slush spray off his body while he rolls */
const RollSpray: React.FC<{ B: Basis; t: number; at: V3 }> = ({ B, t, at }) => {
  if (t < 640 || t > 676) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const t0 = 640 + (i % 13) * 2.2, u = t - t0;
    if (u < 0 || u > 14) continue;
    const h = (q: number) => hash(i * 9.1 + q * 2.3);
    const y = (0.04 + 0.05 * h(1)) * u - 0.5 * G * 0.6 * u * u;
    if (y < 0) continue;
    const p = proj(B, [at[0] - 0.2 + 0.03 * u * (h(2) - 0.3), y, at[2] + (h(3) - 0.5) * 1.6]);
    if (!p) continue;
    out.push(<circle key={i} cx={p[0]} cy={p[1]} r={Math.max(1.4, 0.022 * p[2])} fill="#e9f2f8" opacity={0.8 * (1 - u / 14)} />);
  }
  return <g>{out}</g>;
};

// ================================================================= the screen layer
const Feel: React.FC<{ t: number; head: V; k: number; emo: ActorS["emo"]; flip?: boolean; seed: number }> = ({ t, head, k: kk, emo, flip, seed }) => {
  const k = clamp(kk, 0.55, 2.2), out: React.ReactNode[] = [], R = 14 * k;
  if (emo.breath) {
    for (let i = 0; i < 2; i++) {
      const per = 34, ph = ((t + i * 17 + seed * 7) % per) / per, dir = flip ? -1 : 1;
      if (ph > 0.6) continue;
      const q = ph / 0.6;
      out.push(<circle key={`b${i}`} cx={head[0] + dir * (R * 1.2 + 34 * k * q)} cy={head[1] + R * 0.4 - 12 * k * q} r={(5 + 14 * q) * k} fill="#eef4fa" opacity={emo.breath * 0.55 * (1 - q)} filter="url(#yc-b4)" />);
    }
  }
  if (emo.bang) {
    const b = 1 + 0.12 * Math.abs(Math.sin(t * 0.5)), x = head[0] + 4 * Math.sin(t * 1.7), y = head[1] - 60 * k;
    out.push(
      <g key="bang" transform={`translate(${x} ${y}) scale(${(k * b).toFixed(3)})`} opacity={emo.bang}>
        <path d="M-7 -34 L7 -34 L5 2 L-5 2Z" fill="#fff" stroke="#000" strokeWidth={3.5} strokeLinejoin="round" />
        <circle cx={0} cy={13} r={6} fill="#fff" stroke="#000" strokeWidth={3.5} />
      </g>,
    );
  }
  if (emo.q) {
    const y = head[1] - 54 * k + 3 * Math.sin(t * 0.3);
    out.push(<text key="q" x={head[0] + 6} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={54 * k} fill="#fff" stroke="#000" strokeWidth={7} paintOrder="stroke" opacity={emo.q}>?</text>);
  }
  if (emo.drip) {
    for (let i = 0; i < 4; i++) {
      const per = 16, ph = ((t + i * 4 + seed) % per) / per, x = head[0] + (hash(i * 3.1 + seed) - 0.5) * 70 * k, y = head[1] + 20 * k + 160 * k * ph * ph;
      out.push(<path key={`d${i}`} d={`M${x} ${y - 6 * k} Q${x + 4 * k} ${y} ${x} ${y + 3 * k} Q${x - 4 * k} ${y} ${x} ${y - 6 * k}Z`} fill="#cfe7f7" opacity={emo.drip * (1 - ph)} />);
    }
  }
  return <g>{out}</g>;
};
const Label: React.FC<{ at: V; text: string; m?: ActorS["meter"]; a?: number; hero?: boolean; fs: number }> = ({ at, text, m, a = 1, hero, fs }) => {
  if (a < 0.02 || at[1] < 300 || at[1] > 1900 || at[0] < -40 || at[0] > 1120) return null;
  const w = capsW(text, fs) * 0.92, x = clamp(at[0], w / 2 + 16, 1064 - w / 2);
  const ms = m ? `${m.v} M` : "", mfs = fs * 0.86, mw = capsW(ms, mfs) + 22;
  const mx = clamp(at[0], mw / 2 + 16, 1064 - mw / 2);
  return (
    <g opacity={a}>
      <text x={x} y={at[1] - mfs * 1.25} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={2.2} fill={hero ? "#ffffff" : "#e2e2e6"} stroke="#000" strokeWidth={7} paintOrder="stroke">{text}</text>
      {m && m.a > 0.02 && (
        <g opacity={m.a}>
          <rect x={mx - mw / 2} y={at[1] - mfs * 0.98} width={mw} height={mfs * 1.18} rx={mfs * 0.3} fill="#000" opacity={0.55} />
          <text x={mx} y={at[1] - mfs * 0.06} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={mfs} fill={m.col} letterSpacing={0.5}>{ms}</text>
        </g>
      )}
    </g>
  );
};
const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: q[1] === "r" ? RED : GOLD } : { w: q, c: WHITE }));
const plain = (s: string) => parts(s).map((p) => p.w).join("");
const Caption: React.FC<{ t: number; l: Line; y: number }> = ({ t, l, y }) => {
  if (t < l.a || t > l.b) return null;
  const fs = Math.min(80, 990 / capsW(plain(l.s), 1)), op = sm(l.a, l.a + 5, t) * (1 - sm(l.b - 6, l.b, t));
  const pop = lerp(0.7, 1, clamp(1 - Math.exp(-(t - l.a) / 3) * Math.cos((t - l.a) * 0.5)));
  return (
    <g opacity={op} transform={`translate(540 ${y}) scale(${pop.toFixed(3)}) translate(-540 ${-y})`}>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={11} paintOrder="stroke">
        {parts(l.s).map((p, i) => <tspan key={i} fill={p.c}>{p.w}</tspan>)}
      </text>
    </g>
  );
};
const TopText: React.FC<{ hud: boolean }> = ({ hud }) => {
  if (!hud) return null;
  const l1 = "WHO MAKES IT OFF THE ICE?", fs1 = Math.min(76, 990 / capsW(l1, 1));
  return (
    <g>
      <rect x={0} y={0} width={1080} height={330} fill="url(#ic-topfade)" />
      <text x={540} y={168} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs1} letterSpacing={0.5} fill={WHITE} stroke="#000" strokeWidth={10} paintOrder="stroke">{l1}</text>
    </g>
  );
};

// ================================================================= the scene
export const IceScene: React.FC<{ t: number; hud?: boolean; cam?: CamK; labels?: boolean }> = ({ t, hud = true, cam, labels = true }) => {
  const B = basisAt(t, cam);
  const top = B.pitch > 70;
  const A = actors(t);
  const placed = A.map((a) => place(B, a)).filter((p): p is Placed => !!p);
  const get = (k: ActorS["key"]) => placed.find((p) => p.a.key === k);
  const dw = dawn(t);

  // billboards sorted far -> near
  const bills: Bill[] = [...treeBills(B, t)];
  const fb = flagBill(B, t); if (fb) bills.push(fb);
  const cb = coilBill(B, t, t >= 720); if (cb) bills.push(cb);
  for (const P of placed) {
    if (P.sy < -800 || P.sy > 3000 || P.sx < -1200 || P.sx > 2300) continue;
    bills.push({ dz: P.dz - (P.a.water ? 0.3 : 0), node: top ? <TopFig key={P.a.key} P={P} B={B} t={t} /> : <FigBill key={P.a.key} P={P} B={B} t={t} /> });
  }
  bills.sort((a, b) => b.dz - a.dz);

  // the branch (lying on the bank, then in his hands reaching TALENT) and the rope (thrown to MOTIVATION)
  const D = get("dis"), T = get("tal"), M = get("mot");
  let branch: React.ReactNode = null;
  if (branchHeld(t) && D && T && !top) {
    const h = handScreen(D, B), tip = handScreen(T, B), k = D.k;
    const reach = sm(676, 684, t), end: V = [lerp(h[0] + (D.flip ? -1 : 1) * 2.4 * k, tip[0], reach), lerp(h[1], tip[1], reach)];
    const mid: V = [(h[0] + end[0]) / 2, (h[1] + end[1]) / 2 + 0.06 * k];
    const twigs = [0.3, 0.5, 0.7, 0.85].map((u, i) => { const p: V = [lerp(h[0], end[0], u), lerp(h[1], end[1], u)]; const s = (i % 2 ? 1 : -1) * 0.18 * k; return <line key={i} x1={p[0]} y1={p[1]} x2={p[0] + s * 0.6} y2={p[1] - Math.abs(s)} stroke="#6b5a48" strokeWidth={Math.max(1.2, 0.02 * k)} strokeLinecap="round" />; });
    branch = <g><path d={`M${h[0]} ${h[1]} Q${mid[0]} ${mid[1]} ${end[0]} ${end[1]}`} stroke="#4a3c2f" strokeWidth={Math.max(2.5, 0.05 * k)} fill="none" strokeLinecap="round" /><path d={`M${h[0]} ${h[1]} Q${mid[0]} ${mid[1]} ${end[0]} ${end[1]}`} stroke="#8a7560" strokeWidth={Math.max(1, 0.018 * k)} fill="none" strokeLinecap="round" opacity={0.7} />{twigs}</g>;
  } else if (t < 676) {
    const d = lineD(B, [BRANCH_REST[0], [1.8, BRANCH_REST[0][1], 7.95], BRANCH_REST[1]]), s = proj(B, BRANCH_REST[0]);
    if (d && s) branch = <path d={d} stroke="#4a3c2f" strokeWidth={Math.max(2, 0.05 * s[2])} fill="none" strokeLinecap="round" />;
  }
  let rope: React.ReactNode = null;
  if (ropeOut(t) && D && M && !top) {
    const h = handScreen(D, B), tgt = handScreen(M, B), fly = sm(732, 746, t);
    const end: V = [lerp(h[0], tgt[0], fly), lerp(h[1], tgt[1], fly) - 220 * Math.sin(Math.PI * fly) * (1 - fly * 0.4)];
    const sag = t < 746 ? 40 : 60 * (1 - sm(752, 760, t)) + 6;
    const mid: V = [(h[0] + end[0]) / 2, Math.max(h[1], end[1]) + sag];
    rope = <path d={`M${h[0]} ${h[1]} Q${mid[0]} ${mid[1]} ${end[0]} ${end[1]}`} stroke="#d8c7a2" strokeWidth={Math.max(2, 0.03 * D.k)} fill="none" strokeLinecap="round" />;
  }

  // screen layer: labels + meters, feelings, bubbles
  const ui: React.ReactNode[] = [];
  if (!top && labels) {
    for (const P of placed) {
      const h = headScreen(P, B), fh = 381 * P.s, fs = clamp(fh * 0.075, 27, 42);
      const kk = clamp(fh / 420, 0.55, 1.9);
      const sym = P.a.emo.bang || P.a.emo.q;
      const lift = 16 * P.s / U * 0.0 + 40 * kk + (sym ? 78 * kk : 0);
      ui.push(<Feel key={`f${P.a.key}`} t={t} head={h} k={kk} emo={P.a.emo} flip={P.flip} seed={P.a.key.length} />);
      const hideL = (t > 790 && P.a.key !== "dis") || (t >= 600 && t < 646) || (t >= 646 && t < 678 && P.a.key !== "dis") || (t >= 742 && t < 792 && P.a.key === "tal") || (t >= 690 && t < 746 && P.a.key === "exc") || (t > 336 && t < 390 && (P.a.key === "exc" || P.a.key === "mot"));
      ui.push(<Label key={`l${P.a.key}`} at={[h[0], h[1] - lift]} text={P.a.label} m={P.a.meter} hero={P.a.hero} fs={fs} a={hideL ? 0 : 1} />);
    }
  }
  const head = (k: ActorS["key"]): V => {
    const P = get(k);
    if (!P) return [540, 900];
    const h = headScreen(P, B), fh = 381 * P.s, kk = clamp(fh / 420, 0.55, 1.9), fs = clamp(fh * 0.075, 27, 42);
    // the tail points at the top of the name label (label + meter sit between the head and the bubble)
    return [h[0], h[1] - 40 * kk - fs * 2.2 + 46];
  };
  const tH = head("tal"), mH = head("mot"), eH = head("exc");

  return (
    <g>
      <defs>
        <IceDefs />
        <linearGradient id="ic-topfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.6} /><stop offset="0.7" stopColor="#000" stopOpacity={0.22} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
      </defs>
      <Sky B={B} t={t} />
      <FarForest B={B} t={t} />
      <IcePlane B={B} t={t} />
      <IceFeatures B={B} t={t} broken={t >= DROP ? 1 : 0} />
      <Lead B={B} t={t} />
      <Cracks B={B} t={t} />
      <Holes B={B} t={t} />
      <ExcFloe B={B} t={t} />
      <Shatter B={B} t={t} />
      {t > 870 && <Cracks B={B} t={t} only={CRACKS_LAST} />}
      <Bank B={B} t={t} />
      {branch && !branchHeld(t) && branch}
      {bills.map((b) => b.node)}
      {branch && branchHeld(t) && branch}
      {rope}
      <Splash B={B} t={t} />
      {D && <RollSpray B={B} t={t} at={D.a.pos} />}
      {/* the dawn: warm light over everything */}
      {dw > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#ffb760" opacity={0.16 * dw} style={{ mixBlendMode: "soft-light" }} />}
      <Snowfall t={t} a={1 - 0.5 * dw} />
      {ui}
      <Bubble l={LINES.run} t={t} head={tH} minY={330} />
      <Bubble l={LINES.watch} t={t} head={mH} minY={330} />
      <Bubble l={LINES.hold1} t={t} head={eH} minY={330} />
      <Bubble l={LINES.slow} t={t} head={tH} minY={330} />
      <Bubble l={LINES.help} t={t} head={tH} minY={330} />
      <Bubble l={LINES.hold2} t={t} head={eH} minY={330} fs={30} />
      <Caption t={t} l={CAPS.home} y={470} />
      <Caption t={t} l={CAPS.which} y={470} />
      <TopText hud={hud} />
    </g>
  );
};

/** TALENT's sunglasses, in the figure's own frame (copied from the tower film) */
const Shades: React.FC<{ st: { x: number; y: number; s: number; flip?: boolean; pose: Parameters<typeof solve>[0] } }> = ({ st }) => {
  const j = solve(st.pose), c = j.head, dx = c[0] - j.neck[0], dy = c[1] - j.neck[1], nn = Math.hypot(dx, dy) || 1;
  const u: V = [dx / nn, dy / nn], f: V = [-u[1], u[0]], R = 31.6;
  const at = (a: number, b: number): V => [c[0] + f[0] * a * R + u[0] * b * R, c[1] + f[1] * a * R + u[1] * b * R];
  const lens = [at(0.15, 0.32), at(1.12, 0.3), at(1.06, -0.08), at(0.3, -0.1)];
  return (
    <g transform={`translate(${st.x.toFixed(1)} ${st.y.toFixed(1)}) scale(${((st.flip ? -1 : 1) * st.s).toFixed(4)} ${st.s.toFixed(4)})`}>
      <path d={`M${at(-0.95, 0.3).join(" ")} L${at(0.2, 0.3).join(" ")}`} stroke="#141416" strokeWidth={6} />
      <path d={"M" + lens.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L") + "Z"} fill="#111114" stroke="#000" strokeWidth={3} />
      <path d={`M${at(0.45, 0.22).join(" ")} L${at(0.8, 0.2).join(" ")}`} stroke="#ffffff" strokeWidth={4} opacity={0.7} />
    </g>
  );
};
export { COIL, floeOf, jit, mix };
