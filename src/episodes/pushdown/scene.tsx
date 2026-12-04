// THE HARDER THEY PUSH YOU DOWN — the assembled scene (integrator): world + cast + YOU + HUD under ONE camera (cam.ts).
//
// Draw order (back to front):
//   defs (PDWorldDefs, HudDefs, PDDefs) · Sky · [pre-drop haze dimmer] · Pit · Ledge · Pole (minimal: no ruler) · LaunchScreen
//   (scaled up for phone legibility, hidden in the pit shot) · Spring · Plate · Dial (simple big PRESSURE dial) · Crane
//   · [the giant (depth 1)] · [THEM on the ledge (depth 0, pre-drop)] · YOU's launch trail · YOU · Weights · the stomping boot
//   · [THEM on the stack (depth -1); after the drop every THEM (ragdolls, pit)] · Debris · speed streaks · CloudsFront
//   · HUD (never shaken, never blurred)
// The loop: from cam.SWITCH (824, mid-whip, under the blur) the whole scene runs on sceneT = t - 840, so frame 839 is frame -1.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { ThemState as ThemFigT, stackTop, themAt } from "./cast";
import { BigBoot, PDDefs, ThemFig, YouFig } from "./figs";
import { youTrophyHand, youAt, youHead, youLaunchV, youShoulders } from "./you";
import { Cam, LOOP_WHIP, SWITCH, camAt, camSpeedY, sceneT, shakeAt, toScreen } from "./cam";
import { DROP, GOLD, ORANGE, POLE_X, RED, heightM, plateDepth, pressureKg, sm } from "./tl";
import {
  CloudsFront, Crane, Debris, LaunchScreen, Ledge, PANEL, PDWorldDefs, PIT_FLOOR, Pit, Plate, Pole, Sky, Spring, UNITS_PER_M_PIT,
  UNITS_PER_M_UP, Weights, camTransform,
} from "./world";
import { Bubbles, Caption, Counter, Heads, Heartbeat, HudDefs, Places, PressureFlash, Region, Title } from "./hud";

/** the trophy proxy's screen y at the base (frame 0 / the loop): left of the counter, under the title */
export const PROXY_Y = 410;

// ---------------------------------------------------------------- HUD helpers
/** YOU's head averaged over ±4 f so bubbles never jitter (pre-drop only; the bubbles are all before 600) */
const smoothHead = (t: number): V => {
  let x = 0, y = 0, n = 0;
  for (let k = -4; k <= 4; k += 2) { const h = youHead(Math.min(t + k, DROP - 0.01)); x += h[0]; y += h[1]; n++; }
  return [x / n, y / n];
};
const themHead = (figs: ThemFigT[], id: string): V | undefined => figs.find((f) => f.id === id)?.head;
const smoothThem = (t: number, id: string): V | undefined => {
  let x = 0, y = 0, n = 0;
  for (let k = -2; k <= 2; k += 2) { const h = themHead(themAt(t + k), id); if (!h) continue; x += h[0]; y += h[1]; n++; }
  return n ? [x / n, y / n] : undefined;
};
/** HEIGHT shown on the counter */
export const counterM = (t: number) => {
  if (t < DROP) return heightM(plateDepth(t));
  if (t >= 818) return 0;
  const y = youAt(t).y;
  const m = y > 0 ? -y / UNITS_PER_M_PIT : -y / UNITS_PER_M_UP;
  return Math.round(clamp(m, -10, 1000));
};
// ---------------------------------------------------------------- the LAUNCH screen, kept phone-legible
/** pre-drop the LAUNCH screen is scaled up (about its bottom-left corner, so it grows away from YOU and the lever) until its
 * number reads >= ~88 px on screen whatever the zoom; 1 from the drop on (and at frame 0 / the loop, where z = 1) */
const launchK = (ts: number, cam: Cam) => (ts < DROP ? clamp(64 / (90 * cam.z), 0.8, 1.35) : 0.8); // user: LAUNCH tag a bit smaller
const launchAnchor = (cam: Cam): V => toScreen(cam, [PANEL.x, PANEL.y + PANEL.h]);
/** the LAUNCH screen + the dial are not drawn in the pit shot (688-800): the pit then holds only THEM, their weights and HOW? */
const PIT_SHOT: [number, number] = [688, 800];
const inPitShot = (ts: number) => ts >= PIT_SHOT[0] && ts < PIT_SHOT[1];
const panelRegion = (cam: Cam, k: number): Region => {
  const A = launchAnchor(cam), s = (p: V): V => { const q = toScreen(cam, p); return [A[0] + (q[0] - A[0]) * k, A[1] + (q[1] - A[1]) * k]; };
  const a = s([PANEL.x - 24, PANEL.y - 24]), b = s([PANEL.x + PANEL.w + 24, PANEL.y + PANEL.h + 24]);
  return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] };
};
const BigLaunch: React.FC<{ ts: number; cam: Cam }> = ({ ts, cam }) => {
  if (inPitShot(ts)) return null;
  const k = launchK(ts, cam), A = launchAnchor(cam);
  const floorY = toScreen(cam, [0, PIT_FLOOR])[1];
  return (
    <g clipPath="url(#pdi-lclip)">
      <defs><clipPath id="pdi-lclip"><rect x={-200} y={-4000} width={1480} height={Math.max(0, floorY + 4000)} /></clipPath></defs>
      <g transform={k > 1.001 ? `translate(${A[0].toFixed(1)} ${A[1].toFixed(1)}) scale(${k.toFixed(4)}) translate(${(-A[0]).toFixed(1)} ${(-A[1]).toFixed(1)})` : undefined}>
        <LaunchScreen t={ts} cam={cam} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the PRESSURE dial (replaces world.PressureGauge: bigger, no text)
const PRESS_CH: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  let prev = pressureKg(0);
  for (let f = 1; f <= 840; f++) { const v = pressureKg(f); if (v !== prev) { out.push([f, prev, v]); prev = v; } }
  return out;
})();
const needleKg = (t: number) => {
  let v = 0;
  for (const [f, a, b] of PRESS_CH) { const tau = t - f; if (tau < 0) break; v += (b - a) * (1 - Math.exp(-tau / 3) * Math.cos(0.5 * tau)); }
  return v;
};
const DIAL_R = 150, DIAL_RED = 0.8;
const dialFrac = (kg: number) => Math.pow(clamp(kg / 3250, 0, 1.05), 0.55);
/** one big dial on the collar, left of the pole: a dark face, a faint track, ONE red zone, a thick needle. No ticks, no words. */
const Dial: React.FC<{ ts: number; cam: Cam }> = ({ ts, cam }) => {
  if (inPitShot(ts) || ts >= DROP + 60) return null;
  const d = plateDepth(ts), R = DIAL_R, cx = POLE_X - 42 - 16 - R, cy = d + 34;
  const fr = dialFrac(Math.max(0, needleKg(ts)));
  const red = ts < DROP ? clamp((fr - (DIAL_RED - 0.04)) / 0.12) : 0;
  const ang = -135 + 270 * Math.min(fr, 1.03) + (Math.sin(ts * 2.9) * 2.6 + Math.sin(ts * 6.3) * 1.4) * red;
  const D2R = Math.PI / 180;
  const pt = (q: number, rr: number) => { const a = (-135 + 270 * q - 90) * D2R; return `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`; };
  const arc = (a: number, b: number, rr: number) => `M${pt(a, rr)}A${rr} ${rr} 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${pt(b, rr)}`;
  const nc = fr >= DIAL_RED ? RED : "#f2f2f6";
  const A = (ang - 90) * D2R, nx = Math.cos(A), ny = Math.sin(A), L = R - 30, w = 11;
  return (
    <g transform={camTransform(cam)}>
      {red > 0 && <circle cx={cx} cy={cy} r={R * 2.2} fill="url(#pd-redglow)" opacity={red * (0.6 + 0.3 * Math.sin(ts * 0.8))} />}
      <rect x={cx + R} y={cy - 12} width={POLE_X - 42 - cx - R + 2} height={24} fill="url(#pd-steel)" stroke="#55555f" strokeWidth={1.6} />
      <circle cx={cx} cy={cy} r={R + 14} fill="#0d0d10" stroke="#8a8e98" strokeWidth={4} />
      <circle cx={cx} cy={cy} r={R} fill="url(#pd-face)" />
      <path d={arc(0, DIAL_RED, R - 24)} stroke="#4a4a54" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={arc(DIAL_RED, 1, R - 24)} stroke={RED} strokeWidth={24} fill="none" />
      {red > 0 && <path d={arc(DIAL_RED, 1, R - 24)} stroke={RED} strokeWidth={40} fill="none" opacity={0.55 * red} filter="url(#pd-b8)" />}
      <path d={`M${(cx - ny * w - nx * 26).toFixed(1)} ${(cy + nx * w - ny * 26).toFixed(1)}L${(cx + nx * L).toFixed(1)} ${(cy + ny * L).toFixed(1)}L${(cx + ny * w - nx * 26).toFixed(1)} ${(cy - nx * w - ny * 26).toFixed(1)}Z`} fill={nc} />
      <circle cx={cx} cy={cy} r={18} fill="#1a1a1f" stroke={nc} strokeWidth={4} />
    </g>
  );
};

// ---------------------------------------------------------------- YOU's launch trail + speed streaks
const Trail: React.FC<{ t: number }> = ({ t }) => {
  if (t < 603 || t > 664) return null;
  const s = youAt(t), v = youLaunchV(t);
  const L = clamp(v * 9, 0, 3600), w = 70;
  if (L < 20) return null;
  const k = 1 - sm(650, 664, t);
  return (
    <g opacity={k}>
      <path d={`M${s.x - w} ${s.y - 40}L${s.x + w} ${s.y - 40}L${s.x + 8} ${s.y + L}L${s.x - 8} ${s.y + L}Z`} fill="url(#pdi-trail)" filter="url(#pdf-b16)" />
      <path d={`M${s.x - w * 0.35} ${s.y - 30}L${s.x + w * 0.35} ${s.y - 30}L${s.x + 3} ${s.y + L * 0.7}L${s.x - 3} ${s.y + L * 0.7}Z`} fill="url(#pdi-trailcore)" />
    </g>
  );
};
/** thin vertical speed lines while the camera rides up (screen space, length = camera speed) */
const Streaks: React.FC<{ t: number }> = ({ t }) => {
  const v = Math.abs(camSpeedY(t));
  if (v < 40) return null;
  const L = Math.min(900, v * 1.6), op = clamp((v - 40) / 200) * 0.5;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const x = 30 + hash(i * 3.1) * 1020;
    const y = ((hash(i * 7.3) * 2400 + t * v * 0.9) % 2400) - 300;
    const gold = hash(i * 5.7) > 0.6;
    out.push(<path key={i} d={`M${x.toFixed(1)} ${y.toFixed(1)}v${(-L * (0.5 + 0.5 * hash(i * 2.2))).toFixed(1)}`} stroke={gold ? GOLD : "#e8e8f0"} strokeWidth={gold ? 3 : 2} opacity={op * (gold ? 1 : 0.7)} strokeLinecap="round" />);
  }
  return <g>{out}</g>;
};

// ---------------------------------------------------------------- THEM, with their labels de-cluttered
/** declutter: only the giant carries a "THEM" label (before the drop, and his twin in the loop tail); the small THEM have none */
const labelIds = (figs: ThemFigT[], ts: number): Set<string> =>
  new Set(figs.filter((f) => (f.id === "big" && ts < DROP) || f.id === "big2").map((f) => f.id));
const Thems: React.FC<{ figs: ThemFigT[]; t: number; labels: Set<string> }> = ({ figs, t, labels }) => (
  <g>{figs.map((f) => <ThemFig key={f.id} f={f} t={t} label={labels.has(f.id)} />)}</g>
);

// ---------------------------------------------------------------- the scene
export type SceneProps = { t: number; camO?: Cam; hud?: boolean; fx?: boolean };
export const PushDownScene: React.FC<SceneProps> = ({ t, camO, hud = true, fx = true }) => {
  const cam = camO ?? camAt(t);
  const ts = camO ? t : sceneT(t);           // the scene's clock (jumps to t - 840 at the loop switch)
  const sh = camO || !fx ? [0, 0] : shakeAt(t);
  const vy = camO ? 0 : Math.abs(camSpeedY(t));
  const blur = Math.min(t >= DROP && t < 664 ? 7 : 40, Math.max(0, vy - 60) * 0.06);

  // ---- cast
  const figs = themAt(ts);
  const post = ts >= DROP;
  const giant = post ? [] : figs.filter((f) => f.depth === 1);
  const ledge = post ? [] : figs.filter((f) => f.depth === 0);
  const top = post ? figs : figs.filter((f) => f.depth === -1);
  const labels = labelIds(figs, ts);

  // ---- HUD anchors
  const S2 = (p?: V): V | undefined => (p ? toScreen(cam, p) : undefined);
  const heads: Heads = {};
  let bigDrop = 0;
  if (t < DROP) {
    heads.you = S2(smoothHead(t));
    // the giant's head is often above the frame: the bubble's anchor stays inside it (tail points up at him)
    const bg = S2(t >= 500 ? smoothThem(t, "b") : smoothThem(t, "big"));
    heads.big = bg ? [bg[0], Math.max(bg[1], 150)] : undefined;
    // head above the frame: his bubble goes to the top of the bubble band, right-aligned, clear of THEM on the stack
    bigDrop = bg ? clamp((150 - bg[1]) / 300) : 0;
    heads.stack = S2(smoothThem(t, t < 296 ? "c" : "b"));
    heads.stomper = S2(smoothThem(t, "c"));
  } else if (t < 760) {
    heads.pit = S2(themHead(figs, "b"));
  }
  const place: Places = {
    // NOT YET. (thought): just above the top of the stack; IS THAT ALL? (at THEM): right, over the cliff, above LAUNCH
    you: t < 300 ? { dx: 60, lift: (heads.you ? heads.you[1] : 0) - toScreen(cam, [0, stackTop(t)])[1] + 26 } : { dx: 300, lift: 30 },
    big: { dx: lerp(-120, 300, bigDrop), lift: lerp(60, 400, bigDrop) },
    stack: { dx: 0, lift: 110 },
    stomper: { dx: 330, lift: -30 },
    pit: { lift: 40 },
  };
  const avoid: Region[] = inPitShot(ts) ? [] : [panelRegion(cam, launchK(ts, cam))];
  // pre-drop: the haze banks + cloud bands behind the figures are dimmed so YOU, the stack, the spring, LAUNCH and the giant pop
  const dim = ts < DROP ? 0.6 : 0.6 * (1 - sm(DROP, DROP + 24, ts));

  const world = (
    <g>
      <Sky t={ts} cam={cam} />
      {dim > 0.01 && <rect x={-100} y={-100} width={1280} height={2120} fill="#000" opacity={dim} />}
      <Pit t={ts} cam={cam} />
      <Ledge t={ts} cam={cam} />
      <Pole t={ts} cam={cam} trophyAt={youTrophyHand} proxyY={PROXY_Y} minimal />
      <BigLaunch ts={ts} cam={cam} />
      <Spring t={ts} cam={cam} />
      <Plate t={ts} cam={cam} />
      <Dial ts={ts} cam={cam} />
      <Crane t={ts} cam={cam} shoulders={youShoulders} />
      <g transform={camTransform(cam)}>
        <Thems figs={giant} t={ts} labels={labels} />
        <Thems figs={ledge} t={ts} labels={labels} />
        <Trail t={ts} />
        <YouFig t={ts} />
      </g>
      <Weights t={ts} cam={cam} shoulders={youShoulders} />
      <g transform={camTransform(cam)}>
        <BigBoot t={ts} />
        <Thems figs={top} t={ts} labels={labels} />
      </g>
      <Debris t={ts} cam={cam} shoulders={youShoulders} />
      <CloudsFront t={ts} cam={cam} />
    </g>
  );
  return (
    <g>
      <defs>
        <PDWorldDefs />
        <HudDefs />
        <linearGradient id="pdi-trail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GOLD} stopOpacity={0.95} />
          <stop offset="0.35" stopColor={ORANGE} stopOpacity={0.6} />
          <stop offset="1" stopColor={ORANGE} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="pdi-trailcore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6dc" stopOpacity={0.95} />
          <stop offset="1" stopColor={GOLD} stopOpacity={0} />
        </linearGradient>
        {blur > 0.5 && <filter id="pdi-whip" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`0 ${blur.toFixed(1)}`} /></filter>}
      </defs>
      <PDDefs />
      <g transform={`translate(${sh[0].toFixed(2)} ${sh[1].toFixed(2)})`} filter={blur > 0.5 ? "url(#pdi-whip)" : undefined}>{world}</g>
      {!camO && <Streaks t={t} />}
      {hud && (
        <g>
          <PressureFlash t={t} />
          <Heartbeat t={t} />
          <Title t={t} />
          <Counter t={t} m={counterM(t)} />
          <Bubbles t={t} heads={heads} place={place} avoid={avoid} />
          <Caption t={t} />
        </g>
      )}
    </g>
  );
};
void LOOP_WHIP; void SWITCH;
