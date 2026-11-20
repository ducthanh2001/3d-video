// The new opening (lines 1-10) and the recurring two-lane beats (lines 26 and 49).
// 1 wide high angle: the plaza at five, the HOME lane packed, the other lane empty · 2 side tracking inside the crowd + quick
// inserts (bus, couch, show, alarm) · 3 closer, YOU looks up · 4 the dream café grows in a thought bubble · 5 low angle on the feet:
// YOU stops, the legs stream past · 6 shoulders bumped, "MOVE." · 7 close-up: YOU turns around · 8 back to the wide: YOU crosses into
// the empty lane and walks the other way · 9 the quote · 10 very wide: one figure against the whole crowd.
import React from "react";
import { clamp, lerp, hash, Hero, POSES, mixPose, STRIDE } from "../../kit";
import type { Pose } from "../../kit";
import { Cam, Bubble, ThinkPic, Thread, Glow, Tag, GOLD, RED, INK, sm, distAt, greyLook, YouTag } from "./draw";
import { Street, Bus, CornerShop } from "./sets";
import { Couch, Clock, Napkin } from "./props";
import { You, walkPose, apronOnShoulder, phoneInHand, sleepSit, HEAD_TOP } from "./people";
import { TwoLanes, DreamCafe, Shadowed, depthS, ROWS, NEAR_Y, nearCrowd, turnScale } from "./lanes";
import type { Shot } from "./shots1";
import { S, E, WF, WW } from "./timing";

const YS = 1.1; // YOU scale in the side shots
// ---------------------------------------------------------------- YOU in the side shots (absolute frame F): walks left with the crowd, stops on "stop"
const STOP = () => WF(9, 7);
const V = 3.6;
const T0 = () => WW(5, "It"); // the side tracking starts on "It starts on a normal evening"
const youSideX = (F: number) => 2700 - distAt(Math.max(0, F - T0()), (k) => V * (1 - sm(STOP() - T0() - 16, STOP() - T0(), k)));
const youSidePose = (F: number): Pose => {
  const d = 2700 - youSideX(F);
  const w = walkPose(d / (2 * STRIDE * 0.9 * YS), { energy: 0.9 });
  return mixPose(w, POSES.idle(F), sm(STOP(), STOP() + 10, F));
};

/** the side-view crowd: rows behind and one row in front; front walkers fade near YOU so they never hide the face */
const SideCrowd: React.FC<{ F: number; youX: number; front?: boolean; dens?: number }> = ({ F, youX, front = true, dens = 1 }) => {
  const rows: [number, number, number, number][] = [[846, 0.78, 22, 84], [878, 0.9, 18, 112], [968, 1.16, front ? 7 : 0, 165]];
  return (
    <g>
      {rows.map(([y, s0, n0, tone], r) => {
        const n = Math.round(n0 * dens);
        return Array.from({ length: n }, (_, i) => {
          const h1 = hash(r * 71 + i * 3.7), h2 = hash(r * 13 + i * 9.1);
          const sp = 4.0 * (0.86 + h1 * 0.28), span = 5200, xMin = -1500;
          const x = xMin + ((((xMin + ((i + h2 * 0.6) / n) * span - xMin - sp * F) % span) + span) % span);
          const s = s0 * (0.93 + h2 * 0.12);
          const g = Math.round(tone * (0.8 + h1 * 0.3));
          const phone = hash(r * 7 + i * 5.3) < 0.5;
          const a = r === 2 ? clamp((Math.abs(x - youX) - 120) / 120) : 1;
          return a <= 0 ? null : <g key={`${r}-${i}`} opacity={a}><Hero x={x} y={y + (h1 - 0.5) * 8} s={s} flip pose={walkPose((sp * F) / (2 * STRIDE * 0.9 * s) + h2, { phone, energy: 0.9 })} look={greyLook(g)} hold={phone ? phoneInHand : undefined} shadow={0.3} /></g>;
        });
      })}
    </g>
  );
};
const SideStreet: React.FC<{ F: number; camX: number; children?: React.ReactNode; youX: number; front?: boolean }> = ({ F, camX, children, youX, front }) => (
  <g>
    <Street f={F} camX={camX} sky="dusk" id="op-st" clock={[5, Math.min(14, Math.floor(F / 60))]} />
    <SideCrowd F={F} youX={youX} front={false} />
    {children}
    {front !== false && <g><SideCrowd F={F} youX={youX} front dens={1} /></g>}
  </g>
);

// ---------------------------------------------------------------- the wide: YOU in the plaza (absolute frame F)
/** line 8: YOU (in the front row of the home lane, facing right after the turn) steps across into the empty lane and walks right */
const youWide8 = (F: number) => {
  const go = WF(12, 3);
  const t = Math.max(0, F - go);
  const x0 = 980, y0 = ROWS[3];
  const cross = 70; // frames to cross the divider
  const k = clamp(t / cross);
  const kk = k * k * (3 - 2 * k);
  const y = lerp(y0, NEAR_Y, kk);
  const s = depthS(y);
  const dist = t * 3.0;
  const x = x0 + dist + kk * 40;
  return { x, y, s, pose: t > 0 ? walkPose(dist / (2 * STRIDE * 0.9 * s), { energy: 0.9 }) : POSES.idle(F) };
};

const Inset: React.FC<{ children: React.ReactNode }> = ({ children }) => <g>{children}</g>;

export const SHOTS_OPEN: Shot[] = [
  // COLD OPEN 1 · the thumbnail, moving: the HOME lane packed, one figure (YOU) in the empty lane going the other way
  { at: 0, draw: (t, d) => {
    const x = 640 + 3.0 * t, s = depthS(NEAR_Y);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 0.92 }, { t: d, x: 1080, y: 580, z: 1.1, e: "linear" }]}>
        <TwoLanes f={t + 600} t={t + 600} dens={1.3} clock={[5, 0]} extra={[{ y: NEAR_Y + 0.5, node: <Shadowed key="you" x={x} y={NEAR_Y} s={s} pose={walkPose((3 * t) / (2 * STRIDE * 0.9 * s), { energy: 0.9 })} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.6, glowColor: "#fff" }}><YouTag x={x} y={NEAR_Y - (HEAD_TOP + 34) * s} s={1.0} a={sm(10, 22, t)} /></Shadowed> }]} />
      </Cam>
    );
  } },
  // COLD OPEN 2b · "...the keys to a café": the corner café lights up, a line already outside
  { at: WW(2, "caf"), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 560, z: 1.15 }, { t: d, x: 960, y: 540, z: 0.95, e: "out" }]}>
      <Street f={t + 300} sky="dawn" id="op2b" clock={[7, 0]} corner={<CornerShop f={t} cafe={sm(0, 20, t)} x={960} />} />
      {Array.from({ length: 9 }, (_, i) => <Hero key={i} x={1460 + i * 95} y={918 + (i % 2) * 6} s={0.95} flip look={greyLook(140 + (i * 23) % 50)} pose={{ ...POSES.idle(t + i * 9), head: -4 }} />)}
      <Glow x={960} y={600} r={420} a={0.12 * sm(0, 20, t)} />
    </Cam>
  ) },
  // COLD OPEN 3 · "Nobody planned that. Not even them.": the dark, and the napkin where it started
  { at: S(3), draw: (t, d) => (
    <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1.0 }, { t: d, x: 960, y: 540, z: 1.12 }]}>
      <rect x={-400} y={-400} width={2800} height={2000} fill="#08080b" />
      <g opacity={sm(4, 20, t) * (1 - sm(d - 12, d, t))} transform="translate(960 560) rotate(-4)"><Napkin p={sm(6, d - 14, t)} s={0.75} /></g>
    </Cam>
  ) },
  // COLD OPEN 4 · the quote over the plaza; a gold thread comes down to the one figure going the other way
  { at: S(4), draw: (t, d) => {
    const F = S(1) + t, x = 1000 + 3.0 * t, s = depthS(NEAR_Y);
    return (
      <g>
        <Cam t={t} keys={[{ t: 0, x: 1200, y: 600, z: 0.9 }, { t: d, x: 1400, y: 620, z: 0.84, e: "linear" }]}>
          <TwoLanes f={F + 900} t={F + 900} dens={1.3} extra={[{ y: NEAR_Y + 0.5, node: <Shadowed key="you" x={x} y={NEAR_Y} s={s} pose={walkPose((3 * t) / (2 * STRIDE * 0.9 * s), { energy: 0.9 })} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.6, glowColor: "#fff" }}><YouTag x={x} y={NEAR_Y - (HEAD_TOP + 34) * s} s={1.0} /></Shadowed> }]} />
          <Thread id="op4" a={[x + 500, -900]} b={[x, NEAR_Y - 380 * s]} p={sm(60, 140, t)} bow={-0.12} w={5} />
        </Cam>
        <rect x={0} y={0} width={1920} height={300} fill="url(#op-top)" />
        <defs><linearGradient id="op-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#000" stopOpacity={0.75} /><stop offset="100%" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
        <g opacity={sm(10, 40, t)}>
          <text x={960} y={110} textAnchor="middle" fontFamily='Georgia, serif' fontStyle="italic" fontSize={46} fill="#f3efe4">"When you want something, all the universe</text>
          <text x={960} y={172} textAnchor="middle" fontFamily='Georgia, serif' fontStyle="italic" fontSize={46} fill="#f3efe4">conspires in helping you to achieve it."</text>
          <text x={960} y={230} textAnchor="middle" fontFamily='Georgia, serif' fontSize={30} letterSpacing={5} fill={GOLD}>PAULO COELHO, THE ALCHEMIST</text>
        </g>
      </g>
    );
  } },
  // 5a · "This is what that looks like up close": high wide, YOU walking home WITH the crowd; slow push in
  { at: S(5), draw: (t, d) => {
    const yx = 1500 - 2.6 * t, ys = depthS(ROWS[3]);
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 470, z: 0.9 }, { t: d, x: 1040, y: 520, z: 1.12, e: "linear" }]}>
        <TwoLanes f={t} t={t} extra={[{ y: ROWS[3] + 1, node: <Shadowed key="you" x={yx} y={ROWS[3]} s={ys} flip pose={walkPose((2.6 * t) / (2 * STRIDE * 0.9 * ys), { energy: 0.9 })} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.45, glowColor: "#fff" }} hold={apronOnShoulder} /> }]} hole={[yx, ROWS[3], 70]} />
      </Cam>
    );
  } },
  // 2 · side tracking inside the crowd, YOU gets the tag; then the same evening, every evening
  { at: WW(5, "It"), draw: (t) => {
    const F = T0() + t, x = youSideX(F);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 260, y: 640, z: 1.25 }]} drift={0.6}>
        <SideStreet F={F} camX={x - 260} youX={x}>
          <You x={x} y={924} s={YS} flip pose={youSidePose(F)} hold={apronOnShoulder} tag={sm(4, 14, t)} />
        </SideStreet>
      </Cam>
    );
  } },
  { at: WF(6, 0), draw: (t) => (
    // same bus: packed, everyone on a phone, YOU holding the pole
    <Cam t={t} keys={[{ t: 0, x: 900, y: 600, z: 1.25 }, { t: 40, x: 940, y: 600, z: 1.32 }]}>
      <Bus f={t + 300} sign="ROUTE 12" />
      {[150, 1410, 1830].map((x, i) => <Hero key={i} x={x} y={900} s={1.0} look={greyLook(120 + i * 20)} pose={{ ...POSES.sit(110), head: 30, lean: 6, hN: [60, 40], hF: [50, 46], elbow: 1 }} hold={phoneInHand} />)}
      <You x={676} y={980} s={1.15} pose={{ ...POSES.stand(), head: 20, hN: [16, -AR_UP], hF: [-8, 130] }} hold={apronOnShoulder} tag={0.8} />
    </Cam>
  ) },
  { at: WF(6, 2), draw: (t, d) => (
    // same couch, same show: the blue TV light, then a push into the screen
    <Cam t={t} keys={[{ t: 0, x: 900, y: 620, z: 1.05 }, { t: WF(6, 4) - WF(6, 2), x: 900, y: 620, z: 1.05 }, { t: d, x: 1430, y: 560, z: 1.9, e: "out" }]}>
      <rect x={-600} y={-400} width={3200} height={2000} fill="#141620" />
      <rect x={-600} y={-400} width={3200} height={1300} fill="url(#cf-wall)" opacity={0.5} />
      <rect x={160} y={160} width={420} height={360} fill="#0a0c14" stroke="#262833" strokeWidth={14} />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={180 + (i * 53) % 380} y={190 + ((i * 37) % 300)} width={14} height={20} fill="#e6c78c" opacity={0.5} />)}
      <rect x={-600} y={900} width={3200} height={500} fill="#191a20" />
      <g transform="translate(700 900) scale(1.4)"><Couch w={420} /></g>
      <You x={600} y={900} s={1.1} pose={{ ...sleepSit(76, t), head: 10, lean: -14 }} hold={phoneInHand} tag={0.8} />
      <rect x={1300} y={820} width={280} height={80} fill="#24262e" stroke={INK} strokeWidth={4} />
      <rect x={1270} y={500} width={340} height={210} rx={8} fill="#0b0c10" stroke="#2c2e36" strokeWidth={8} />
      <rect x={1284} y={514} width={312} height={182} fill="#5b86c4" opacity={0.6 + 0.25 * Math.sin(t * 0.7) * Math.sin(t * 0.23)} />
      {Array.from({ length: 4 }, (_, i) => <rect key={i} x={1300 + i * 70} y={600 - (i % 2) * 30} width={50} height={80} fill="#203048" opacity={0.6} />)}
      <rect x={1430} y={710} width={20} height={110} fill="#2c2e36" />
      <path d="M1270 520 L520 980 L1600 1000 Z" fill="#8fc0ff" opacity={0.06 + 0.03 * Math.sin(t * 0.7)} />
      <circle cx={1440} cy={600} r={260} fill="#8fc0ff" opacity={0.12} filter="url(#k-blur30)" />
    </Cam>
  ) },
  { at: WF(6, 6), draw: (t) => {
    // same tomorrow: the alarm rings at 6:30, the calendar flips another identical day
    const ring = Math.sin(t * 1.6) * 6 * (1 - sm(30, 50, t));
    const day = Math.floor(t / 9) % 5;
    return (
      <Cam t={t} keys={[{ t: 0, x: 960, y: 540, z: 1.08 }, { t: 60, x: 960, y: 540, z: 1.0, e: "out" }]}>
        <rect x={-400} y={-400} width={2800} height={2000} fill="#1c1d23" />
        <rect x={-400} y={700} width={2800} height={900} fill="url(#cf-wood)" />
        <rect x={-400} y={700} width={2800} height={900} fill="#000" opacity={0.35} />
        <g transform={`translate(760 700) rotate(${ring})`}>
          <ellipse cx={0} cy={6} rx={170} ry={20} fill="#000" opacity={0.4} />
          <circle cx={-90} cy={-300} r={46} fill="#9a9ca4" stroke={INK} strokeWidth={5} /><circle cx={90} cy={-300} r={46} fill="#9a9ca4" stroke={INK} strokeWidth={5} />
          <rect x={-140} y={-280} width={280} height={260} rx={130} fill="#2b2d34" stroke={INK} strokeWidth={6} />
          <g transform="translate(0 -150)"><Clock x={0} y={0} r={110} h={6} m={30} /></g>
          <path d="M-100 -10 L-130 20 M100 -10 L130 20" stroke={INK} strokeWidth={10} strokeLinecap="round" />
          {t < 50 && [0, 1, 2].map((i) => <path key={i} d={`M${-200 - i * 26} ${-330 + i * 10} q-20 30 0 60 M${200 + i * 26} ${-330 + i * 10} q20 30 0 60`} stroke="#e8e8e8" strokeWidth={6} fill="none" opacity={0.7 - i * 0.2} />)}
        </g>
        <g transform="translate(1320 330) rotate(3)">
          <rect x={-200} y={-160} width={400} height={360} fill="#f1ede4" stroke={INK} strokeWidth={5} />
          <rect x={-200} y={-160} width={400} height={90} fill="#3a3c44" />
          <text x={0} y={-100} textAnchor="middle" fontFamily='Impact, sans-serif' fontSize={52} letterSpacing={6} fill="#f1ede4">{["MON", "TUE", "WED", "THU", "FRI"][day]}</text>
          <text x={0} y={110} textAnchor="middle" fontFamily='Impact, sans-serif' fontSize={150} fill={INK}>{12 + day}</text>
          <path d={`M-200 -70 L200 -70 L200 ${-70 + (t % 9) * 30} L-200 ${-70 + (t % 9) * 30} Z`} fill="#e6e1d6" opacity={0.6} />
        </g>
      </Cam>
    );
  } },
  // 3 · closer, walking; YOU lifts the head (the same picture again)
  { at: S(7), draw: (t, d) => {
    const F = S(7) + t, x = youSideX(F);
    const up = sm(WF(7, -3) - S(7) - 10, WF(7, -3) - S(7) + 10, t);
    const p = youSidePose(F);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 160, y: 600, z: 1.7 }, { t: d, x: x - 120, y: 590, z: 1.85, e: "linear" }]} drift={0.5}>
        <SideStreet F={F} camX={x - 160} youX={x}>
          <You x={x} y={924} s={YS} flip pose={{ ...p, head: lerp(14, -18, up), lean: p.lean - 4 * up }} hold={apronOnShoulder} />
          {[0, 1, 2].map((i) => <circle key={i} cx={x - 70 - i * 34} cy={470 - i * 40} r={8 + i * 5} fill="#fff" stroke={INK} strokeWidth={3} opacity={sm(WF(7, -2) - S(7) + i * 5, WF(7, -2) - S(7) + i * 5 + 6, t)} />)}
        </SideStreet>
      </Cam>
    );
  } },
  // 4 · the dream: the café builds itself in a big thought bubble while YOU keeps walking
  { at: S(8), draw: (t, d) => {
    const F = S(8) + t, x = youSideX(F);
    const p = sm(0, E(8) - S(8) - 10, t, "linear");
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 480, y: 570, z: 1.22 }, { t: d, x: x - 560, y: 550, z: 1.36, e: "linear" }]} drift={0.4}>
        <SideStreet F={F} camX={x - 480} youX={x} front={false}>
          <You x={x} y={924} s={YS} flip pose={{ ...youSidePose(F), head: -14 }} hold={apronOnShoulder} />
          <ThinkPic t={t} t0={0} clip at={[x - 640, 460]} tip={[x - 60, 470]} w={760} h={520}><DreamCafe p={p} f={F} /></ThinkPic>
          <Glow x={x - 640} y={460} r={420} a={0.12 * p} />
        </SideStreet>
      </Cam>
    );
  } },
  // 5 · low angle on the feet: the legs stream past; YOU's feet stop on "stop"
  { at: S(9), draw: (t) => {
    const F = S(9) + t, x = youSideX(F);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 40, y: 830, z: 3.0 }]} drift={0.3}>
        <SideStreet F={F} camX={x - 40} youX={x + 400}>
          <You x={x} y={924} s={YS} flip pose={youSidePose(F)} hold={apronOnShoulder} tag={0} />
        </SideStreet>
      </Cam>
    );
  } },
  { at: WF(9, 8), draw: (t, d) => {
    // medium, static camera: YOU stands still in the middle of the river of people; the bubble lingers
    const F = WF(9, 8) + t, x = youSideX(F);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 80, y: 600, z: 1.45 }, { t: d, x: x - 80, y: 600, z: 1.5 }]} drift={0.5}>
        <SideStreet F={F} camX={x - 80} youX={x}>
          <You x={x} y={924} s={YS} flip pose={{ ...youSidePose(F), head: -10 }} hold={apronOnShoulder} />
        </SideStreet>
      </Cam>
    );
  } },
  // 6 · bumped from behind, twice; "MOVE."
  { at: S(10), draw: (t, d) => {
    const F = S(10) + t, x = youSideX(F);
    const hits = [10, 34];
    const jolt = hits.reduce((a, h) => a + 7 * Math.exp(-Math.pow((t - h) / 5, 2)) * (t > h - 6 ? 1 : 0), 0);
    const bumpers = hits.map((h, i) => ({ bx: x + 60 - (t - h) * 4.4, s: 1.1, g: 150 + i * 20 }));
    const say = WF(10, 5) - S(10);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 60, y: 600, z: 1.5 }, { t: d, x: x - 100, y: 600, z: 1.6 }]} drift={0.7}>
        <SideStreet F={F} camX={x - 60} youX={x}>
          <You x={x} y={924} s={YS} flip pose={{ ...POSES.idle(F), head: -6 + jolt }} rot={jolt * 1.2} hold={apronOnShoulder} />
          {bumpers.map((b, i) => <Hero key={i} x={b.bx} y={930} s={b.s} flip look={greyLook(b.g)} pose={{ ...walkPose(((t - hits[i]) * 4.4) / (2 * STRIDE * 0.9 * b.s), { energy: 0.9 }), head: i === 1 && t > say ? -18 : 0 }} hold={i === 0 ? phoneInHand : undefined} />)}
          <Bubble t={t} t0={say} at={[bumpers[1].bx - 40, 360]} tip={[bumpers[1].bx - 10, 470]} text="[MOVE.]" size={60} />
        </SideStreet>
      </Cam>
    );
  } },
  // 7 · close-up: YOU turns around (the crowd blurs past in front)
  { at: S(11), draw: (t, d) => {
    const F = S(11) + t, x = youSideX(F);
    const turn = WF(11, 1) - S(11);
    const sx = turnScale(t, turn, 14, -1);
    const lift = sm(turn + 14, turn + 40, t);
    return (
      <Cam t={t} keys={[{ t: 0, x: x - 20, y: 560, z: 2.3 }, { t: d, x: x + 20, y: 540, z: 2.5 }]} drift={0.4}>
        <SideStreet F={F} camX={x} youX={x} front={false}>
          <Glow x={x} y={520} r={260} a={0.18 * lift} />
          <g transform={`translate(${x} 0) scale(${sx === 0 ? 0.001 : sx} 1) translate(${-x} 0)`}>
            <You x={x} y={924} s={YS} pose={{ ...POSES.stand(), head: lerp(-4, -14, lift), lean: lerp(0, -4, lift), hN: [20, 120], hF: [-12, 124] }} hold={apronOnShoulder} tag={0} />
          </g>
          <YouTag x={x} y={924 - (HEAD_TOP + 30) * YS} s={0.9} />
        </SideStreet>
      </Cam>
    );
  } },
  // 8 · back to the wide: everybody goes home, YOU crosses into the empty lane and walks the other way; the camera pulls back
  { at: S(12), draw: (t, d) => {
    const F = S(12) + t, y = youWide8(F);
    return (
      <Cam t={t} keys={[{ t: 0, x: 1000, y: 560, z: 1.5 }, { t: WF(12, 3) - S(12), x: 1000, y: 560, z: 1.5 }, { t: d, x: 1160, y: 560, z: 0.95, e: "inOut" }]}>
        <TwoLanes f={F} t={F} hole={[y.x, ROWS[3], 80]} extra={[{ y: y.y + 0.5, node: <Shadowed key="you" x={y.x} y={y.y} s={y.s} pose={y.pose} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.5, glowColor: "#fff" }} hold={apronOnShoulder}><YouTag x={y.x} y={y.y - (HEAD_TOP + 34) * y.s} s={Math.max(0.6, y.s)} /></Shadowed> }]} />
      </Cam>
    );
  } },
  // 26 · every evening at five: the same picture, a later season (YOU already in the empty lane)
  { at: S(30), draw: (t, d) => {
    const x = 700 + 3.0 * t, s = depthS(NEAR_Y);
    return (
      <Cam t={t} keys={[{ t: 0, x: 1000, y: 520, z: 0.82 }, { t: d, x: 1200, y: 540, z: 0.9, e: "linear" }]}>
        <TwoLanes f={t + 900} t={t + 900} dens={1.2} clock={[5, 0]} extra={[{ y: NEAR_Y + 0.5, node: <Shadowed key="you" x={x} y={NEAR_Y} s={s} pose={walkPose((3 * t) / (2 * STRIDE * 0.9 * s), { energy: 0.9 })} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.5, glowColor: "#fff" }} hold={apronOnShoulder}><YouTag x={x} y={NEAR_Y - (HEAD_TOP + 34) * s} s={0.9} /></Shadowed> }]} />
      </Cam>
    );
  } },
  // 49 · months later: a few people now walk YOUR way (warm), behind YOU
  { at: S(56), draw: (t, d) => {
    const x = 900 + 3.2 * t, s = depthS(NEAR_Y);
    const k = sm(WF(56, 9) - S(56), WF(56, 9) - S(56) + 30, t);
    return (
      <Cam t={t} keys={[{ t: 0, x: 1100, y: 540, z: 0.95 }, { t: d, x: 1300, y: 560, z: 0.85, e: "linear" }]}>
        <TwoLanes f={t + 2000} t={t + 2000} dens={1.0} near={nearCrowd(t, Math.round(k * 4), x - 220, 3.2).map((w) => ({ ...w, look: { ...w.look, glow: 0.2 * k } }))} extra={[{ y: NEAR_Y + 0.5, node: <Shadowed key="you" x={x} y={NEAR_Y} s={s} pose={walkPose((3.2 * t) / (2 * STRIDE * 0.9 * s), { energy: 0.9 })} look={{ body: "#f7f7f5", far: "#b9b9b9", ink: "#0b0b0d", glow: 0.5, glowColor: "#fff" }} hold={apronOnShoulder}><YouTag x={x} y={NEAR_Y - (HEAD_TOP + 34) * s} s={0.9} /></Shadowed> }]} />
      </Cam>
    );
  } },
];
const AR_UP = 150;
export const keepOpen = { Tag, RED, Inset, lerp, clamp };
