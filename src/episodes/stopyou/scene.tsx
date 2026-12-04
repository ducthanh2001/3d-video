// "WHAT WILL STOP YOU?" (SCRIPT-what-stops-you.md, final self-check version) — ONE continuous road, ONE tracking camera,
// 840 frames = 28 s, Power/Weight neon look. Music added later: FUNK UNIVERSO, near-silence 549-600, DROP at 600.
//
// TIMELINE (frames)
//   0-135    FEAR. Frame 0: YOU mid-leap over a chasm that has just cracked open across the road; debris falls; the giant red
//            word FEAR glows deep inside. "WHAT IF YOU FALL?" rises out of the chasm (-8..40, FALL red). He lands 24 on the far
//            lip: back heel slips off the edge, hand plant (28-31), shoulder roll (31-45), up and running by ~54.
//            YOU "SO WHAT." 30-75. The gold DREAM gate is a small light on the horizon ahead.
//   135-270  EXCUSES. The red word drops on the road (132) and inflates into a huge puffy sofa (140-160). Cushion arms shoot out
//            (160-166), yank him onto the seat; he sinks to the waist (171-211), struggles, then slumps: head down, arms dead.
//            "YOU'RE TIRED." 170-205 · "TOMORROW." 205-240. 228 head snaps up, hands push down, rips free (231-240, the cushion
//            arms tear 238), kick 245 (red impact flash): the sofa flies off tumbling, lands upside down behind the road (~269).
//            YOU "NOW." 238-270. He drops to the road (249-257) and runs.
//   270-390  THEM. Grey FAMILY + FRIENDS run in from behind and grab (274): FAMILY his arm, FRIENDS his waist. He leans 45°,
//            slow heavy steps (278-362), their heels plough two furrows. FAMILY "GET A REAL JOB." 280-320 · FRIENDS
//            "BE REALISTIC." 318-355 · YOU "WATCH ME." 350-385. 365 they lose their grip and land sitting; he lurches on.
//   390-549  FAILED. A giant red rubber stamp slams him flat: 398, 428, 455, 478, 498, 515, 529, 540 (red manga flash + dust
//            each). Each slam leaves a red FAILED imprint on the road. First get-up slow and shaking, later ones instant.
//            Counter "FAILED 1 -> 99" under the title. YOU "AGAIN." x3.
//   549-600  SILENCE. The gate is right ahead, big. His grey self (labelled YOU, grey) steps out of the dark and blocks it, arms
//            out (548-572). "YOU'RE NOT ENOUGH." whisper 555-595. YOU still: fists tight, chest heaving (heartbeats 562, 573,
//            583, 591). World dims. No shake.
//   600      DROP. YOU steps into the grey self (594-604); it shatters into ash + sparks blown back down the road; the gate
//            bursts open, gold light floods out, gold flash, THE ONLY SHAKE (600-620). Top line -> "ONLY YOU."
//   620-750  He walks through the gate into the light; the camera pulls back (628-745) to the whole road: the chasm, the
//            upside-down sofa, the two sitting figures, the trail of FAILED imprints, the open gate.
//   750-839  "WHICH ONE IS STOPPING YOU?" 755-815 (STOPPING red). Beyond the gate the road goes on: he runs, the camera comes
//            back in (752-810), a new crack opens (814-830), he leaps: 839 = frame 0 (top line back from 818-834).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { NeonFig } from "../power/neon";
import {
  COUNTS, DROP, GX, LOOP_L, LOOP_T, LT, S, SEAT_Y, SLAMS, SLAM_X, SX, T_KICK, YS, heart, sm, youJ, youState, youWorld,
} from "./you";
import { Cam, FILM, camAt, camTransform, shakeAt, toScreen, viewX } from "./cam";
import { Ash, Chasm, GOLD, Gate, Imprint, ORANGE, RED, Road, SANS, SERIF, Sky, WHITE, WorldDefs, gatePlace } from "./world";
import { Furrows, GreySelf, Shatter, Sofa, Stamp, Tendrils, ThemFig, greyHead, sofaPose, stampState, themHead } from "./foes";
import { Drop, MangaFlash, Puff } from "./fx";

/** YOU at film frame t (the loop tail replays the run-up, shifted one road-length on) */
export const youAt = (t: number): YS => {
  if (t < LOOP_T) return youState(t);
  const s = youState(t - FILM, LOOP_L);
  return { ...s, x: s.x + LOOP_L, pivot: s.pivot ? [s.pivot[0] + LOOP_L, s.pivot[1]] : undefined };
};
const headOf = (st: YS): V => youWorld(st, youJ(st).head);

// ---------------------------------------------------------------- YOU
const You: React.FC<{ t: number; st: YS }> = ({ t, st }) => {
  const ink = Math.max(sm(604, 640, t) * (1 - sm(760, 800, t)), 0.75 * sm(150, 160, t) * (1 - sm(250, 262, t)));
  const fig = (
    <NeonFig x={st.x} y={st.y} pose={st.pose} s={S} color={ORANGE} core="#fff1e0" glow={(st.glow ?? 1) * (t >= 166 && t < 240 ? 1.3 : 0.95)} ink={ink}
      label={{ text: "YOU", color: "#ffb36a", a: st.label ?? 1 }} />
  );
  let g = fig;
  if (st.sq !== undefined && st.sq !== 1) g = <g transform={`translate(0 ${st.y}) scale(1 ${st.sq.toFixed(3)}) translate(0 ${-st.y})`}>{g}</g>;
  if (st.rot && st.pivot) g = <g transform={`rotate(${st.rot.toFixed(2)} ${st.pivot[0].toFixed(1)} ${st.pivot[1].toFixed(1)})`}>{g}</g>;
  if (t >= 166 && t < 240) g = <g clipPath="url(#sy-seatclip)">{g}</g>;
  // heartbeat in the stand-off: a soft orange pulse from the chest
  const hb = t >= 560 && t < DROP ? heart(t) : 0;
  const j = youJ(st), chest = youWorld(st, [lerp(j.hip[0], j.sh[0], 0.65), lerp(j.hip[1], j.sh[1], 0.65)]);
  return (
    <g>
      {hb > 0.02 && <circle cx={chest[0]} cy={chest[1]} r={60 + 60 * hb} fill={ORANGE} opacity={0.35 * hb} filter="url(#pw-b16)" />}
      {g}
    </g>
  );
};

/** sweat flicked off his head while he strains */
const Sweat: React.FC<{ t: number }> = ({ t }) => {
  const out: React.ReactNode[] = [];
  for (let e = Math.floor((t - 14) / 5) * 5; e <= t; e += 5) {
    if (e < 0 || e >= LOOP_T) continue;
    const st = youState(e);
    if (!st.sweat) continue;
    const h = headOf(st);
    out.push(<Drop key={e} p={[h[0] - 10, h[1] - 20]} u={t - e} dir={hash(e) > 0.5 ? 1 : -1} seed={e} />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- text
type Line = { a: number; b: number; who: "fear" | "sofa" | "family" | "friends" | "you" | "grey" | "again"; s: string };
const LINES: Line[] = [
  { a: -8, b: 40, who: "fear", s: "WHAT IF YOU [FALL]?" },
  { a: 30, b: 75, who: "you", s: "SO WHAT." },
  { a: 170, b: 205, who: "sofa", s: "YOU'RE [TIRED]." },
  { a: 205, b: 240, who: "sofa", s: "[TOMORROW]." },
  { a: 238, b: 270, who: "you", s: "NOW." },
  { a: 280, b: 320, who: "family", s: "GET A [REAL] JOB." },
  { a: 318, b: 355, who: "friends", s: "BE [REALISTIC]." },
  { a: 350, b: 385, who: "you", s: "WATCH ME." },
  { a: 432, b: 454, who: "again", s: "AGAIN." },
  { a: 480, b: 497, who: "again", s: "AGAIN." },
  { a: 516, b: 539, who: "again", s: "AGAIN." },
  { a: 555, b: 595, who: "grey", s: "YOU'RE NOT [ENOUGH]." },
];
const capsW = (str: string, fs: number) => [...str].reduce((w, c) => w + fs * (c === " " ? 0.3 : ".,'!".includes(c) ? 0.3 : c === "?" ? 0.55 : "WM".includes(c) ? 1.0 : c === "I" ? 0.42 : 0.74), 0);
const Say: React.FC<{ l: Line; t: number; at: V; lt: number }> = ({ l, t, at, lt }) => {
  if (lt < l.a || lt > l.b) return null;
  const mine = l.who === "you" || l.who === "again", whisper = l.who === "grey";
  const fs = mine ? 74 : whisper ? 50 : 58;
  const plain = l.s.replace(/[[\]]/g, ""), w = capsW(plain, fs) + (whisper ? plain.length * 4 : 0);
  const op = (l.a <= 0 && lt >= 0 ? 1 : sm(l.a, l.a + 3, lt)) * (1 - sm(l.b - 6, l.b, lt));
  const pop = l.a <= 0 && lt >= 0 ? 1 : ease.back(clamp((lt - l.a) / 7));
  const x = clamp(at[0], w / 2 + 30, 1050 - w / 2), y = at[1];
  const parts = l.s.split(/(\[[^\]]+\])/).filter(Boolean);
  const body = (fill: string) => parts.map((q, i) => (q.startsWith("[") ? <tspan key={i} fill={RED}>{q.slice(1, -1)}</tspan> : <tspan key={i} fill={fill}>{q}</tspan>));
  const flick = whisper ? 0.8 + 0.2 * Math.sin(t * 1.7) * Math.sin(t * 0.9) : 1;
  return (
    <g opacity={op * flick} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${pop.toFixed(3)})`}>
      {mine && <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={3} fill={ORANGE} filter="url(#pw-b16)" opacity={0.8}>{plain}</text>}
      <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={whisper ? 6 : 2} stroke="#000" strokeWidth={7} paintOrder="stroke">
        {mine ? <tspan fill="#ffb066">{plain}</tspan> : body(whisper ? "#c9c9d0" : WHITE)}
      </text>
    </g>
  );
};

const Title: React.FC<{ t: number }> = ({ t }) => {
  const q = t < DROP ? 1 : sm(818, 834, t);
  const only = t < DROP ? 0 : 1 - sm(818, 830, t);
  const pop = ease.back(clamp((t - DROP) / 12));
  const l2 = (<><tspan fill={ORANGE}>STOP</tspan><tspan fill={WHITE}> YOU?</tspan></>);
  return (
    <g>
      {q > 0.01 && (
        <g opacity={q}>
          <text x={540} y={262} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} fill={WHITE} filter="url(#pw-b6)" opacity={0.45}>WHAT WILL</text>
          <text x={540} y={262} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} fill={WHITE} stroke="#000" strokeWidth={6} paintOrder="stroke">WHAT WILL</text>
          <text x={540} y={370} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} filter="url(#pw-b6)" opacity={0.55}>{l2}</text>
          <text x={540} y={370} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={86} letterSpacing={4} stroke="#000" strokeWidth={6} paintOrder="stroke">{l2}</text>
        </g>
      )}
      {only > 0.01 && (
        <g opacity={only} transform={`translate(540 322) scale(${pop.toFixed(3)})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={124} letterSpacing={6} fill={GOLD} filter="url(#pw-b16)" opacity={0.9}>ONLY YOU.</text>
          <text x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={124} letterSpacing={6} fill="#fff4d6" stroke="#3a1a00" strokeWidth={5} paintOrder="stroke">ONLY YOU.</text>
        </g>
      )}
    </g>
  );
};
const Counter: React.FC<{ t: number }> = ({ t }) => {
  if (t < SLAMS[0] || t > 560) return null;
  let i = 0; while (i + 1 < SLAMS.length && t >= SLAMS[i + 1]) i++;
  const bump = Math.exp(-(t - SLAMS[i]) / 4);
  const op = sm(SLAMS[0], SLAMS[0] + 3, t) * (1 - sm(546, 558, t));
  return (
    <text x={540} y={458} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={40} letterSpacing={4} opacity={op} stroke="#000" strokeWidth={5} paintOrder="stroke">
      <tspan fill="#c9b9ae">FAILED </tspan><tspan fill={RED} fontWeight={900} fontSize={44 + 18 * bump}>{COUNTS[i]}</tspan>
    </text>
  );
};
const Question: React.FC<{ t: number }> = ({ t }) => {
  if (t < 755 || t > 815) return null;
  const op = sm(755, 761, t) * (1 - sm(808, 815, t)), pop = ease.back(clamp((t - 755) / 8));
  return (
    <g opacity={op} transform={`translate(540 560) scale(${pop.toFixed(3)}) translate(-540 -560)`}>
      <text x={540} y={548} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={70} letterSpacing={3} fill={WHITE} stroke="#000" strokeWidth={7} paintOrder="stroke">WHICH ONE IS</text>
      <text x={540} y={634} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={70} letterSpacing={3} stroke="#000" strokeWidth={7} paintOrder="stroke"><tspan fill={RED}>STOPPING</tspan><tspan fill={WHITE}> YOU?</tspan></text>
    </g>
  );
};

// ---------------------------------------------------------------- the scene
const ROW = 520; // the enemies' line row, under the title
export const StopYouScene: React.FC<{ t: number; camO?: Cam; hud?: boolean }> = ({ t, camO, hud = true }) => {
  const cam: Cam = camO ?? camAt(t), [shx, shy] = camO ? [0, 0] : shakeAt(t);
  const st = youAt(t);
  const [x0, x1] = viewX(cam);
  const loop = t >= LOOP_T;
  const warm = sm(DROP, 640, t) * (1 - sm(770, 830, t));
  const dim = t < DROP ? 0.5 * sm(549, 564, t) : 0;
  const gOpen = ease.out(clamp((t - DROP) / 10));
  const flood = sm(DROP, 616, t) * (1 - 0.35 * sm(690, 790, t));
  const g1 = gatePlace(GX, st.x, cam), g2 = gatePlace(GX + LOOP_L, st.x, cam);
  const sp = sofaPose(t);
  // the stamp rests on his head while it crushes him
  const head = headOf(st);
  const ss = stampState(t);
  const floor = ss && Math.abs(ss.x - st.x) < 400 && t >= SLAMS[0] - 6 && t < 560 ? Math.max(0, -head[1] + 34 * S) : 0;
  // screen-space anchors for the lines
  const scr = (p: V) => toScreen(cam, p);
  const youH = scr(head);
  const lineAt = (l: Line, lt: number): V => {
    switch (l.who) {
      case "fear": { const c = scr([loop ? LOOP_L : 0, 0]); return [c[0], lerp(515, 492, clamp((lt + 8) / 48))]; }
      case "sofa": { const c = scr([SX, -620]); return [c[0], ROW]; }
      case "family": case "friends": { const h = themHead(l.who === "family" ? 0 : 1, t); const c = h ? scr(h) : [540, 700] as V; return [c[0] + 30, ROW + (l.who === "friends" ? 0 : 0)]; }
      case "grey": { const c = scr(greyHead(t)); return [c[0] - 20, ROW + 40]; }
      case "again": return [youH[0] + 60, ROW + 130];
      default: return [youH[0], Math.max(ROW + 110, Math.min(youH[1] - 150, scr([st.x, 0])[1] - 600 * cam.z))];
    }
  };
  // impact flashes (screen)
  const flashes: { at: number; p: V; k: number; full: boolean }[] = SLAMS.map((s, i) => ({ at: s, p: scr([SLAM_X[i] + 10, -20]), k: 1 - i * 0.04, full: i === 0 || i >= SLAMS.length - 2 }));
  const kickFoot = youWorld(youState(T_KICK), youJ(youState(T_KICK)).aN);
  flashes.push({ at: T_KICK, p: scr(kickFoot), k: 0.8, full: true });
  const goldFlash = t >= DROP ? Math.exp(-(t - DROP) / 4.5) : 0;
  const tt = loop ? t - FILM : t;
  return (
    <g>
      <defs>
        <filter id="pw-b4" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={4} /></filter>
        <filter id="pw-b6" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={6} /></filter>
        <filter id="pw-b16" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={16} /></filter>
        <filter id="pw-b30" filterUnits="userSpaceOnUse" x={-3000} y={-3000} width={9000} height={9000}><feGaussianBlur stdDeviation={30} /></filter>
        <WorldDefs />
        {/* the stamp comes out of the dark above: it fades out before it reaches the title */}
        <linearGradient id="sy-topfade" gradientUnits="userSpaceOnUse" x1={0} y1={(430 - cam.ay) / cam.z} x2={0} y2={(600 - cam.ay) / cam.z}>
          <stop offset="0%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#fff" stopOpacity={1} />
        </linearGradient>
        <mask id="sy-stampmask" maskUnits="userSpaceOnUse" x={x0} y={-100000} width={x1 - x0} height={200000}>
          <rect x={x0} y={-100000} width={x1 - x0} height={200000} fill="url(#sy-topfade)" />
        </mask>
        <clipPath id="sy-seatclip"><rect x={-100000} y={-100000} width={200000} height={100000 + SEAT_Y + 6} /></clipPath>
      </defs>
      <g transform={`translate(${shx.toFixed(2)} ${shy.toFixed(2)})`}>
        <Sky t={t} cam={cam} warm={warm} />
        <g transform={camTransform(cam)}>
          <Road x0={x0} x1={x1} />
          <Chasm xc={0} tt={t} t={t} />
          {loop && <Chasm xc={LOOP_L} tt={t - FILM} t={t} />}
          {SLAMS.map((s, i) => (t >= s + LT ? <Imprint key={i} x={SLAM_X[i] + 10} age={t - s} seed={i * 7 + 3} /> : null))}
          <Furrows t={t} />
          {sp.rot !== 0 && <Sofa t={t} part="back" />}
          <ThemFig i={0} t={t} dim={dim} />
          {dim > 0 && <rect x={x0} y={-4000} width={x1 - x0} height={8000} fill="#000" opacity={dim} />}
          <Gate x={g1.x} y={g1.y} k={g1.k} far={g1.far} open={gOpen} flood={flood} t={t} />
          {loop && <Gate x={g2.x} y={g2.y} k={g2.k} far={g2.far} open={0} flood={0} t={t} op={sm(792, 816, t)} />}
          {sp.rot === 0 && <Sofa t={t} part="back" />}
          <ThemFig i={1} t={t} dim={dim} />
          <GreySelf t={t} />
          <You t={t} st={st} />
          {sp.rot === 0 && <Sofa t={t} part="front" />}
          <Tendrils t={t} />
          <g mask="url(#sy-stampmask)"><Stamp t={t} floor={floor} /></g>
          <Shatter t={t} />
          {/* dust */}
          <Puff x={0 + 330} y={0} d={tt - 24} n={6} size={34} seed={3} />
          <Puff x={480} y={0} d={tt - 38} n={5} size={30} seed={5} />
          {loop && <Puff x={LOOP_L + 330} y={0} d={tt - 24} n={6} size={34} seed={3} />}
          <Puff x={SX + 360} y={-80} d={t - (T_KICK + 24)} n={8} size={46} seed={9} spread={1.6} />
          <Puff x={st.x - 300} y={0} d={t - 368} n={6} size={36} seed={11} />
          {SLAMS.map((s, i) => <Puff key={i} x={SLAM_X[i] + 10} y={0} d={t - s} n={9} size={44} seed={20 + i} spread={1.9} />)}
          <Sweat t={t} />
        </g>
        {flashes.map((f, i) => <MangaFlash key={i} d={t - f.at} p={f.p} k={f.k} seed={i * 13} full={f.full} />)}
        <Ash t={t} warm={warm} />
      </g>
      {warm > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#ffb54a" opacity={0.06 * warm} style={{ mixBlendMode: "screen" }} />}
      {goldFlash > 0.004 && <rect x={0} y={0} width={1080} height={1920} fill="#fff3d0" opacity={Math.min(0.85, goldFlash)} />}
      {hud && <Title t={t} />}
      {hud && <Counter t={t} />}
      {hud && LINES.map((l, i) => {
        const lt = l.who === "fear" && t >= LOOP_T ? t - FILM : t;
        if (lt < l.a || lt > l.b) return null;
        return <Say key={i} l={l} t={t} at={lineAt(l, lt)} lt={lt} />;
      })}
      {hud && <Question t={t} />}
    </g>
  );
};
