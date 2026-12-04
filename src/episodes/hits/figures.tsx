// The 2D stick figures of "What hits you now", drawn in an SVG layer above the 3D canvas at the screen point of each
// set's world anchors (sets/types.ts). Poses are chosen from the anchor's mode and the story frames in events.ts.
// YOU is white; the three ways of wasting hardship are grey and labelled on their heads: FIGHTS IT, BUILDS WALLS, WALKS AWAY.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { BONE, HIP_H, Hero, HeroLook, Joints, LOOK_GREY, LOOK_WHITE, POSES, Pose, STRIDE, climb, mixPose, walk } from "../../kit/hero";
import { EMOTE } from "../../kit/acting";
import { Cam3, V3, figS, project } from "./engine";
import { Q } from "./events";
import { Anchor } from "./sets/types";

const H = HIP_H, AR = BONE.uArm + BONE.fArm, INK = "#0b0b0d", WHITE = "#f4f4f2";
const SANS = '"Segoe UI", Arial, sans-serif', COND = 'Impact, "Arial Narrow", "Segoe UI", sans-serif';
const sm = (a: number, b: number, x: number) => ease.inOut(clamp((x - a) / Math.max(1e-6, b - a)));
const PX_PER_M = 380 / 1.8; // kit px per metre at s = 1
const GREY: HeroLook = { ...LOOK_GREY, body: "#8b9298", far: "#5f666c" };
const UNDER_LOOK: HeroLook = { ...LOOK_WHITE, body: "#dff3f8", far: "#9fc4cf", glow: 0.25, glowColor: "#bff3ff" };

// ---------------------------------------------------------------- poses (facing right)
const PADDLE = (f: number): Pose => {
  const a = f * 0.32;
  return { hip: [0, -14], lean: 84, head: -58, hN: [26 + Math.cos(a) * 58, 66 + Math.sin(a) * 34], hF: [26 + Math.cos(a + Math.PI) * 58, 70 + Math.sin(a + Math.PI) * 34], fN: [-188, -10], fF: [-180, -16] };
};
const LIE_STILL: Pose = { hip: [0, -14], lean: 84, head: -40, hN: [40, 84], hF: [30, 88], fN: [-188, -10], fF: [-180, -16] };
const DUCK: Pose = { hip: [0, -10], lean: 104, head: 10, hN: [96, 70], hF: [90, 76], fN: [-186, -30], fF: [-176, -40] };
const UNDER = (f: number): Pose => { const k = Math.sin(f * 0.5) * 14; return { hip: [0, 0], lean: 90, head: -14, hN: [118, 14], hF: [112, 22], fN: [-190, k], fF: [-188, -k] }; };
const CROUCH_BOARD: Pose = { hip: [0, -H + 96], lean: 36, head: -10, hN: [60, 40], hF: [40, 54], fN: [44, 0], fF: [-50, 0] };
const SURF = (f: number, low = 0): Pose => { const b = Math.sin(f * 0.11); return { hip: [4 * b, -H + 52 + low], lean: 10 + 3 * b, head: -8, hN: [74, -14 + 6 * b], hF: [-76, 6 - 6 * b], fN: [54, 0], fF: [-54, 0] }; };
const TUBE = (f: number): Pose => { const p = SURF(f, 30); return { ...p, hF: [-40, 116] }; }; // the trailing hand brushes the wave face
const BOAST: Pose = { hip: [0, -H + 18], lean: -14, head: -16, hN: [62, -96], hF: [-54, -88], fN: [46, 0], fF: [-46, 0] };
const TUMBLE = (f: number): Pose => ({ hip: [0, -60], lean: 40, head: 20, hN: [Math.cos(f * 0.6) * 100, Math.sin(f * 0.6) * 100], hF: [Math.cos(f * 0.6 + 2.4) * 96, Math.sin(f * 0.6 + 2.4) * 96], fN: [Math.cos(f * 0.5 + 1) * 120, -60 + Math.sin(f * 0.5 + 1) * 80], fF: [Math.cos(f * 0.5 + 3) * 110, -60 + Math.sin(f * 0.5 + 3) * 80] });
const SIT_SAND: Pose = { ...POSES.hugKnees(), head: 40 };
const HAUL = (f: number): Pose => { const a = Math.sin(f * 0.42); return { hip: [-12, -H + 26], lean: -16, head: -18, hN: [44, -70 + 46 * a], hF: [38, -70 - 46 * a], fN: [44, 0], fF: [-54, 0] }; };
const REACH_PIN: Pose = { hip: [0, -H], lean: 4, head: -26, hN: [58, -AR + 16], hF: [-6, AR - 14], fN: [22, 0], fF: [-20, 0] };
const WATCH_UP: Pose = { hip: [0, -H], lean: -6, head: -34, hN: [18, AR - 14], hF: [-8, AR - 14], fN: [22, 0], fF: [-20, 0] };
const HAMMER = (f: number): Pose => {
  const ph = ((f % 11) + 11) % 11 / 11, up = ph < 0.6;
  return { hip: [0, -H + 4], lean: 10, head: -6, hN: up ? [lerp(54, 26, ph / 0.6), lerp(-40, -124, ph / 0.6)] : [lerp(26, 70, (ph - 0.6) / 0.4), lerp(-124, -46, (ph - 0.6) / 0.4)], hF: [64, -30], fN: [30, 0], fF: [-26, 0] };
};
const SHUT_IN: Pose = { hip: [0, -H + 20], lean: 22, head: 30, hN: [52, -10], hF: [40, 0], fN: [24, 0], fF: [-30, 0] };
const POINT_AT: Pose = { ...POSES.point(), head: 6 };
const SLIDE: Pose = { hip: [0, -H + 10], lean: -10, head: -20, hN: [44, -120], hF: [36, -110], fN: [30, -10], fF: [-10, -30] };

// ---------------------------------------------------------------- props carried
const board = (c: Cam3, an: Anchor, color = "#f1efe6", broken = false) => {
  const b = an.extra?.board as V3 | undefined, d = an.extra?.boardDir as V3 | undefined;
  if (!b || !d) return null;
  const pc = project(c, b), pd = project(c, d);
  if (pc.behind) return null;
  const vx = pd.x - pc.x, vy = pd.y - pc.y, L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L;
  const half = pc.k * 1.05, wd = pc.k * 0.17;
  const nose: V = [pc.x + ux * half, pc.y + uy * half], tail: V = [pc.x - ux * half, pc.y - uy * half], nx = -uy * wd, ny = ux * wd;
  if (broken) return <g>{[0, 1].map((i) => { const o = i ? 0.55 : -0.55, cx = pc.x + ux * half * o + (i ? 20 : -20), cy = pc.y + uy * half * o + 6; return <ellipse key={i} cx={cx} cy={cy} rx={half * 0.42} ry={wd * 0.8} transform={`rotate(${(Math.atan2(uy, ux) * 180) / Math.PI + (i ? 24 : -18)} ${cx} ${cy})`} fill={color} stroke={INK} strokeWidth={3} />; })}</g>;
  return <path d={`M${tail[0] + nx} ${tail[1] + ny} Q${pc.x + nx * 1.6} ${pc.y + ny * 1.6} ${nose[0]} ${nose[1]} Q${pc.x - nx * 1.6} ${pc.y - ny * 1.6} ${tail[0] - nx} ${tail[1] - ny} Z`} fill={color} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
};
const hammer = (j: Joints) => <g><path d={`M${j.wN[0]} ${j.wN[1]} l26 -40`} stroke="#6b5843" strokeWidth={7} strokeLinecap="round" /><rect x={j.wN[0] + 16} y={j.wN[1] - 54} width={26} height={14} rx={3} fill="#4a4f56" stroke={INK} strokeWidth={2.5} transform={`rotate(-30 ${j.wN[0] + 26} ${j.wN[1] - 46})`} /></g>;

// ---------------------------------------------------------------- shared drawing
export const Label: React.FC<{ x: number; y: number; s: string; white?: boolean; a?: number; size?: number }> = ({ x, y, s, white, a = 1, size = 38 }) => a <= 0.01 ? null : (
  <text x={x} y={y} opacity={a} textAnchor="middle" fontFamily={COND} fontSize={size} letterSpacing={3} fill={white ? WHITE : "#d9dee2"} stroke="#000" strokeWidth={8} paintOrder="stroke">{s}</text>
);
export const Bubble: React.FC<{ f: number; a: number; b: number; at: V; tip: V; s: string; fs?: number }> = ({ f, a, b, at, tip, s, fs = 44 }) => {
  if (f < a || f > b) return null;
  const w = s.length * fs * 0.56 + 44, h = fs * 1.7;
  const x = clamp(at[0], w / 2 + 30, 950 - w / 2), y = clamp(at[1], 380, 1500);
  const op = sm(a, a + 3, f) * (1 - sm(b - 6, b, f)), pop = ease.back(clamp((f - a) / 8));
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      <path d={`M${x - 14} ${y + h / 2 - 2} L${tip[0]} ${tip[1]} L${x + 14} ${y + h / 2 - 2} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#fff" stroke={INK} strokeWidth={3} />
      <path d={`M${x - 12} ${y + h / 2 - 3} L${x + 12} ${y + h / 2 - 3}`} stroke="#fff" strokeWidth={6} />
      <text x={x} y={y + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} fill={INK}>{s}</text>
    </g>
  );
};

type Drawn = { x: number; y: number; s: number; head: V; flip: boolean };
/** project an anchor; returns null when hidden or behind the camera */
const place = (c: Cam3, an: Anchor | undefined): Drawn | null => {
  if (!an || an.mode === "hidden") return null;
  const p = project(c, an.feet);
  if (p.behind) return null;
  const s = figS(c, an.feet, an.heightM ?? 1.8);
  const up = an.mode === "prone" || an.mode === "under" || an.mode === "tumble" ? 0.7 : an.mode === "sit" ? 1.3 : 2.2;
  const hp = project(c, [an.feet[0], an.feet[1] + up * ((an.heightM ?? 1.8) / 1.8), an.feet[2]]);
  return { x: p.x, y: p.y, s, head: [hp.x, hp.y - 30 * Math.min(1.5, s)], flip: an.facing < 0 };
};
/** walk phase from world distance travelled since frame f0 (feet stay planted) */
const walkPh = (dist: number) => (dist * PX_PER_M) / (2 * STRIDE);

// ---------------------------------------------------------------- scene drawers
export const SeaFigures: React.FC<{ f: number; cam: Cam3; an: Record<string, Anchor>; anAt: (f: number) => Record<string, Anchor> }> = ({ f, cam, an, anAt }) => {
  const out: React.ReactNode[] = [];
  const you = an.you, fights = an.fights;
  // FIGHTS IT
  const pf = place(cam, fights);
  if (pf && fights) {
    let pose: Pose = PADDLE(f), rot = 0, look: HeroLook = GREY;
    if (fights.mode === "stand" && f < 200) pose = f < Q.standUp[1] ? mixPose(LIE_STILL, BOAST, sm(Q.standUp[0], Q.standUp[1], f)) : BOAST;
    else if (fights.mode === "tumble") { pose = TUMBLE(f); rot = (f - Q.crash) * 21; look = { ...GREY, body: "#b9cfd6", far: "#7d97a0" }; }
    else if (fights.mode === "sit") pose = SIT_SAND;
    else if (fights.mode === "stand") pose = POSES.idle(f);
    out.push(<g key="fb">{fights.mode !== "sit" && fights.mode !== "tumble" && board(cam, fights, "#c9ccd0")}{fights.mode === "sit" && board(cam, fights, "#c9ccd0", true)}</g>);
    out.push(<Hero key="f" x={pf.x} y={pf.y} pose={pose} s={pf.s} flip={pf.flip} look={look} rot={rot} shadow={0} />);
    if (f < Q.crash || fights.mode === "sit") out.push(<Label key="fl" x={pf.head[0]} y={pf.head[1]} s="FIGHTS IT" a={f < Q.crash ? 1 - sm(Q.crash - 6, Q.crash, f) : sm(Q.witness[0], Q.witness[0] + 8, f)} size={clamp(40 * Math.min(1.4, pf.s * 2), 26, 46)} />);
    out.push(<Bubble key="fbub" f={f} a={Q.boast[0]} b={Q.boast[1]} at={[pf.head[0] + 120, pf.head[1] - 120]} tip={[pf.head[0] + 20, pf.head[1] - 20]} s="Watch this." />);
  }
  // YOU
  const py = place(cam, you);
  if (py && you) {
    let pose: Pose = PADDLE(f), look: HeroLook = LOOK_WHITE;
    if (you.mode === "prone") pose = f >= Q.duck[0] && f < Q.duck[1] + 4 ? mixPose(PADDLE(f), DUCK, sm(Q.duck[0], Q.duck[0] + 6, f)) : f >= Q.rise[0] && f < Q.pop ? PADDLE(f * 1.5) : PADDLE(f);
    else if (you.mode === "under") { pose = UNDER(f); look = UNDER_LOOK; }
    else if (you.mode === "stand") {
      if (f >= Q.pop && f < Q.pop + 8) pose = mixPose(CROUCH_BOARD, SURF(f), sm(Q.pop + 2, Q.pop + 8, f));
      else if (f >= Q.tube[0] && f < Q.exit) pose = TUBE(f);
      else if (f >= Q.pop && f < Q.shore[1]) pose = SURF(f);
      else if (f >= Q.lookBack[0]) pose = POSES.idle(f);
      else pose = f < Q.shore[1] + 14 ? mixPose(SURF(f), POSES.stand(), sm(Q.shore[1], Q.shore[1] + 12, f)) : EMOTE.armsWide();
    } else if (you.mode === "sit") pose = POSES.sit(40);
    const onBoard = you.mode !== "stand" || (f >= Q.pop && f < Q.shore[1] + 6);
    out.push(<g key="yb">{onBoard && board(cam, you)}</g>);
    out.push(<Hero key="y" x={py.x} y={py.y} pose={pose} s={py.s} flip={py.flip} look={look} shadow={0} />);
    if (you.mode === "under") for (let i = 0; i < 5; i++) { const t = ((f * 0.06 + i * 0.2) % 1); out.push(<circle key={`bb${i}`} cx={py.head[0] + Math.sin(f * 0.3 + i) * 10} cy={py.head[1] + 30 - t * 160 * py.s} r={(3 + i % 3) * Math.max(0.6, py.s)} fill="none" stroke="#e8fbff" strokeWidth={2} opacity={1 - t} />); }
    const showYou = f < Q.crash ? 1 - sm(Q.crash - 6, Q.crash, f) : f >= Q.rise[0] && f < Q.pop ? 1 : 0;
    out.push(<Label key="yl" x={py.head[0]} y={py.head[1]} s="YOU" white a={showYou} size={clamp(40 * Math.min(1.4, py.s * 2), 26, 46)} />);
  }
  // beach witnesses
  for (const k of ["beach1", "beach2", "beach3"]) {
    const a = an[k], p = place(cam, a);
    if (!p || !a) continue;
    const turn = sm(Q.witness[0] + (k === "beach2" ? 6 : k === "beach3" ? 12 : 0), Q.witness[0] + 14 + (k === "beach2" ? 6 : 0), f);
    out.push(<Hero key={k} x={p.x} y={p.y} pose={mixPose(POSES.idle(f + 30), { ...POSES.point(), head: -6 }, turn * (k === "beach1" ? 1 : 0.0) + 0)} s={p.s} flip={p.flip} look={GREY} />);
  }
  void anAt;
  return <g>{out}</g>;
};

export const VillageFigures: React.FC<{ f: number; cam: Cam3; an: Record<string, Anchor> }> = ({ f, cam, an }) => {
  const out: React.ReactNode[] = [];
  const w = an.walls, pw = place(cam, w);
  if (pw && w) {
    const pose = f < Q.boards[0] ? POSES.idle(f) : f < Q.shut[0] ? HAMMER(f) : mixPose(HAMMER(f), SHUT_IN, sm(Q.shut[0], Q.shut[0] + 8, f));
    out.push(<Hero key="w" x={pw.x} y={pw.y} pose={pose} s={pw.s} flip={pw.flip} look={GREY} hold={f < Q.shut[0] + 6 ? hammer : undefined} />);
    out.push(<Label key="wl" x={pw.head[0]} y={pw.head[1]} s="BUILDS WALLS" a={sm(Q.walls - 6, Q.walls, f)} size={clamp(40 * Math.min(1.4, pw.s * 2), 26, 44)} />);
    out.push(<Bubble key="wb" f={f} a={Q.shut[0]} b={Q.shut[1]} at={[pw.head[0] - 60, pw.head[1] - 120]} tip={[pw.head[0], pw.head[1] - 20]} s="Shut it out." />);
  }
  const y = an.you, py = place(cam, y);
  if (py && y) {
    const rope = y.extra?.rope as V3 | undefined;
    let pose: Pose = POSES.idle(f);
    if (y.mode === "climb") pose = climb((y.feet[1] - (an.you?.extra?.roofY as number | undefined ?? 0)) / 0.6);
    else if (f >= Q.hoist[0] && f < Q.hoist[1]) pose = mixPose(POSES.idle(f), HAUL(f), sm(Q.hoist[0], Q.hoist[0] + 6, f));
    else if (f >= Q.hoist[1] && f < Q.release + 4) pose = mixPose(HAUL(f), REACH_PIN, sm(Q.hoist[1], Q.release - 2, f));
    else if (f >= Q.release + 4 && f < Q.bulbOn) pose = mixPose(REACH_PIN, WATCH_UP, sm(Q.release + 4, Q.release + 12, f));
    else if (f >= Q.bulbOn) pose = mixPose(WATCH_UP, EMOTE.fistPump(), sm(Q.bulbOn, Q.bulbOn + 6, f));
    const hold = rope && f >= Q.hoist[0] && f < Q.release ? (j: Joints) => { const pr = project(cam, rope); const lx = ((pr.x - py.x) / py.s) * (py.flip ? -1 : 1), ly = (pr.y - py.y) / py.s; const hx = (j.wN[0] + j.wF[0]) / 2, hy = (j.wN[1] + j.wF[1]) / 2; return <g><path d={`M${lx} ${ly} L${hx} ${hy}`} stroke="#c8b58a" strokeWidth={4} /><path d={`M${hx} ${hy} q${-30} 50 ${-50} ${-hy * 0.9}`} stroke="#c8b58a" strokeWidth={4} fill="none" /></g>; } : undefined; // rope: pulley at the mast top -> his hands, the slack falls to the roof
    out.push(<Hero key="y" x={py.x} y={py.y} pose={pose} s={py.s} flip={py.flip} hold={hold} />);
    out.push(<Label key="yl" x={py.head[0]} y={py.head[1]} s="YOU" white a={sm(Q.walls - 6, Q.walls, f) * (1 - sm(Q.crane[0] + 6, Q.crane[0] + 14, f))} size={clamp(40 * Math.min(1.4, py.s * 2), 26, 44)} />);
  }
  return <g>{out}</g>;
};

export const CliffFigures: React.FC<{ f: number; cam: Cam3; an: Record<string, Anchor>; anAt: (f: number) => Record<string, Anchor> }> = ({ f, cam, an, anAt }) => {
  const out: React.ReactNode[] = [];
  const w = an.walks, pw = place(cam, w);
  if (pw && w) {
    let pose: Pose = POSES.idle(f);
    const h0 = anAt(Q.slide1[0]).walks?.feet[1] ?? 0, dy = w.feet[1] - h0;
    if (w.mode === "climb") pose = mixPose(climb(f * 0.05), SLIDE, (f >= Q.slide1[0] && f < Q.slide1[1]) || (f >= Q.slide2[0] && f < Q.slide2[1]) ? 0.8 : 0);
    else if (f >= Q.slide1[1] && f < Q.slide2[0]) pose = mixPose(SLIDE, EMOTE.handsOnHead(), sm(Q.slide1[1], Q.slide1[1] + 4, f));
    else if (f >= Q.slide2[1] && f < Q.brokenSay[0]) pose = mixPose(SLIDE, EMOTE.handsOnHead(), sm(Q.slide2[1], Q.slide2[1] + 4, f));
    else if (f >= Q.brokenSay[0] && f < Q.leave) pose = mixPose(EMOTE.handsOnHead(), POINT_AT, sm(Q.brokenSay[0], Q.brokenSay[0] + 6, f));
    else if (f >= Q.leave) { const a0 = anAt(Q.leave).walks?.feet ?? w.feet; pose = mixPose(POINT_AT, walk(walkPh(Math.hypot(w.feet[0] - a0[0], w.feet[2] - a0[2])), 0.9), sm(Q.leave, Q.leave + 6, f)); }
    void dy;
    out.push(<Hero key="w" x={pw.x} y={pw.y} pose={pose} s={pw.s} flip={pw.flip} look={GREY} />);
    out.push(<Label key="wl" x={pw.head[0]} y={pw.head[1]} s="WALKS AWAY" a={sm(Q.broken - 4, Q.broken + 2, f) * (1 - sm(Q.pull[0], Q.pull[0] + 6, f))} size={clamp(40 * Math.min(1.4, pw.s * 2), 26, 44)} />);
    out.push(<Bubble key="wb" f={f} a={Q.brokenSay[0]} b={Q.brokenSay[1]} at={[pw.head[0] - 40, pw.head[1] - 120]} tip={[pw.head[0], pw.head[1] - 20]} s="It's broken." />);
  }
  const y = an.you, py = place(cam, y);
  if (py && y) {
    const h0 = anAt(Q.climb[0]).you?.feet[1] ?? y.feet[1];
    const climbed = y.feet[1] - h0;
    const pose = f < Q.climb[0] ? POSES.idle(f) : climb(climbed / 0.85);
    // in the wide reveal he is tiny: a soft white halo and his label keep him findable halfway up the only route
    const tiny = py.s < 0.18;
    if (tiny) out.push(<circle key="yh" cx={py.x} cy={py.y - 40 * py.s} r={22} fill="#fff" opacity={0.28} />);
    out.push(<Hero key="y" x={py.x} y={py.y} pose={pose} s={Math.max(py.s, 0.06)} flip={py.flip} />);
    out.push(<Label key="yl" x={py.head[0]} y={py.head[1] - (tiny ? 26 : 0)} s="YOU" white a={sm(Q.broken - 4, Q.broken + 2, f)} size={tiny ? 34 : clamp(40 * Math.min(1.4, py.s * 2), 26, 44)} />);
  }
  return <g>{out}</g>;
};
