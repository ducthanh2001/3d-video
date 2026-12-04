// "WHOSE TOWER SURVIVES?": the one continuous scene. World layers (sky, far land, ground, soil, pit/foundation, supplies,
// towers, rubble), the light (night / golden colour grade + lit windows), the builders, the quake (TALENT's tower snaps
// at its base and falls as one piece; MOTIVATION's breaks at its burst joints; debris buries EXCUSES; DISCIPLINE's sways
// and holds), the dive below ground, and the screen layer (labels, feelings, bubbles, captions, the top text + countdown).
//
// FRAME TIMELINE (30 fps, 900 f; music FUNK UNIVERSO from 0:00, drop on 600)
//   0-45    close: DISCIPLINE's shovel bites (contact 0, 30), dirt flies; TALENT on his 3-storey tower points: "WHERE'S YOUR TOWER?"
//   45-92   pull-out to all four lots; MOTIVATION jogs in with bricks; EXCUSES sits under NO TIME; tremor + freeze 70-88
//   92-300  time-lapse on the scene (sun/moon sweeps, DAY 1->120): TALENT hauls glass on a pulley, storeys fly up;
//           MOTIVATION bursts (HYPE 108, 250) then sleeps; EXCUSES flips to BAD BRICKS (210); DISCIPLINE digs, the heap grows,
//           climbs out panting (186), wipes his brow, "NOT YET." (198-240), ties rebar (250-300)
//   300-450 DAY 120->300: burst 3 (HYPE 306), MOTIVATION quits at 15 storeys; TALENT's crown + flag (330-372), "TOO SLOW." (334-382),
//           hammock (386); EXCUSES: MONDAY (340), moss; DISCIPLINE pours the footing (302-398), rises from DAY 240 (400)
//   450-549 tremors grow with the bass, birds scatter, the glass rattles; TALENT hugs the flagpole "IT'S FINE." (482-541);
//           countdown 3 / 2 / 1 (500, 516, 532)
//   549-600 silence: 0 DAYS, everything holds, a pebble hops (560, 572, 584), DISCIPLINE lays the last brick (585)
//   600     DROP: the quake, the one camera shake; cracks open between the lots
//   600-660 slow motion: TALENT's tower snaps and falls left (lands ~652), TALENT leaps into the spoil heap; MOTIVATION's
//           sections break off at the joints (land ~620 / ~628); EXCUSES buried; DISCIPLINE's tower sways and holds
//   660-692 EXCUSES crawls out, dusts off: "GOOD THING I WAITED."
//   692-786 the dive below ground: soft soil under TALENT, the footing + piles to the bedrock under DISCIPLINE, DAY marks, ruler:
//           "240 DAYS NOBODY SAW." (726-790)
//   786-862 rise up the tower: DISCIPLINE on top in the golden light, the three below: "WHICH ONE ARE YOU?" (798-862)
//   860-900 NEXT EARTHQUAKE IN 365 DAYS; next morning sweeps in; he climbs down and digs; back to the frame-0 framing (loop)
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { Fig, solve } from "../youcan/figs";
import { Bubble, Thought } from "../youcan/ui";
import { Actor, TAL_LAND, TAL_PIVOT, actors, talRebuild, hammockAt, mossAt, SIGN_FLIPS, EX_CHAIR, EX_SIGN, EX_TABLE, talFlex } from "./builders";
import {
  BEEPS, CAPS, Cam, DROP, FS, GOLD, GREYF, HERO, HYPE_AT, INK, LINES, LOT, NEXT_AT, RED, SANS, SERIF, TAL_N, TAL_PLINTH, WHITE,
  camAt, capsW, countdown, daylight, disH, dq, golden, jit, mix, motFloors, quake, shakeAt, sm, talCrown, talFlag, talFloors, toScreen, trem, bump,
} from "./tl";
import {
  BrickPile, DisciplineTower, FoldChair, MOT_SEC_H, MOT_W, MotJoint, MotSection, Sign, TableGlass, TalPlinth, TalentTower, TowerDefs, motSectionFrame, talHW,
} from "./towers";
import { FarLand, Foundation, Heap, PIT, Pebbles, Pit, Sky, SoftSoil, Soil, Surface } from "./world";

const DX = LOT.dis, MX = LOT.mot, TX = LOT.tal, EX = LOT.exc;

// ================================================================= collapse geometry
/** DISCIPLINE's tower: sways with the tremors and the quake, settles, holds */
export const disAng = (t: number) => (t < DROP ? trem(t) * 0.35 * jit(t, 11, 1.2) : 2.6 * Math.sin(dq(t) * 0.55) * Math.exp(-dq(t) / 12));
/** MOTIVATION's falling sections: j = 2 goes first (q 2 -> 16), j = 1 next (q 5 -> 19), both topple right */
const MOT_FALL = [null, { q0: 5, q1: 19, dx: 64 }, { q0: 2, q1: 16, dx: 150 }] as const;
const motSecT = (t: number, j: number) => {
  const fr = motSectionFrame(j), extra = t < DROP ? trem(t) * 1.4 * jit(t, j * 5 + 1, 1.3) * j : 0;
  const base = { x: MX + fr.x, y: fr.y, a: fr.a + extra * (1 + 0.5 * j) };
  const F = MOT_FALL[j];
  if (!F || t < DROP) return { ...base, fall: null as null | { piv: V; ang: number; off: V; landed: boolean; k: number } };
  const q = dq(t), u = clamp((q - F.q0) / (F.q1 - F.q0));
  if (q < F.q0) return { ...base, fall: null };
  const r = (base.a * Math.PI) / 180, W = MOT_W[j];
  const piv: V = [base.x + Math.cos(r) * W / 2, base.y + Math.sin(r) * W / 2];
  const ang = 94 * Math.pow(u, 1.7);
  const off: V = [F.dx * u, (0 - piv[1]) * u * u];
  return { ...base, fall: { piv, ang, off, landed: q >= F.q1, k: clamp((q - F.q1) / 6) } };
};

// ================================================================= debris + dust (slow-mo clock)
type Chunk = { t0: number; p: V; v: V; w: number; s: number; kind: number; seed: number; rest: number };
const GRAV = 0.9;
const emit = (out: Chunk[], t0: number, x0: number, x1: number, y0: number, y1: number, n: number, vx: [number, number], vy: [number, number], glass: number, seed: number, sz = 1) => {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(seed * 31.7 + i * 3.13 + k * 7.7);
    out.push({ t0: t0 + h(9) * 2, p: [lerp(x0, x1, h(1)), lerp(y0, y1, h(2))], v: [lerp(vx[0], vx[1], h(3)), lerp(vy[0], vy[1], h(4))], w: (h(5) - 0.5) * 40, s: (5 + 11 * h(6) ** 1.5) * sz, kind: h(7) < glass ? 2 : h(8) < 0.5 ? 1 : 0, seed: seed * 100 + i, rest: -2 - 40 * h(10) ** 2 });
  }
};
const CHUNKS: Chunk[] = (() => {
  const o: Chunk[] = [];
  emit(o, 3.5, TX - 86, TX + 80, -60, -14, 26, [-3, 3], [-7, -2], 0.6, 1); // TALENT's base snaps: glass + stone
  emit(o, TAL_LAND, TX - 1000, TX - 90, -170, -10, 120, [-3.5, 3.5], [-13, -4], 0.5, 2); // the tower lands: shatter
  emit(o, TAL_LAND, EX - 160, EX + 120, -120, -20, 40, [-3, 3], [-9, -3], 0.2, 3, 1.2); // bricks over EXCUSES' pile
  emit(o, 2, MX - 70, MX + 80, -400, -370, 16, [-2, 3.5], [-6, -1], 0, 4); // MOTIVATION's top joint
  emit(o, 5, MX - 70, MX + 80, -205, -180, 16, [-2, 3.5], [-6, -1], 0, 5); // the lower joint
  emit(o, 16, MX + 60, MX + 300, -110, -10, 34, [-2.5, 4], [-9, -3], 0, 6); // section 3 lands
  emit(o, 19, MX + 40, MX + 240, -110, -10, 34, [-2.5, 4], [-9, -3], 0, 7); // section 2 lands
  emit(o, 1.5, DX - 100, DX + 100, -30, -6, 10, [-2, 2], [-4, -1], 0, 8, 0.6); // a little off DISCIPLINE's base
  emit(o, 18, MX - 75, MX + 75, -190, -60, 30, [-2.5, 2.5], [-6, -1], 0, 9); // the first burst crumbles too
  return o;
})();
const chunkAt = (c: Chunk, q: number) => {
  const tt = q - c.t0;
  if (tt < 0) return null;
  // time to reach its rest height
  const A = 0.5 * GRAV, Bq = c.v[1], Cq = c.p[1] - c.rest;
  const tr = (-Bq + Math.sqrt(Math.max(0, Bq * Bq - 4 * A * Cq))) / (2 * A);
  const u = Math.min(tt, tr);
  return { x: c.p[0] + c.v[0] * u * (tt > tr ? 1 : 1), y: c.p[1] + c.v[1] * u + A * u * u, rot: c.w * u, rested: tt >= tr };
};
const chunkPath = (c: Chunk) => {
  const s = c.s;
  if (c.kind === 2) return `M${-s} ${s * 0.4} L${s * 0.2} ${-s} L${s * 0.8} ${s * 0.6}Z`;
  if (c.kind === 1) return `M${-s} ${-s * 0.45} L${s} ${-s * 0.45} L${s} ${s * 0.45} L${-s} ${s * 0.45}Z`;
  const p = [0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2 + hash(c.seed) * 3, r = s * (0.65 + 0.4 * hash(c.seed + k * 1.7)); return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.8).toFixed(1)}`; });
  return "M" + p.join(" L") + "Z";
};
const Chunks: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP) return null;
  const q = dq(t);
  return (
    <g opacity={1 - sm(862, 892, t)}>
      {CHUNKS.map((c, i) => {
        const s = chunkAt(c, q);
        if (!s) return null;
        const fill = c.kind === 2 ? "#dfe9f0" : c.kind === 1 ? mix("#8e8a84", "#b0aba2", hash(c.seed)) : mix("#7d7a74", "#c9c6bc", hash(c.seed * 1.3));
        return (
          <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(1)})`} opacity={c.kind === 2 ? (s.rested ? 0.55 : 0.9) : 1}>
            <path d={chunkPath(c)} fill={fill} stroke={c.kind === 2 ? "#ffffff" : "#2a2927"} strokeWidth={c.kind === 2 ? 1 : 1.4} strokeLinejoin="round" />
            {c.kind === 2 && !s.rested && <path d={`M${-c.s * 0.4} 0 L${c.s * 0.2} ${-c.s * 0.6}`} stroke="#fff" strokeWidth={1.5} opacity={0.8} />}
          </g>
        );
      })}
    </g>
  );
};
type Puff = { q0: number; x: number; y: number; r: number; vx: number; vy: number; life: number };
const PUFFS: Puff[] = (() => {
  const o: Puff[] = [];
  const add = (q0: number, x0: number, x1: number, y: number, n: number, r: number, life: number, seed: number) => { for (let i = 0; i < n; i++) o.push({ q0: q0 + hash(seed + i) * 3, x: lerp(x0, x1, hash(seed * 3 + i * 1.7)), y: y - 40 * hash(seed * 5 + i), r: r * (0.6 + 0.6 * hash(seed * 7 + i)), vx: (hash(seed * 9 + i) - 0.5) * 2.4, vy: -0.6 - 1.2 * hash(seed * 11 + i), life }); };
  add(0.5, -300, 300, -10, 6, 70, 40, 1); // the cracks
  add(3, TX - 90, TX + 90, -20, 5, 90, 50, 2); // TALENT's base
  add(TAL_LAND, TX - 1000, TX - 120, -60, 12, 170, 60, 3); // TALENT's tower lands
  add(2, MX - 80, MX + 80, -380, 3, 70, 40, 4);
  add(5, MX - 80, MX + 80, -190, 3, 70, 40, 5);
  add(16, MX + 60, MX + 320, -40, 6, 140, 60, 6);
  add(19, MX + 40, MX + 260, -40, 6, 140, 60, 7);
  add(1, DX - 110, DX + 110, -10, 4, 60, 30, 8);
  add(19, MX - 80, MX + 80, -60, 4, 110, 50, 9);
  return o;
})();
const Dust: React.FC<{ t: number }> = ({ t }) => {
  if (t < DROP) return null;
  const q = dq(t);
  return (
    <g filter="url(#yc-b30)">
      {PUFFS.map((p, i) => {
        const u = q - p.q0;
        if (u < 0 || u > p.life) return null;
        const a = 0.42 * sm(0, 4, u) * (1 - sm(p.life * 0.35, p.life, u));
        return <circle key={i} cx={p.x + p.vx * u} cy={p.y + p.vy * u} r={p.r * (0.45 + 0.022 * u)} fill="#b8b1a5" opacity={a} />;
      })}
    </g>
  );
};
/** a lumpy pile of rubble growing with k */
const Rubble: React.FC<{ x0: number; x1: number; h: number; k: number; seed: number; tone?: string }> = ({ x0, x1, h, k, seed, tone = "#a29d93" }) => {
  if (k <= 0.01) return null;
  const pts: V[] = [], n = 30;
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x0, x1, u), -h * k * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.55 + 0.45 * hash(seed + i * 1.3))]); }
  return (
    <g>
      <path d={"M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + "Z"} fill={tone} stroke="#2a2927" strokeWidth={2} />
      {Array.from({ length: 70 }, (_, i) => { const u = 0.06 + 0.88 * hash(seed * 3 + i), x = lerp(x0, x1, u), y = -h * k * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.3 + 0.6 * hash(seed * 5 + i)), w = 10 + 14 * hash(i * 2.2); return <rect key={i} x={x - w / 2} y={y - 5} width={w} height={9} fill={mix("#77736c", "#c2beb4", hash(seed + i * 7))} stroke="#2a2927" strokeWidth={1} transform={`rotate(${(hash(i * 3.9 + seed) - 0.5) * 70} ${x} ${y})`} />; })}
      {seed === 1 && Array.from({ length: 16 }, (_, i) => { const u = 0.1 + 0.8 * hash(i * 5.5), x = lerp(x0, x1, u), y = -h * k * 0.5 * hash(i * 1.9); return <path key={`g${i}`} d={`M${x} ${y} l7 -10 l5 12z`} fill="#dfe9f0" opacity={0.8} />; })}
    </g>
  );
};

// ================================================================= supplies, scaffolds, ladders
const Ladder: React.FC<{ a: V; b: V; w?: number }> = ({ a, b, w = 16 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), n: V = [(-dy / L) * w / 2, (dx / L) * w / 2], rungs = Math.floor(L / 22);
  return (
    <g stroke="#9a8462" strokeLinecap="round">
      <line x1={a[0] + n[0]} y1={a[1] + n[1]} x2={b[0] + n[0]} y2={b[1] + n[1]} strokeWidth={3.5} />
      <line x1={a[0] - n[0]} y1={a[1] - n[1]} x2={b[0] - n[0]} y2={b[1] - n[1]} strokeWidth={3.5} />
      {Array.from({ length: rungs }, (_, i) => { const u = (i + 0.5) / rungs, x = a[0] + dx * u, y = a[1] + dy * u; return <line key={i} x1={x + n[0]} y1={y + n[1]} x2={x - n[0]} y2={y - n[1]} strokeWidth={2.4} />; })}
    </g>
  );
};
const Scaffold: React.FC<{ x: number; h: number }> = ({ x, h }) => {
  if (h < 10) return null;
  const top = -h - 26;
  return (
    <g>
      <g stroke="#6d7077" strokeWidth={3}>
        <line x1={x} y1={0} x2={x} y2={top} /><line x1={x + 22} y1={0} x2={x + 22} y2={top} />
        {Array.from({ length: Math.floor(h / 48) + 1 }, (_, i) => <line key={i} x1={x} y1={-i * 48} x2={x + 22} y2={-i * 48} />)}
        {Array.from({ length: Math.floor(h / 48) }, (_, i) => <line key={`d${i}`} x1={x} y1={-i * 48} x2={x + 22} y2={-(i + 1) * 48} strokeWidth={1.6} />)}
      </g>
      <rect x={x - 4} y={top + 20} width={30} height={4} fill="#9a8462" />
    </g>
  );
};
const Supplies: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {/* TALENT: a crate of glass panes */}
    <g transform={`translate(${TX - 190} 0)`}>
      <rect x={-22} y={-26} width={44} height={26} fill="#8b7b62" stroke="#3b3226" strokeWidth={1.4} />
      {[-14, -4, 6].map((x) => <rect key={x} x={x} y={-44} width={9} height={22} fill="url(#tw-glass)" stroke="#5b6670" strokeWidth={1} />)}
    </g>
    {/* DISCIPLINE: cement bags, buckets, a rebar bundle */}
    {t < 400 && (
      <g transform={`translate(${DX + 150} 0)`}>
        {[0, 1, 2].map((k) => <path key={k} d={`M${-18 + (k % 2) * 6} ${-10 - k * 10} q 0 -6 6 -6 h 26 q 6 0 6 6 v 8 q 0 2 -6 2 h -26 q -6 0 -6 -2z`} fill="#c9c4b5" stroke="#5a554a" strokeWidth={1.2} />)}
        {t > 296 && Array.from({ length: Math.max(0, 3 - Math.floor((t - 302) / 32)) }, (_, k) => <g key={`b${k}`} transform={`translate(${22 + k * 18} -18)`}><path d="M-8 0 L-6 17 L6 17 L8 0Z" fill="#7a7d84" stroke="#2c2e32" strokeWidth={1.2} /><ellipse cx={0} cy={0.5} rx={8} ry={2} fill="#a9a8a2" /></g>)}
      </g>
    )}
    {t < 300 && <g stroke="#3a3a3e" strokeWidth={2.5}>{[0, 1, 2, 3].map((k) => <line key={k} x1={DX + 120} y1={-3 - k * 3} x2={DX + 230} y2={-3 - k * 3 - 6} />)}</g>}
    {/* MOTIVATION: a messy brick pile */}
    <g transform={`translate(${MX + 118} 0)`}>
      {Array.from({ length: 16 }, (_, i) => { const x = -40 + (i % 5) * 18 + (hash(i) - 0.5) * 8, y = -8 - Math.floor(i / 5) * 9; return <rect key={i} x={x} y={y} width={18} height={8} fill={["#8f8f95", "#606067", "#a7a59d"][i % 3]} stroke="#2e2d2a" strokeWidth={1} transform={`rotate(${(hash(i * 3) - 0.5) * 24} ${x + 9} ${y + 4})`} />; })}
    </g>
    {/* bricks he dropped when he quit */}
    {t > 330 && [0, 1, 2, 3].map((k) => <rect key={k} x={MX - 60 + k * 34} y={-8} width={18} height={8} fill="#a7a59d" stroke="#2e2d2a" strokeWidth={1} transform={`rotate(${20 * (hash(k) - 0.5)} ${MX - 51 + k * 34} -4)`} />)}
  </g>
);

// ================================================================= the screen layer
const LABEL_FS = 38;
const Label: React.FC<{ at: V; text: string; a?: number; hero?: boolean }> = ({ at, text, a = 1, hero }) => {
  if (a < 0.02 || at[1] < 300 || at[1] > 1880 || at[0] < -20 || at[0] > 1100) return null;
  const w = capsW(text, LABEL_FS) * 0.92, x = clamp(at[0], w / 2 + 16, 1064 - w / 2);
  return <text x={x} y={at[1]} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={LABEL_FS} letterSpacing={2.5} fill={hero ? "#ffffff" : "#e2e2e6"} stroke="#000" strokeWidth={7} paintOrder="stroke" opacity={a}>{text}</text>;
};
/** feelings above a head (screen space) */
const Feel: React.FC<{ t: number; head: V; z: number; emo: Actor["emo"]; flip?: boolean; seed: number }> = ({ t, head, z, emo, flip, seed }) => {
  const k = clamp(z * 1.05, 0.8, 1.9), out: React.ReactNode[] = [];
  const R = 12 * k;
  if (emo.sweat) {
    for (let i = 0; i < 3; i++) {
      const per = 13, ph = (t + i * per / 3 + seed * 5) % per / per, hs = hash(Math.floor((t + i * per / 3) / per) * 3.1 + i + seed), side = (hs < 0.5 ? -1 : 1) * (0.7 + 0.6 * Math.abs(hs - 0.5));
      const x = head[0] + side * R * 1.5 + side * 26 * k * ph, y = head[1] - R * 0.9 - 20 * k * ph + 60 * k * ph * ph;
      out.push(<path key={`s${i}`} d={`M${x} ${y - 7 * k} Q${x + 4.5 * k} ${y} ${x} ${y + 3.5 * k} Q${x - 4.5 * k} ${y} ${x} ${y - 7 * k}Z`} fill="#d8ecf7" stroke="#1a2a36" strokeWidth={1} opacity={emo.sweat * (1 - ph)} />);
    }
  }
  if (emo.breath) {
    for (let i = 0; i < 2; i++) {
      const per = 11, ph = ((t + i * 5.5) % per) / per, dir = flip ? -1 : 1;
      out.push(<circle key={`b${i}`} cx={head[0] + dir * (R * 1.3 + 22 * k * ph)} cy={head[1] + R * 0.4 - 6 * k * ph} r={(4 + 9 * ph) * k} fill="#f4f4f4" opacity={emo.breath * 0.7 * (1 - ph)} />);
    }
  }
  if (emo.bang) {
    const b = 1 + 0.12 * Math.abs(Math.sin(t * 0.5)), x = head[0] + 4 * Math.sin(t * 1.7), y = head[1] - 54 * k;
    out.push(
      <g key="bang" transform={`translate(${x} ${y}) scale(${(k * b).toFixed(3)})`} opacity={emo.bang}>
        <path d="M-6 -30 L6 -30 L4 2 L-4 2Z" fill="#fff" stroke="#000" strokeWidth={3} strokeLinejoin="round" />
        <circle cx={0} cy={12} r={5.5} fill="#fff" stroke="#000" strokeWidth={3} />
      </g>,
    );
  }
  if (emo.q) {
    const y = head[1] - 50 * k + 3 * Math.sin(t * 0.3);
    out.push(<text key="q" x={head[0] + 6} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={46 * k} fill="#fff" stroke="#000" strokeWidth={6} paintOrder="stroke" opacity={emo.q}>?</text>);
  }
  if (emo.zzz) {
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.025 + i / 3) % 1);
      out.push(<text key={`z${i}`} x={head[0] + 14 * k + 26 * k * ph} y={head[1] - 18 * k - 56 * k * ph} fontFamily={SANS} fontWeight={900} fontSize={(18 + 16 * ph) * k} fill="#fff" stroke="#000" strokeWidth={5} paintOrder="stroke" opacity={emo.zzz * Math.sin(Math.PI * ph)}>z</text>);
    }
  }
  return <g>{out}</g>;
};
/** MOTIVATION's gold HYPE burst */
const Hype: React.FC<{ t: number; at: V; z: number }> = ({ t, at, z }) => {
  const i = HYPE_AT.findIndex((a) => t >= a && t < a + 22);
  if (i < 0) return null;
  const u = (t - HYPE_AT[i]) / 22, pop = u < 0.3 ? 0.6 + 0.55 * Math.sin((u / 0.3) * Math.PI * 0.6) : 1, a = 1 - sm(0.7, 1, u);
  const k = clamp(z * 1.05, 0.8, 1.6) * (i === 2 ? 0.8 : 1);
  const x = at[0] - 110 * k, y = at[1] - 10 * k;
  return (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${(pop * k).toFixed(3)})`}>
      {Array.from({ length: 10 }, (_, r) => { const an = (r / 10) * Math.PI * 2; return <line key={r} x1={Math.cos(an) * 46} y1={Math.sin(an) * 30} x2={Math.cos(an) * (64 + 20 * u)} y2={Math.sin(an) * (42 + 14 * u)} stroke={GOLD} strokeWidth={4} strokeLinecap="round" />; })}
      <text x={0} y={14} textAnchor="middle" fontFamily={`Impact, ${SANS}`} fontWeight={900} fontSize={46} fill={GOLD} stroke="#000" strokeWidth={6} paintOrder="stroke" letterSpacing={2}>HYPE</text>
    </g>
  );
};
/** the persistent top text + the red countdown */
const TopText: React.FC<{ t: number; hud: boolean }> = ({ t, hud }) => {
  if (!hud) return null;
  const l1 = "WHOSE TOWER SURVIVES?", fs1 = Math.min(72, 990 / capsW(l1, 1));
  const n = countdown(t), next = t >= NEXT_AT;
  const l2 = next ? "NEXT EARTHQUAKE IN 365 DAYS" : `EARTHQUAKE IN ${n} ${n === 1 ? "DAY" : "DAYS"}`;
  const fs2 = Math.min(56, 960 / capsW(l2, 1));
  // flashes: each beep pops the line; 0 glows steadily; the reset pops once
  const beep = BEEPS.reduce((m, b) => Math.max(m, t >= b ? Math.exp(-(t - b) / 5) : 0), 0) * (t < DROP ? 1 : 0);
  const reset = t >= NEXT_AT ? Math.exp(-(t - NEXT_AT) / 6) : 0;
  const pulse = t >= 450 && t < 549 ? 0.3 + 0.3 * Math.abs(Math.sin(t * 0.2)) : t >= 549 && t < NEXT_AT ? 0.6 : 0;
  const pop = 1 + 0.22 * beep + 0.15 * reset;
  const qk = quake(t), jx = qk * 6 * jit(t, 2, 5), jy = qk * 4 * jit(t, 5, 6);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={400} fill="url(#tw-topfade)" />
      <text x={540} y={150} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs1} letterSpacing={0.5} fill={WHITE} stroke="#000" strokeWidth={10} paintOrder="stroke">{l1}</text>
      <g transform={`translate(${540 + jx} ${238 + jy}) scale(${pop.toFixed(3)})`}>
        {(pulse + beep) > 0.02 && <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs2} fill={RED} opacity={Math.min(1, pulse + beep)} filter="url(#yc-b16)">{l2}</text>}
        <text x={0} y={0} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs2} letterSpacing={0.5} fill={RED} stroke="#000" strokeWidth={8} paintOrder="stroke">{l2}</text>
      </g>
    </g>
  );
};
const parts = (s: string) => s.split(/(\{[rg]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: q[1] === "r" ? RED : GOLD } : { w: q, c: WHITE }));
const plain = (s: string) => parts(s).map((p) => p.w).join("");
const Caption: React.FC<{ t: number; l: { a: number; b: number; s: string }; y: number }> = ({ t, l, y }) => {
  if (t < l.a || t > l.b) return null;
  const fs = Math.min(84, 980 / capsW(plain(l.s), 1)), op = sm(l.a, l.a + 5, t) * (1 - sm(l.b - 6, l.b, t));
  const pop = lerp(0.7, 1, clamp(1 - Math.exp(-(t - l.a) / 3) * Math.cos((t - l.a) * 0.5)));
  return (
    <g opacity={op} transform={`translate(540 ${y}) scale(${pop.toFixed(3)}) translate(-540 ${-y})`}>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={11} paintOrder="stroke">
        {parts(l.s).map((p, i) => <tspan key={i} fill={p.c}>{p.w}</tspan>)}
      </text>
    </g>
  );
};

// ================================================================= birds (scatter with the tremors)
const BIRDS = Array.from({ length: 7 }, (_, i) => ({ x: -200 + i * 70 + hash(i) * 40, y: -1150 - hash(i * 3) * 160, ph: hash(i * 5) * 6 }));
const Birds: React.FC<{ t: number }> = ({ t }) => {
  if (t < 380 || t > 560) return null;
  const flee = sm(470, 540, t);
  return (
    <g stroke="#1c1c20" strokeWidth={3} fill="none" strokeLinecap="round">
      {BIRDS.map((b, i) => {
        const x = b.x + Math.sin(t * 0.03 + b.ph) * 30 + flee * (i % 2 ? 1 : -1) * (300 + 200 * hash(i)) , y = b.y - flee * (260 + 120 * hash(i * 2)) + Math.sin(t * 0.05 + i) * 10;
        const w = Math.sin(t * (0.5 + 0.6 * flee) + b.ph) * 8;
        return <path key={i} d={`M${x - 12} ${y - w} Q${x - 5} ${y - 4} ${x} ${y} Q${x + 5} ${y - 4} ${x + 12} ${y - w}`} opacity={1 - sm(530, 560, t)} />;
      })}
    </g>
  );
};

// ================================================================= the scene
const lightMatrix = (n: number, g: number) => {
  const r = (1 - 0.6 * n) * (1 + 0.1 * g), gg = (1 - 0.56 * n) * (1 + 0.02 * g), b = (1 - 0.42 * n) * (1 - 0.12 * g);
  return `${r} 0 0 0 ${0.01 * n} 0 ${gg} 0 0 ${0.015 * n} 0 0 ${b} 0 ${0.04 * n} 0 0 0 1 0`;
};
export type SceneOpts = { hud?: boolean; cam?: Cam; tOverride?: Partial<{ tower: number }> };
export const TowerScene: React.FC<{ t: number; hud?: boolean; cam?: Cam; labels?: boolean }> = ({ t, hud = true, cam: camO, labels = true }) => {
  const cam = camO ?? camAt(t);
  const [sx, sy] = camO ? [0, 0] : shakeAt(t);
  const { c, z } = cam;
  const W = `translate(${540 + sx} ${960 + sy}) scale(${z}) translate(${-c[0]} ${-c[1]})`;
  const S = (p: V): V => [(p[0] - c[0]) * z + 540 + sx, (p[1] - c[1]) * z + 960 + sy];
  const horizon = S([0, -38])[1];
  const night = 1 - daylight(t), gol = golden(t) * (t > 690 && t < 860 ? 1.3 : 0.6);
  const A = actors(t);
  const q = dq(t), after = t >= DROP;
  const xr = sm(698, 730, t) * (1 - sm(848, 872, t));

  // TALENT tower state
  const n = talFloors(t), crown = talCrown(t), flag = talFlag(t), flex = after ? () => 0 : talFlex(t);
  const fall = (() => { if (!after) return { ang: 0, crack: 0, landed: false }; const u = clamp((q - 3.5) / (TAL_LAND - 3.5)); return { ang: -90 * Math.pow(u, 2.3) + (q < 3.5 ? 1.2 * Math.sin(q * 2.4) * (q / 3.5) : 0), crack: clamp(q / 4), landed: q >= TAL_LAND }; })();
  const piv = TAL_PIVOT, lb = Math.max(0, q - TAL_LAND), bounce = fall.landed ? Math.exp(-lb / 4) * Math.abs(Math.sin(lb * 0.8)) : 0;
  const talBody = (glow: boolean) => {
    if (!after) return <g transform={`translate(${TX} 0)`}><TalentTower t={t} n={n} crown={crown} flag={flag} night={night} glow={glow} flex={flex} poleSway={flex(1100) - flex(950)} /></g>;
    if (glow) return null;
    const rot = (a: number, dx = 0, dy = 0, from = 0, to = TAL_N, noGround = false) => (
      <g transform={`translate(${dx} ${dy}) rotate(${a.toFixed(2)} ${piv[0]} ${piv[1]})`}>
        <g transform={`translate(${TX} 0)`}><TalentTower t={t} n={TAL_N} crown={1} flag={1} night={0} glow={false} flex={() => 0} crack={fall.crack} from={from} to={to} noGround={noGround} /></g>
      </g>
    );
    if (!fall.landed) return rot(fall.ang);
    const sep = clamp(lb / 5);
    return (
      <g>
        {t >= 862 && <g transform={`translate(${TX} 0)`}><TalentTower t={t} n={talRebuild(t)} crown={0} flag={0} night={0} glow={false} flex={() => 0} /></g>}
        {lb < 4 && <g opacity={1 - lb / 4}>{rot(-90, 0, 0, 0, 6)}</g>}
        {rot(-90 + 2.5 * bounce, -8 * sep, -10 * bounce, 6, 12)}
        {rot(-90 - 3 * bounce, -26 * sep, -16 * bounce, 12, TAL_N)}
      </g>
    );
  };
  // the ground storey's jagged stump after the snap
  const stump = after && t < 864 ? (
    <g transform={`translate(${TX} 0)`}>
      <path d={`M${-talHW(14)} ${-TAL_PLINTH} L${-talHW(14)} ${-TAL_PLINTH - 12} L-50 ${-TAL_PLINTH - 6} L-20 ${-TAL_PLINTH - 16} L20 ${-TAL_PLINTH - 5} L50 ${-TAL_PLINTH - 13} L${talHW(14)} ${-TAL_PLINTH - 8} L${talHW(14)} ${-TAL_PLINTH}Z`} fill="#bdb9ae" stroke="#2a2927" strokeWidth={1.5} />
    </g>
  ) : null;

  // MOTIVATION sections
  const mf = motFloors(t);
  const motTower = (
    <g>
      {[0, 1, 2].map((j) => {
        const built = clamp(mf - 5 * j, 0, 5) * (MOT_SEC_H / 5) * (j === 0 && after ? 1 - 0.74 * sm(18, 28, q) : 1);
        if (built <= 0) return null;
        const T = motSecT(t, j);
        let tr = `translate(${T.x.toFixed(1)} ${T.y.toFixed(1)}) rotate(${T.a.toFixed(2)})`, op = 1;
        if (T.fall) {
          const f = T.fall;
          tr = `translate(${f.off[0].toFixed(1)} ${f.off[1].toFixed(1)}) rotate(${f.ang.toFixed(2)} ${f.piv[0].toFixed(1)} ${f.piv[1].toFixed(1)}) ` + tr;
          op = 1 - f.k;
          if (op <= 0.01) return null;
        }
        const nextBuilt = j < 2 && mf > 5 * (j + 1) + 0.01 && !(j === 0 && after && q > 18);
        return <g key={j} transform={tr} opacity={op}><MotSection j={j} built={built} cracked={after && j === 0 && q < 18 ? clamp(q / 6) : 0} />{nextBuilt && <MotJoint j={j} />}</g>;
      })}
    </g>
  );
  const motRubK = after ? Math.max(sm(16, 20, q) * 0.7, sm(19, 23, q)) : 0;
  const talRubK = fall.landed ? sm(TAL_LAND, TAL_LAND + 3, q) : 0;

  // DISCIPLINE's tower group (the tower, the scaffold, and himself when on top) rotates about its base
  const dAng = disAng(t), hD = disH(t);
  const disGold = sm(652, 700, t) * 0.55 + sm(800, 836, t) * 0.45;
  const onTop = t >= 398 && t < 870;
  const disGroup = (inner: React.ReactNode) => <g transform={`rotate(${dAng.toFixed(3)} ${DX} 0)`}>{inner}</g>;

  // actors
  const figOf = (a: Actor, key: string) => {
    if (a.hidden) return null;
    const hero = !!a.hero;
    return (
      <g key={key}>
        {a.back}
        <Fig {...a.st} color={hero ? HERO : GREYF} core={hero ? "#ffffff" : "#c9c9ce"} glow={hero ? 1 : 0} look={a.look as never} t={t} />
        {(a.look as { glasses?: boolean })?.glasses && <Shades st={a.st} />}
        {a.front}
      </g>
    );
  };
  const headS = (a: Actor): V => {
    const j = solve(a.st.pose), h = j.head, s = a.st.s, r = (a.st.rot ?? 0) * Math.PI / 180;
    const lx = h[0] * Math.cos(r) - h[1] * Math.sin(r), ly = h[0] * Math.sin(r) + h[1] * Math.cos(r);
    let w: V = [a.st.x + (a.st.flip ? -1 : 1) * lx * s, a.st.y + ly * s];
    if (a.hero && onTop) { const ar = (dAng * Math.PI) / 180, dx = w[0] - DX, dy = w[1]; w = [DX + dx * Math.cos(ar) - dy * Math.sin(ar), dx * Math.sin(ar) + dy * Math.cos(ar)]; }
    return S(w);
  };

  const hm = hammockAt(t, talFlex(t));
  const showHammock = !after && crown > 0.6;
  const SW = ["NO TIME", "BAD BRICKS", "MONDAY"];
  const si = SIGN_FLIPS.filter((f) => t >= f + 3).length, inFlip = SIGN_FLIPS.findIndex((f) => t > f - 3 && t < f + 3);
  const signWords = (): [string, string] => (inFlip >= 0 ? [SW[inFlip], SW[inFlip + 1]] : [SW[si], SW[si]]);
  const signFlip = inFlip >= 0 ? clamp((t - SIGN_FLIPS[inFlip] + 3) / 6) : 0;
  const sw = signWords();

  const world = (
    <g>
      <Birds t={t} />
      <Surface t={t} />
      <Soil t={t} />
      <SoftSoil t={t} reveal={xr} />
      <Pit t={t} />
      <Foundation t={t} reveal={xr} />
      <Supplies t={t} />
      {/* EXCUSES' corner */}
      <g transform={`translate(${EX} 0)`}><BrickPile moss={mossAt(t)} t={t} /></g>
      {(!after || q < TAL_LAND) && <g transform={`translate(${EX_SIGN} 0) rotate(${after ? -30 * clamp(q / 20) : 0}) scale(1.6)`}><Sign words={sw} flip={signFlip} /></g>}
      {(!after || q < TAL_LAND) && <g transform={`translate(${EX_CHAIR} 0)`}><FoldChair /></g>}
      <g transform={`translate(${EX_TABLE} 0)`}><TableGlass rattle={t < DROP ? trem(t) * 2 : quake(t) * 2} t={t} tipped={after ? clamp(q / 6) : 0} /></g>
      <Heap t={t} dent={after && q > 20 ? 1 : 0} />
      {/* ladders */}
      {t >= 160 && t < 252 && <Ladder a={[PIT.x1 - 14, 150]} b={[PIT.x1 - 4, -40]} />}
      {t >= 108 && (!after || q < 4) && <Ladder a={[MX - 110, 0]} b={[MX - 64, -Math.max(120, Math.min(570, mf * 38 + 20))]} />}
      {/* the towers */}
      <TalPlinth key="pl" />
      {talBody(false)}
      {stump}
      {motTower}
      {disGroup(<g><g transform={`translate(${DX} 0)`}><DisciplineTower h={hD} t={t} gold={disGold} /></g>{t >= 396 && <Scaffold x={DX + 104} h={hD} />}</g>)}
      <Rubble x0={TX - 520} x1={TX - 110} h={110} k={talRubK} seed={1} />
      <Rubble x0={MX + 40} x1={MX + 330} h={74} k={motRubK} seed={2} tone="#7d7c77" />
      <Rubble x0={MX - 95} x1={MX + 95} h={58} k={after ? sm(20, 28, q) : 0} seed={3} tone="#8d8b85" />
      <Pebbles t={t} />
      {showHammock && <path d={`M${hm.a[0]} ${hm.a[1]} Q${hm.mid[0]} ${hm.mid[1] + 22} ${hm.b[0]} ${hm.b[1]}`} stroke="#d9d2bf" strokeWidth={7} fill="none" />}
      {showHammock && <path d={`M${hm.a[0]} ${hm.a[1]} Q${hm.mid[0]} ${hm.mid[1] + 22} ${hm.b[0]} ${hm.b[1]}`} stroke="#9c947f" strokeWidth={2} fill="none" strokeDasharray="5 4" />}
    </g>
  );
  const needGrade = night > 0.02 || gol > 0.02;
  return (
    <g>
      <defs>
        <TowerDefs />
        <linearGradient id="tw-topfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.62} /><stop offset="0.7" stopColor="#000" stopOpacity={0.25} /><stop offset="1" stopColor="#000" stopOpacity={0} /></linearGradient>
        {needGrade && <filter id="tw-grade" x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={lightMatrix(night, gol)} /></filter>}
      </defs>
      <Sky t={t} horizon={horizon} cam={cam} />
      <g filter={needGrade ? "url(#tw-grade)" : undefined}>
        <g transform={`translate(${540 + sx} ${S([0, 0])[1]}) scale(${(1 + (z - 1) * 0.3).toFixed(4)}) translate(${-c[0]} 0)`}><FarLand t={t} cam={cam} /></g>
      </g>
      <g transform={W}>
        <g filter={needGrade ? "url(#tw-grade)" : undefined}>{world}</g>
        {/* lit windows above the night grade */}
        {night > 0.02 && talBody(true)}
        {/* the builders */}
        {figOf(A.tal, "tal")}
        {figOf(A.mot, "mot")}
        {figOf(A.exc, "exc")}
        {onTop ? disGroup(figOf(A.dis, "dis")) : figOf(A.dis, "dis")}
        <Chunks t={t} />
        <Dust t={t} />
      </g>
      {/* screen layer: labels, feelings, bubbles */}
      {(() => {
        const L: React.ReactNode[] = [];
        const list: [Actor, string, number][] = [[A.exc, "exc", 1], [A.tal, "tal", 2], [A.dis, "dis", 3], [A.mot, "mot", 4]];
        for (const [a, k, seed] of list) {
          if (a.hidden) continue;
          const h = headS(a), lift = 12 * FS * z + 30;
          const sym = a.emo.bang || a.emo.q || a.emo.zzz;
          L.push(<Feel key={`f${k}`} t={t} head={h} z={z} emo={a.emo} flip={a.st.flip} seed={seed} />);
          L.push(<Label key={`l${k}`} at={[h[0], h[1] - lift - (sym ? 70 * clamp(z, 0.8, 1.6) : 0)]} text={a.label} hero={a.hero} a={!labels || (t > 690 && t < 790) ? 0 : 1} />);
        }
        return L;
      })()}
      <Hype t={t} at={headS(A.mot)} z={z} />
      {/* one bubble at a time */}
      <Bubble l={LINES.where} t={t} head={[headS(A.tal)[0], headS(A.tal)[1] - 56]} minY={330} />
      <Thought l={LINES.notYet} t={t} head={headS(A.dis)} at={[headS(A.dis)[0] - 250, headS(A.dis)[1] - 150]} gold />
      <Bubble l={LINES.tooSlow} t={t} head={headS(A.tal)} minY={330} box={[clamp(headS(A.tal)[0] + 300, 230, 850), headS(A.tal)[1] + 40]} />
      <Bubble l={LINES.fine} t={t} head={headS(A.tal)} minY={330} box={[clamp(headS(A.tal)[0] - 270, 200, 850), headS(A.tal)[1] + 60]} />
      <Bubble l={LINES.waited} t={t} head={headS(A.exc)} minY={330} />
      <Caption t={t} l={CAPS.nobody} y={470} />
      <Caption t={t} l={CAPS.which} y={420} />
      <TopText t={t} hud={hud} />
    </g>
  );
};

/** TALENT's sunglasses, in the figure's own frame */
const Shades: React.FC<{ st: { x: number; y: number; s: number; flip?: boolean; rot?: number; pose: Parameters<typeof solve>[0] } }> = ({ st }) => {
  const j = solve(st.pose), c = j.head, dx = c[0] - j.neck[0], dy = c[1] - j.neck[1], nn = Math.hypot(dx, dy) || 1;
  const u: V = [dx / nn, dy / nn], f: V = [-u[1], u[0]], R = 31.6;
  const at = (a: number, b: number): V => [c[0] + f[0] * a * R + u[0] * b * R, c[1] + f[1] * a * R + u[1] * b * R];
  const lens = [at(0.15, 0.32), at(1.12, 0.3), at(1.06, -0.08), at(0.3, -0.1)];
  return (
    <g transform={`translate(${st.x.toFixed(1)} ${st.y.toFixed(1)}) scale(${((st.flip ? -1 : 1) * st.s).toFixed(4)} ${st.s.toFixed(4)}) rotate(${(st.rot ?? 0).toFixed(2)})`}>
      <path d={`M${at(-0.95, 0.3).join(" ")} L${at(0.2, 0.3).join(" ")}`} stroke="#141416" strokeWidth={6} />
      <path d={"M" + lens.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L") + "Z"} fill="#111114" stroke="#000" strokeWidth={3} />
      <path d={`M${at(0.45, 0.22).join(" ")} L${at(0.8, 0.2).join(" ")}`} stroke="#ffffff" strokeWidth={4} opacity={0.7} />
    </g>
  );
};
export { bump, INK, toScreen };
