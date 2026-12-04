// "HARD WORK BEATS TALENT" — the karate final. One arena, 840 frames = 28 s, neon fighters on a charcoal stage.
// Script: SCRIPT-karate-final.md. Music FUNK UNIVERSO from 0:00 (build 240-525, near-silence 549-600, DROP 600).
// Stage camera only (pushes, pulls, a follow, slow motion, ONE mild shake at the KO). Timeline + sound cues: Film.tsx.
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { inertia } from "../../kit/motion";
import { A, BEAT, DROP, FB, GOLD, RED, WHITE, crowdMood, fmt, mix, sm } from "./tl";
import { Fighter, KP, LOOK_YOU_TRAIN, Placed, solveK, toWorld, velOf } from "./rig";
import {
  FLOOR, FLY_EXT, FS, HITS, KEY_A, MAW_EXT, S_F, STANCE, T_X2_SHOW, YOU_DOWN_X, beltAt, jw, refAt, talentAt, youAt,
} from "./moves";
import { RUN_STRIDE, run } from "../../kit/hero";
import { ArenaDefs, Barrier, Beams, Confetti, FIXTURES, Judges, Roof, Shadow, Stands, Tatami, lightOn } from "./arena";
import { Bubble, Caption, Count, Counter, Mark, NameTag, RewindFx, Scoreboard, TopLine } from "./hud";
import { FlashPanels, PB, dayCount, panelCam } from "./flash";

const S0: V = [540, 1150];
type Cam = { z: number; c: V };

// ---------------------------------------------------------------- the action clock incl. the two rewinds + the replay
const RW1 = BEAT.rewind, RW2 = BEAT.replay;
/** action time shown at film frame t */
export const actionAt = (t: number) => {
  if (t >= RW1[0] && t < RW1[1] + 4) { const k = clamp((t - RW1[0]) / (RW1[1] - RW1[0])); return lerp(A(RW1[0]), A(30), ease.in(k)); }
  if (t >= RW2[0] && t < RW2[1]) { const k = clamp((t - RW2[0]) / (RW2[1] - RW2[0])); return lerp(A(RW2[0]), A(597), ease.inOut(k)); }
  if (t >= RW2[1]) { const k = clamp((t - RW2[1]) / (839 - RW2[1])); return lerp(A(597), KEY_A.S_KO + 1.2, ease.out(k)); } // ends 1.2 f after contact = frame 0's phase
  return A(t);
};
/** the replay is shown from the reverse angle (mirrored world) so the end frame matches frame 0 with roles swapped */
export const mirrored = (t: number) => t >= (RW2[0] + RW2[1]) / 2;

// ---------------------------------------------------------------- camera
const midX = (a: number) => (talentAt(a).st.x + youAt(a).st.x) / 2;
const smMid = (t: number) => { let s = 0; for (let k = 0; k < 5; k++) s += midX(A(Math.max(0, t - k * 3))); return s / 5; };
const P0 = (() => { const h = HITS[0].at; return h; })(); // frame-0 contact (Talent's heel on YOU's head)
const P1 = HITS[HITS.length - 1].at; // the KO contact (YOU's heel on Talent's head)
const MX = (P0[0] + P1[0]) / 2; // mirror axis for the replay: the KO contact lands where the frame-0 contact was
const CAM0: Cam = { z: 1.12, c: [P0[0] - 80, 1126] };
const camReplay: Cam = { z: CAM0.z, c: [CAM0.c[0] + (2 * MX - P1[0] - P0[0]), CAM0.c[1] + (P1[1] - P0[1])] };
type Shot = { t: number; d: number; f: (t: number) => Cam };
const T_LAND_X = talentAt(KEY_A.S_KO + 60).st.x - 120, Y_LAND_X = youAt(KEY_A.S_KO + 60).st.x;
const SHOTS: Shot[] = [
  { t: 0, d: 1, f: (t) => ({ z: lerp(CAM0.z, 1.06, ease.out(clamp(t / 34))), c: [lerp(CAM0.c[0], smMid(t), ease.inOut(clamp(t / 34))), lerp(CAM0.c[1], 1150, ease.out(clamp(t / 34)))] }) },
  { t: 34, d: 4, f: (t) => ({ z: 1.06, c: [smMid(t), 1150] }) },
  { t: 128, d: 12, f: () => ({ z: 1.16, c: [HITS[5].at[0] - 130, 1110] }) },
  { t: 152, d: 18, f: (t) => ({ z: 0.94, c: [lerp(HITS[5].at[0], (T_X2_SHOW + YOU_DOWN_X) / 2 - 40, ease.inOut(clamp((t - 152) / 30))), 1150] }) },
  { t: 186, d: 18, f: () => ({ z: 0.84, c: [(T_X2_SHOW + YOU_DOWN_X) / 2 - 120, 1120] }) },
  // the present: starts on the panel-B mapping (seamless), opens wide
  { t: BEAT.back - 8, d: 1, f: (t) => { const pc = panelCam("B", BEAT.back - 9); const m: Cam = { z: pc.z, c: [pc.c[0], pc.c[1] + (S0[1] - (PB.y0 + PB.y1) / 2) / pc.z] }; void t; return m; } },
  { t: BEAT.back - 7, d: 22, f: () => ({ z: 0.9, c: [(T_X2_SHOW + YOU_DOWN_X) / 2 + 40, 1150] }) },
  { t: 476, d: 44, f: () => ({ z: 1.14, c: [YOU_DOWN_X - 140, 1126] }) },
  { t: 524, d: 16, f: (t) => ({ z: 1.0, c: [smMid(t), 1150] }) },
  { t: 552, d: 8, f: (t) => ({ z: 1.07, c: [smMid(t), 1150] }) },
  { t: 584, d: 12, f: (t) => ({ z: 0.98, c: [smMid(t) + 20, 1150] }) },
  { t: 598, d: 16, f: () => ({ z: 1.06, c: [P1[0] + 140, 1110] }) },
  { t: 626, d: 30, f: () => ({ z: 0.86, c: [(T_LAND_X + Y_LAND_X) / 2 - 110, 1130] }) },
  { t: 690, d: 34, f: () => ({ z: 0.72, c: [(T_LAND_X + Y_LAND_X) / 2 - 10, 1080] }) },
  { t: RW2[0] + 4, d: 14, f: () => camReplay },
];
export const camAt = (t: number): Cam => {
  let i = 0;
  while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t) i++;
  const s = SHOTS[i], cur = s.f(t);
  if (i === 0) return cur;
  const k = inertia(clamp((t - s.t) / s.d));
  if (k >= 1) return cur;
  const prev = SHOTS[i - 1].f(t);
  return { z: lerp(prev.z, cur.z, k), c: [lerp(prev.c[0], cur.c[0], k), lerp(prev.c[1], cur.c[1], k)] };
};
/** the one mild shake: the KO */
const shake = (t: number): V => { const u = (t - BEAT.contact) / 14; if (u < 0 || u > 1) return [0, 0]; const a = 13 * (1 - u) * (1 - u); return [Math.sin(t * 2.6) * a, Math.cos(t * 3.3) * a * 0.6]; };
const layerT = (cam: Cam, d: number, mir: boolean) => {
  const z = 1 + (cam.z - 1) * d, c: V = [S0[0] + (cam.c[0] - S0[0]) * d, S0[1] + (cam.c[1] - S0[1]) * d];
  return `translate(${S0[0]} ${S0[1]}) scale(${z.toFixed(4)}) translate(${(-c[0]).toFixed(2)} ${(-c[1]).toFixed(2)})${mir ? ` translate(${(2 * MX).toFixed(2)} 0) scale(-1 1)` : ""}`;
};
const toScreenD = (cam: Cam, d: number, mir: boolean, w: V): V => {
  const z = 1 + (cam.z - 1) * d, c: V = [S0[0] + (cam.c[0] - S0[0]) * d, S0[1] + (cam.c[1] - S0[1]) * d];
  const x = mir ? 2 * MX - w[0] : w[0];
  return [(x - c[0]) * z + S0[0], (w[1] - c[1]) * z + S0[1]];
};

// ---------------------------------------------------------------- fighters with smears, trails, ghosts
const TRAIL_PTS: (keyof ReturnType<typeof solveK>)[] = ["toeF", "toeN", "wN", "wF"];
const STRIKE_A = HITS.map((h) => h.a);
const Trails: React.FC<{ fsAt: (a: number) => FS; a: number; col: string; min: number }> = ({ fsAt, a, col, min }) => {
  const out: React.ReactNode[] = [];
  if (!STRIKE_A.some((h) => a > h - 7 && a < h + 4)) return null;
  const N = 7, dt = 0.7;
  const fr = Array.from({ length: N }, (_, k) => fsAt(a - k * dt));
  TRAIL_PTS.forEach((nm) => {
    const pts = fr.map((f) => jw(f, nm));
    const sp = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) / dt;
    if (sp < min) return;
    const k = clamp((sp - min) / (min * 1.5));
    const left: V[] = [], right: V[] = [];
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[Math.min(N - 1, i + 1)], dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1;
      const w = 22 * (1 - i / (N - 1)) * k;
      left.push([p[0] - (dy / L) * w, p[1] + (dx / L) * w]); right.push([p[0] + (dy / L) * w, p[1] - (dx / L) * w]);
    }
    const d = `M${left.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")} L${right.reverse().map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")} Z`;
    out.push(<g key={nm}><path d={d} fill={col} opacity={0.5 * k} filter="url(#kt-b6)" /><path d={d} fill="#ffffff" opacity={0.35 * k} /></g>);
  });
  return <g>{out}</g>;
};
const FighterFx: React.FC<{ fsAt: (a: number) => FS; a: number; t: number; trail: string; ghostC: string; op?: number; glow?: number; train?: number }> = ({ fsAt, a, t, trail, ghostC, op = 1, glow = 1, train = 0 }) => {
  const f = fsAt(a), prev = fsAt(a - 1.2);
  // smear ghosts while spinning / flying fast
  const sp = Math.hypot(f.st.x - prev.st.x, f.st.y - prev.st.y) / 1.2 + Math.abs((f.st.sx ?? 1) - (prev.st.sx ?? 1)) * 60;
  const ghosts = sp > 9 ? [1.3, 2.6].map((d, i) => { const g = fsAt(a - d); return <Fighter key={`gh${i}`} st={g.st} pose={g.pose} look={g.look} t={t} ghost={{ color: ghostC, a: 0.16 * clamp((sp - 9) / 12) * (1 - i * 0.4), w: 30 }} />; }) : null;
  return (
    <g opacity={op}>
      {ghosts}
      <Trails fsAt={fsAt} a={a} col={trail} min={20} />
      {train > 0 && train < 1 && <Fighter st={f.st} pose={f.pose} look={LOOK_YOU_TRAIN} t={t} vel={velOf(f.pose, prev.pose)} op={train} />}
      <Fighter st={f.st} pose={f.pose} look={f.look} t={t} vel={velOf(f.pose, prev.pose)} glow={glow} op={train >= 1 ? 0 : 1 - train} />
      {train >= 1 && <Fighter st={f.st} pose={f.pose} look={LOOK_YOU_TRAIN} t={t} vel={velOf(f.pose, prev.pose)} />}
    </g>
  );
};

// ---------------------------------------------------------------- impacts + sweat
const Impacts: React.FC<{ a: number }> = ({ a }) => {
  const out: React.ReactNode[] = [];
  HITS.forEach((h, i) => {
    const u = a - h.a;
    if (u < -0.01 || u > 26) return;
    const col = h.col === "red" ? RED : h.col === "gold" ? GOLD : "#ffffff";
    const [x, y] = h.at, s = h.size;
    if (u < 10) {
      const k = clamp(u / 10), L = (90 + 90 * s) * ease.out(clamp(u / 2.5)) * (1 - k * 0.6), op = 1 - k;
      const spikes = Array.from({ length: 12 }, (_, q) => {
        const ang = (q / 12) * Math.PI * 2 + hash(i * 7 + q) * 0.3, l = L * (0.55 + 0.6 * hash(i * 3 + q * 1.7));
        return `M${(x + Math.cos(ang) * 18).toFixed(1)} ${(y + Math.sin(ang) * 18).toFixed(1)} L${(x + Math.cos(ang) * l).toFixed(1)} ${(y + Math.sin(ang) * l).toFixed(1)}`;
      }).join(" ");
      out.push(<g key={`i${i}`} opacity={op}>
        <circle cx={x} cy={y} r={(50 + 70 * s) * (1 - k * 0.5)} fill={col} opacity={0.55} filter="url(#kt-b16)" />
        <path d={spikes} stroke={col} strokeWidth={10 * s} strokeLinecap="round" filter="url(#kt-b6)" />
        <path d={spikes} stroke="#ffffff" strokeWidth={3.5 * s} strokeLinecap="round" />
        <circle cx={x} cy={y} r={20 * s * (1 - k)} fill="#ffffff" />
      </g>);
    }
    const rk = clamp(u / 14);
    if (rk < 1) out.push(<circle key={`r${i}`} cx={x} cy={y} r={30 + 170 * s * ease.out(rk)} fill="none" stroke={col} strokeWidth={9 * (1 - rk)} opacity={0.85 * (1 - rk)} />);
    // sweat spray: bright streaks flying away from the hit
    if (h.sweat > 0) {
      const n = Math.round(10 + 10 * h.sweat);
      for (let q = 0; q < n; q++) {
        const h1 = hash(i * 31 + q * 1.3), h2 = hash(i * 17 + q * 2.9), h3 = hash(i * 5 + q * 4.1);
        const vx = h.dir * (4 + 9 * h1) * h.sweat, vy = (-7 + 9 * h2) * h.sweat, g = 0.55;
        const uu = u - h3 * 1.5; if (uu <= 0 || uu > 22) continue;
        const px = x + vx * uu, py = y + vy * uu + 0.5 * g * uu * uu, qx = px - vx * 1.6, qy = py - (vy + g * uu) * 1.6;
        const op = 1 - uu / 22;
        out.push(<path key={`s${i}_${q}`} d={`M${qx.toFixed(1)} ${qy.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}`} stroke="#eaf4ff" strokeWidth={4 + 3 * h3} strokeLinecap="round" opacity={op} />);
        if (q % 3 === 0) out.push(<circle key={`sd${i}_${q}`} cx={px} cy={py} r={4 + 3 * h3} fill="#ffffff" opacity={op} />);
      }
    }
  });
  return <g>{out}</g>;
};
/** feet sliding on the tatami: short friction streaks behind each foot */
const SlideFx: React.FC<{ a: number }> = ({ a }) => {
  const f = youAt(a), p = youAt(a - 1);
  const v = (f.st.x - p.st.x);
  if (Math.abs(v) < 5 || f.st.y < FLOOR - 4 || a > KEY_A.KO_T) return null;
  const xs = [jw(f, "aN")[0], jw(f, "aF")[0]];
  return <g opacity={clamp((Math.abs(v) - 5) / 8)}>{xs.map((x, i) => <path key={i} d={`M${x} ${FLOOR + 4 + i * 6} L${x - v * 6} ${FLOOR + 4 + i * 6}`} stroke="#d8e2f4" strokeWidth={4} strokeLinecap="round" opacity={0.7} />)}</g>;
};
/** the gold belt object after the KO */
const BeltObj: React.FC<{ a: number }> = ({ a }) => {
  const b = beltAt(a);
  if (!b) return null;
  const mid: V = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2 + (b.held ? 26 : 6)];
  const d = `M${b.a[0].toFixed(1)} ${b.a[1].toFixed(1)} Q${mid[0].toFixed(1)} ${mid[1].toFixed(1)} ${b.b[0].toFixed(1)} ${b.b[1].toFixed(1)}`;
  const pc: V = [lerp(b.a[0], b.b[0], 0.5), lerp(b.a[1], b.b[1], 0.5) + (b.held ? 13 : 3)];
  return (
    <g>
      <path d={d} stroke={GOLD} strokeWidth={60} fill="none" opacity={0.35} filter="url(#kt-b16)" />
      <path d={d} stroke="#3a2400" strokeWidth={30} fill="none" strokeLinecap="round" />
      <path d={d} stroke={GOLD} strokeWidth={24} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#fff0b8" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} />
      <g transform={`translate(${pc[0]} ${pc[1]}) rotate(${b.spin * 0.3})`}>
        <rect x={-34} y={-28} width={68} height={56} rx={10} fill="#ffe39a" stroke="#fff6d6" strokeWidth={4} />
        <circle cx={0} cy={0} r={14} fill="#c98a00" />
      </g>
    </g>
  );
};
/** ghostly afterimages of the 365 days around him while he gets up */
const AfterImages: React.FC<{ t: number }> = ({ t }) => {
  if (t < 470 || t > 540) return null;
  const y = youAt(A(t)), x0 = y.st.x;
  const list: { at: number; dx: number; lift: number; pose: KP; face: number }[] = [
    { at: 472, dx: -330, lift: 0, pose: run(0.3) as KP, face: -1 },
    { at: 482, dx: 290, lift: 0, pose: { ...MAW_EXT(), fF: [190, -230] }, face: -1 },
    { at: 492, dx: -120, lift: 110, pose: FLY_EXT(), face: -1 },
    { at: 502, dx: 470, lift: 0, pose: STANCE(0.5), face: -1 },
  ];
  void RUN_STRIDE;
  return (
    <g>
      {list.map((g, i) => {
        const u = t - g.at; if (u < 0 || u > 36) return null;
        const a = sm(0, 6, u) * (1 - sm(22, 36, u)), merge = sm(18, 36, u);
        const st: Placed = { x: lerp(x0 + g.dx, x0, merge), y: FLOOR - g.lift * S_F * (1 - merge), s: S_F, face: g.face, sx: g.pose === undefined ? 1 : 1 };
        return (
          <g key={i}>
            <g filter="url(#kt-b16)"><Fighter st={st} pose={g.pose} look={LOOK_YOU_TRAIN} t={t} ghost={{ color: "#8fb6ff", a: 0.55 * a, w: 40 }} /></g>
            <Fighter st={st} pose={g.pose} look={LOOK_YOU_TRAIN} t={t} ghost={{ color: "#d6e6ff", a: 0.28 * a, w: 22 }} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the world (present-day arena + the fight)
const World: React.FC<{ t: number; a: number; cam: Cam; mir: boolean; fightOp: number; train: number; dim: number }> = ({ t, a, cam, mir, fightOp, train, dim }) => {
  const m = crowdMood(t);
  const tf = (x: number) => talentAt(x), yf = (x: number) => youAt(x), rf = (x: number) => refAt(x);
  const T = tf(a), Y = yf(a), R = rf(a);
  const focus = (T.st.x + Y.st.x) / 2;
  const gold = t >= BEAT.contact ? sm(BEAT.contact, BEAT.contact + 30, t) : 0;
  // the attacker is drawn on top: Talent in the opening, YOU from his first block on
  const talentTop = t < BEAT.block - 1;
  // volumetric beams in screen space (top at the truss layer, bottom on the mat)
  const beamTarget = mir ? 2 * MX - focus : focus;
  void beamTarget;
  return (
    <g>
      <g transform={layerT(cam, 0.55, mir)}><Roof t={t} a={a} mir={mir} /></g>
      <g transform={layerT(cam, 0.8, mir)}><Stands t={t} a={a} mir={mir} focusX={focus} /></g>
      <ScreenBeams t={t} a={a} cam={cam} mir={mir} focus={focus} gold={gold} />
      <g transform={layerT(cam, 0.93, mir)}><Barrier t={t} a={a} mir={mir} /><Judges t={t} a={a} erupt={m.erupt} /></g>
      <g transform={layerT(cam, 1, mir)}>
        <Tatami t={t} focusX={focus} pool={Math.max(0.25, lightOn(t, 3))} gold={gold} />
      </g>
      {dim > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#000" opacity={0.45 * dim} />}
      <g transform={layerT(cam, 1, mir)}>
        <g opacity={fightOp}>
          <Shadow x={T.st.x} w={140 * clamp(1 - (FLOOR - T.st.y) / 500)} />
          <Shadow x={Y.st.x} w={140 * clamp(1 - (FLOOR - Y.st.y) / 500)} />
          <Shadow x={R.st.x} w={110} a={0.6} />
          <Fighter st={R.st} pose={R.pose} look={R.look} t={a} vel={velOf(R.pose, rf(a - 1.2).pose)} glow={0.8} />
          <SlideFx a={a} />
          {talentTop && <AfterImages t={t} />}
          {talentTop && <FighterFx fsAt={yf} a={a} t={a} trail="#ffffff" ghostC="#dfe8ff" train={train} />}
          <FighterFx fsAt={tf} a={a} t={a} trail={RED} ghostC="#9aa3b4" />
          {!talentTop && <AfterImages t={t} />}
          {!talentTop && <FighterFx fsAt={yf} a={a} t={a} trail={t > 590 ? GOLD : "#ffffff"} ghostC="#dfe8ff" glow={t > DROP - 4 && t < 700 ? 1.4 : 1} train={train} />}
          <BeltObj a={a} />
          <Impacts a={a} />
        </g>
      </g>
      <g transform={layerT(cam, 1.08, mir)}><Confetti t={t} cx={focus} front={false} /></g>
      <g transform={layerT(cam, 1.15, mir)}><Confetti t={t} cx={focus} front /></g>
    </g>
  );
};
const ScreenBeams: React.FC<{ t: number; a: number; cam: Cam; mir: boolean; focus: number; gold: number }> = ({ t, a, cam, mir, focus, gold }) => {
  const out: React.ReactNode[] = [];
  FIXTURES.forEach((x, i) => {
    const on = lightOn(t, i);
    if (on <= 0.02) return;
    const sweep = gold > 0 ? Math.sin(a * 0.05 + i * 1.7) * 260 * gold : Math.sin(a * 0.012 + i) * 30;
    const top = toScreenD(cam, 0.55, mir, [x, 230]), bot = toScreenD(cam, 1, mir, [focus + (i - 3.5) * 60 + sweep, FLOOR + 20]);
    const w0 = 20 * cam.z, w1 = 230 * cam.z;
    const d = `M${top[0] - w0} ${top[1]} L${top[0] + w0} ${top[1]} L${bot[0] + w1} ${bot[1]} L${bot[0] - w1} ${bot[1]} Z`;
    out.push(<path key={i} d={d} fill={gold > 0.5 && i % 2 === 0 ? "url(#ka-beamG)" : "url(#ka-beam)"} opacity={0.5 * on} filter="url(#kt-b16)" style={{ mixBlendMode: "screen" }} />);
  });
  void Beams;
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- the whole frame
const LINES = {
  easy: { a: 58, b: 106, s: "TOO {r:EASY.}" },
  over: { a: 174, b: 196, s: "IT'S {r:OVER.}" },
};
export const KarateScene: React.FC<{ t: number; hud?: boolean }> = ({ t, hud = true }) => {
  const inFlash = t >= BEAT.flash[0] - 2 && t < BEAT.back + 6;
  const showWorld = t < BEAT.flash[0] + 4 || t >= BEAT.back - 9;
  const a = actionAt(t), mir = mirrored(t);
  const cam0 = camAt(t), [sx, sy] = shake(t);
  const cam: Cam = { z: cam0.z, c: [cam0.c[0] - sx / cam0.z, cam0.c[1] - sy / cam0.z] };
  // the rewind: fighters fade at the end of it; the present fades in over the bottom panel
  const fightOp = t < RW1[0] + 8 ? 1 : t < BEAT.back - 10 ? 1 - sm(RW1[0] + 8, RW1[1], t) : 1;
  const train = t < BEAT.back - 9 ? 0 : 1 - sm(BEAT.back - 2, BEAT.back + 10, t); // training clothes cross-fade into the gi
  const open = sm(BEAT.flash[0] - 2, BEAT.flash[0] + 10, t), close = sm(BEAT.back - 9, BEAT.back + 4, t);
  const R = refAt(a);
  const sc = (w: V) => toScreenD(cam, 1, mir, w);
  const head = (f: FS) => { const j = solveK(f.pose); return toWorld(f.st, j.hip, j.head); };
  const smHead = (fn: (q: number) => FS) => { let s: V = [0, 0]; const ks = [0, 1.5, 3]; for (const k of ks) { const h = head(fn(a - k)); s = [s[0] + h[0] / 3, s[1] + h[1] / 3]; } return s; };
  const tH = sc(smHead(talentAt)), yH = sc(smHead(youAt));
  const labelA = (t < RW1[0] + 4 ? 1 : t < BEAT.back ? 0 : sm(BEAT.back + 4, BEAT.back + 14, t)) * (t >= RW2[0] ? 0 : 1);
  const youGold = t >= BEAT.contact ? sm(BEAT.contact, BEAT.contact + 20, t) : 0;
  const count = (n: number, at: number, until?: number) => <Count key={n} t={t} at={at} n={n} until={until} pos={[clamp(yH[0] + 140, 240, 900), 640]} />;
  const dropFlash = t >= DROP ? Math.exp(-(t - DROP) / 2.5) * 0.22 : 0;
  const koFlash = t >= BEAT.contact + 1 ? Math.exp(-(t - BEAT.contact - 1) / 2.2) * 0.3 : 0;
  const silenceDim = sm(549, 560, t) * (1 - sm(DROP - 2, DROP + 2, t));
  return (
    <g>
      <defs>
        {[4, 6, 16, 30].map((s) => <filter key={s} id={`kt-b${s}`} filterUnits="userSpaceOnUse" x={-20000} y={-20000} width={40000} height={40000}><feGaussianBlur stdDeviation={s} /></filter>)}
        <ArenaDefs />
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="#0c0d11" />
      {showWorld && (
        <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)})`}>
          <World t={t} a={a} cam={cam} mir={mir} fightOp={fightOp} train={train} dim={silenceDim} />
        </g>
      )}
      {inFlash && (
        <g opacity={1 - sm(BEAT.back - 6, BEAT.back + 4, t)}>
          {t < BEAT.flash[0] + 12 && <rect x={0} y={0} width={1080} height={1920} fill="#0c0d11" opacity={open} />}
          <FlashPanels t={t} open={open} close={close} />
        </g>
      )}
      {/* labels + words over the fight */}
      {showWorld && !inFlash && labelA > 0 && (
        <g>
          <NameTag at={[tH[0], tH[1] - 54]} text="TALENT" col="#c3c9d4" a={labelA} tag="5x CHAMPION" tagA={t < BEAT.contact ? 1 : 1 - sm(BEAT.contact, BEAT.contact + 10, t)} />
          <NameTag at={[yH[0], yH[1] - 54]} text="YOU" col={youGold > 0.5 ? GOLD : WHITE} a={labelA * (1 - sm(744, 750, t))} />
        </g>
      )}
      {showWorld && (
        <g>
          <Bubble l={LINES.easy} t={t} head={tH} />
          <Bubble l={LINES.over} t={t} head={tH} />
          <Mark t={t} a={528} b={550} at={[tH[0], tH[1] - 120]} ch="?" />
          <Mark t={t} a={571} b={592} at={[tH[0], tH[1] - 120]} ch="!" />
          <Mark t={t} a={746} b={774} at={[tH[0] + 10, tH[1] - 110]} ch="?" />
          {count(1, BEAT.count1, BEAT.count2 - 1)}{count(2, BEAT.count2, BEAT.earlier[0] - 1)}
          {count(6, BEAT.count6)}{count(7, BEAT.count7)}{count(8, BEAT.count8)}
          <Counter x={540} y={402} label="FLYING KICK: ATTEMPT" value={fmt(1000)} op={sm(BEAT.attempt, BEAT.attempt + 4, t) * (1 - sm(700, 712, t))} fs={44} valCol={t >= BEAT.contact ? GOLD : WHITE} pulse={t >= BEAT.contact ? Math.exp(-(t - BEAT.contact) / 8) : 0} />
        </g>
      )}
      <RewindFx t={t} a={RW1[0]} b={RW1[1] + 2} />
      <RewindFx t={t} a={RW2[0]} b={RW2[1]} />
      {dropFlash > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#ffffff" opacity={dropFlash} />}
      {koFlash > 0.01 && <rect x={0} y={0} width={1080} height={1920} fill="#fff4d6" opacity={koFlash} />}
      {hud && (
        <g>
          <rect x={0} y={0} width={1080} height={330} fill="url(#kt-hudfade)" />
          <TopLine t={t} gold={youGold} />
          <Scoreboard t={t} op={1 - sm(BEAT.earlier[0] + 10, BEAT.earlier[0] + 18, t) + sm(BEAT.back - 6, BEAT.back + 6, t)} />
          <Earlier t={t} />
          <Caption t={t} a={BEAT.caption} l1="HE MISSED THAT KICK" l2="{r:999} TIMES." y={470} />
        </g>
      )}
      <defs>
        <linearGradient id="kt-hudfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#000" stopOpacity={0.75} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></linearGradient>
      </defs>
      {void mix}{void FB}{void R}
    </g>
  );
};

/** "365 DAYS EARLIER" big, then it slides up into the header and becomes the DAY counter */
const Earlier: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = BEAT.earlier;
  const out: React.ReactNode[] = [];
  if (t >= a && t < b) {
    const y = lerp(930, 876, sm(a + 6, a + 14, t)), s = 1, op = sm(a, a + 4, t) * (1 - sm(b - 8, b - 2, t)), k = 0; void k;
    out.push(
      <g key="e" opacity={op} transform={`translate(540 ${y}) scale(${(s * lerp(1.25, 1, ease.out(clamp((t - a) / 6)))).toFixed(3)})`}>
        <text x={0} y={-10} textAnchor="middle" fontFamily={`Impact, "Segoe UI", Arial`} fontSize={130} letterSpacing={6} fill={WHITE} stroke="#000" strokeWidth={14} paintOrder="stroke">365 DAYS</text>
        <text x={0} y={100} textAnchor="middle" fontFamily={`Impact, "Segoe UI", Arial`} fontSize={96} letterSpacing={10} fill={WHITE} stroke="#000" strokeWidth={12} paintOrder="stroke">EARLIER</text>
      </g>,
    );
  }
  if (t >= b - 6 && t < BEAT.back) {
    const op = sm(b - 6, b - 1, t) * (1 - sm(BEAT.back - 8, BEAT.back - 2, t));
    out.push(<Counter key="d" x={540} y={272} label="DAY" value={fmt(dayCount(t))} op={op} fs={70} />);
  }
  return <g>{out}</g>;
};
