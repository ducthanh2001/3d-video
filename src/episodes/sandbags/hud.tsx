// SOME PEOPLE ARE SANDBAGS.  The flat 2D HUD over the 3D canvas (integrator). Pure function of the film frame t + the camera.
//   caption track (top, serif, swaps in place)  ·  the final two-line caption (upper-middle over the gold sky)
//   ONE bubble at a time (anchored to projected 3D heads; "below" = off-screen speaker at the bottom edge, tail out of frame)
//   small labels (YOU early; the 3 holder labels at the reveal; "?" -> "YOU" at 440)  ·  ALTITUDE counter (top-left)
// Screen regions (1080x1920): caption y 150..330 · counter x 40..400, y 40..130 (bigger + gold after 540)
//   bubbles y 380..1540 (Shorts UI below 1560) · final caption y 560..900
import React from "react";
import * as THREE from "three";
import { B, BUBBLES, CAPTIONS, CAPTION_RED_FROM, DROP, GOLD, RED, SANS, SERIF, WHITE, counterM, sm } from "./tl";
import type { Cam, V3 } from "./cam";

export const W = 1080, H = 1920;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- projection
const pc = new THREE.PerspectiveCamera(50, W / H, 0.05, 5000);
const tmp = new THREE.Vector3();
export const applyCam = (cam: THREE.PerspectiveCamera, c: Cam) => {
  cam.fov = c.fov; cam.aspect = W / H; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.target);
  if (c.roll) cam.rotateZ(c.roll);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
};
/** world point -> screen px (x, y) + `front` (in front of the camera) */
export const project = (c: Cam, p: V3): { x: number; y: number; front: boolean } => {
  applyCam(pc, c);
  tmp.set(...p).project(pc);
  const front = tmp.z < 1 && tmp.z > -1;
  return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H, front };
};

// ---------------------------------------------------------------- text width (Georgia Bold caps, em)
const GW: Record<string, number> = {
  A: 0.76, B: 0.75, C: 0.71, D: 0.81, E: 0.72, F: 0.66, G: 0.79, H: 0.9, I: 0.44, J: 0.58, K: 0.8, L: 0.68, M: 1.0, N: 0.84, O: 0.81,
  P: 0.7, Q: 0.81, R: 0.79, S: 0.64, T: 0.69, U: 0.83, V: 0.76, W: 1.1, X: 0.78, Y: 0.72, Z: 0.66, " ": 0.25, ".": 0.31, ",": 0.31,
  "?": 0.56, "!": 0.37, "'": 0.27, ":": 0.33,
};
const gw = (s: string, fs: number, ls = 0) => [...s].reduce((w, c) => w + 1.07 * fs * (GW[c] ?? (c >= "0" && c <= "9" ? 0.7 : 0.74)) + ls, 0);
const fit = (s: string, max: number, maxW: number, ls = 0) => Math.min(max, (maxW - ls * s.length) / gw(s, 1));

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="sbh-b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={8} /></filter>
    <filter id="sbh-b22" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation={22} /></filter>
    <filter id="sbh-b40" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation={40} /></filter>
  </defs>
);

/** serif line with a soft dark backing glow + stroke (phone-readable over any background) */
const SLine: React.FC<{ s: string; x: number; y: number; fs: number; fill?: string; ls?: number; op?: number; back?: number; glow?: string }> = ({
  s, x, y, fs, fill = WHITE, ls = 2, op = 1, back = 0.75, glow,
}) => (
  <g opacity={op}>
    {back > 0 && <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} fill="#000" stroke="#000" strokeWidth={fs * 0.32} filter="url(#sbh-b22)" opacity={back}>{s}</text>}
    {glow && <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} fill={glow} filter="url(#sbh-b8)" opacity={0.75}>{s}</text>}
    <text x={x} y={y} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={ls} fill={fill} stroke="#000" strokeWidth={fs * 0.07} paintOrder="stroke" strokeLinejoin="round">{s}</text>
  </g>
);
const scaleAt = (x: number, y: number, k: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`;

// ---------------------------------------------------------------- caption track
const FINAL_AT = B.cap1; // 548
const capAt = (t: number) => { let i = -1; for (let k = 0; k < CAPTIONS.length; k++) if (t >= CAPTIONS[k][0]) i = k; return i; };
export const CAP_Y = 250;
const Caption: React.FC<{ t: number }> = ({ t }) => {
  // the loop: the final caption leaves 586-592, the opening question fades back in 592-599 so frame 599 == frame 0
  if (t >= 592) {
    const s = CAPTIONS[0][1]; const k = sm(592, 599, t);
    return <SLine s={s} x={540} y={CAP_Y} fs={Math.floor(fit(s, 86, 980, 2))} op={k} />;
  }
  const i = capAt(t); if (i < 0) return null;
  const [from, s] = CAPTIONS[i];
  if (from >= FINAL_AT) return null; // the final caption is its own component
  // the caption between DROP and FINAL_AT ("1 ROPE LEFT.") leaves on the snap
  const leave = t >= DROP ? 1 - sm(DROP, DROP + 4, t) : 1;
  const k = i === 0 ? 1 : sm(from, from + 5, t); // frame 0 is already fully on (loop)
  const pop = i === 0 ? 1 : 1 + 0.18 * (1 - k) - 0.04 * Math.sin(Math.PI * k);
  const red = s === "1 ROPE LEFT." && t >= CAPTION_RED_FROM;
  const rk = red ? sm(CAPTION_RED_FROM, CAPTION_RED_FROM + 4, t) : 0;
  const fill = rk > 0.5 ? RED : WHITE;
  const fs = Math.floor(fit(s, 86, 980, 2));
  return (
    <g transform={scaleAt(540, CAP_Y - fs * 0.35, pop * (red ? 1 + 0.12 * Math.sin(Math.PI * rk) : 1))}>
      <SLine s={s} x={540} y={CAP_Y} fs={fs} op={k * leave} fill={fill} glow={rk > 0.5 ? RED : undefined} />
    </g>
  );
};

const FINAL = CAPTIONS[CAPTIONS.length - 1][1].split("|");
/** each final line split in two rows so it can be BIG on a phone: SOME PEOPLE / ARE SANDBAGS.  +  SOMETIMES / IT'S YOU. */
const rows2 = (s: string): [string, string] => {
  const w = s.split(" "); let best: [string, string] = [s, ""], bd = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "); const d = Math.abs(gw(a, 1) - gw(b, 1)); if (d < bd) { bd = d; best = [a, b]; } }
  return best;
};
const F1 = rows2(FINAL[0]), F2 = rows2(FINAL[1] ?? "");
const FS1 = Math.floor(Math.min(fit(F1[0], 112, 980, 1), fit(F1[1], 112, 980, 1)));
const FS2 = Math.floor(Math.min(fit(F2[0], 128, 980, 1), fit(F2[1], 128, 980, 1)));
export const FINAL_Y = 560;
const Final: React.FC<{ t: number }> = ({ t }) => {
  if (t < FINAL_AT || t >= 592) return null;
  const out = 1 - sm(586, 592, t);
  const k1 = sm(FINAL_AT, FINAL_AT + 6, t), k2 = sm(B.cap2, B.cap2 + 6, t);
  const y1 = FINAL_Y, y1b = y1 + FS1 * 1.12, y2 = y1b + FS1 * 0.5 + FS2 * 1.1, y2b = y2 + FS2 * 1.1;
  const c1 = (y1 + y1b) / 2 - FS1 * 0.35, c2 = (y2 + y2b) / 2 - FS2 * 0.35;
  return (
    <g opacity={out}>
      <g transform={scaleAt(540, c1, 1 + 0.25 * (1 - k1))} opacity={k1}>
        <SLine s={F1[0]} x={540} y={y1} fs={FS1} ls={1} back={0.6} />
        <SLine s={F1[1]} x={540} y={y1b} fs={FS1} ls={1} back={0.6} />
      </g>
      <g transform={scaleAt(540, c2, 1 + 0.35 * (1 - k2))} opacity={k2}>
        <SLine s={F2[0]} x={540} y={y2} fs={FS2} ls={1} fill={GOLD} back={0.7} glow={GOLD} />
        <SLine s={F2[1]} x={540} y={y2b} fs={FS2} ls={1} fill={GOLD} back={0.7} glow={GOLD} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- counter
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const m = counterM(t);
  const g = t >= DROP ? sm(DROP, DROP + 6, t) * (1 - sm(588, 596, t)) : 0; // gold + bigger after the drop, back for the loop
  const fsN = 54 + 34 * g, fsL = 28 + 4 * g;
  const col = g > 0.5 ? GOLD : WHITE;
  const x = 48, y = 118 + 24 * g;
  return (
    <g>
      <text x={x} y={y - fsN * 0.95} fontFamily={SANS} fontWeight={700} fontSize={fsL} letterSpacing={3} fill={col} opacity={0.85} stroke="#000" strokeWidth={4} paintOrder="stroke">ALTITUDE</text>
      <text x={x} y={y + 6} fontFamily={SANS} fontWeight={800} fontSize={fsN} fill={col} stroke="#000" strokeWidth={6} paintOrder="stroke">{m.toLocaleString("en-US")} m</text>
    </g>
  );
};

// ---------------------------------------------------------------- bubbles + labels
export type Heads = Partial<Record<"you" | "gamer" | "jealous" | "self", V3>>;
const BUB_MIN_Y = 380, BUB_MAX_Y = 1540;
const Bubble: React.FC<{ text: string; anchor: { x: number; y: number } | null; k: number; below?: boolean; you?: boolean }> = ({ text, anchor, k, below, you }) => {
  const fs = Math.floor(fit(text, you ? 66 : 60, 860, 1));
  const w = gw(text, fs, 1) + 70, h = fs * 1.6;
  let cx: number, cy: number, tx: number, ty: number;
  if (below || !anchor) { cx = 540; cy = BUB_MAX_Y - h / 2 - 20; tx = 600; ty = H + 40; }
  else {
    tx = anchor.x; ty = anchor.y;
    const yUp = anchor.y - 210;
    cy = clamp(yUp, BUB_MIN_Y + h / 2, BUB_MAX_Y - h / 2);
    if (yUp < BUB_MIN_Y + h / 2) cy = clamp(anchor.y + 230, BUB_MIN_Y + h / 2, BUB_MAX_Y - h / 2); // no room above: go below
    cx = clamp(anchor.x + 40, 40 + w / 2, W - 40 - w / 2);
  }
  // tail: from the box edge toward the anchor, stopping short of it
  const dir = ty > cy ? 1 : -1;
  const by = cy + dir * h / 2;
  const tipD = Math.hypot(tx - cx, ty - by);
  const stop = below ? 0 : Math.min(70, tipD * 0.4);
  const ux = (tx - cx) / (tipD || 1), uy = (ty - by) / (tipD || 1);
  const tipX = tx - ux * stop, tipY = ty - uy * stop;
  const bx0 = clamp(tipX, cx - w / 2 + 50, cx + w / 2 - 50);
  const tail = below ? `M ${cx - 26} ${by - 2} L ${cx + 60} ${by + 120} L ${cx + 26} ${by - 2} Z` : `M ${bx0 - 22} ${by - dir * 2} L ${tipX} ${tipY} L ${bx0 + 22} ${by - dir * 2} Z`;
  const kk = clamp(k, 0, 1);
  const pop = 0.7 + 0.3 * kk + 0.08 * Math.sin(Math.PI * kk);
  const fill = you ? "#fff6e6" : "#f4f4f4";
  return (
    <g opacity={kk} transform={scaleAt(cx, cy, pop)}>
      <rect x={cx - w / 2 - 10} y={cy - h / 2 - 10} width={w + 20} height={h + 20} rx={h / 2} fill="#000" opacity={0.55} filter="url(#sbh-b22)" />
      <path d={tail} fill={fill} stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2.4} fill={fill} stroke="#111" strokeWidth={5} />
      <path d={tail} fill={fill} />
      <text x={cx} y={cy + fs * 0.35} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={1} fill="#111">{text}</text>
    </g>
  );
};

const Label: React.FC<{ text: string; at: { x: number; y: number }; k: number; col?: string; big?: boolean }> = ({ text, at, k, col = WHITE, big }) => {
  const fs = big ? 44 : 34;
  const w = text.length * fs * 0.68 + 36, h = fs * 1.45;
  const x = clamp(at.x, 30 + w / 2, W - 30 - w / 2), y = clamp(at.y, 360, BUB_MAX_Y);
  const kk = clamp(k, 0, 1), pop = 0.6 + 0.4 * kk + 0.12 * Math.sin(Math.PI * kk);
  return (
    <g opacity={kk} transform={scaleAt(x, y, pop)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="#0b0c10" opacity={0.82} stroke={col} strokeWidth={3} />
      <text x={x} y={y + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={fs} letterSpacing={2} fill={col}>{text}</text>
    </g>
  );
};

const LABEL_UP = 0.17; // metres above the head centre (just over the head top); labels + bubbles add pixel offsets

export const Hud: React.FC<{ t: number; cam: Cam; heads: Heads; headsUp?: Heads }> = ({ t, cam, heads, headsUp }) => {
  const proj = (p?: V3) => (p ? project(cam, p) : null);
  const onScreen = (q: { x: number; y: number; front: boolean } | null) => !!q && q.front && q.x > -40 && q.x < W + 40 && q.y > -40 && q.y < H + 40;
  const lift = (p?: V3): V3 | undefined => (p ? [p[0], p[1] + LABEL_UP, p[2]] : undefined);
  const up = headsUp ?? heads;

  // the one bubble
  const b = BUBBLES.find((q) => t >= q.from && t < q.to + 4);
  let bubble: React.ReactNode = null;
  if (b) {
    const k = sm(b.from, b.from + 4, t) * (1 - sm(b.to, b.to + 4, t));
    if (b.who === "below") bubble = <Bubble text={b.text} anchor={null} k={k} below />;
    else {
      const q0 = proj(lift(heads[b.who]));
      const q = q0 && b.who === "self" && t < 454 ? { ...q0, y: q0.y - 90 } : q0;
      bubble = <Bubble text={b.text} anchor={q && q.front ? q : null} k={k} below={!q || !q.front} you={b.who === "you"} />;
    }
  }

  // labels
  const labels: React.ReactNode[] = [];
  const youQ = proj(lift(up.you));
  if (t >= 4 && t < 104 && onScreen(youQ)) labels.push(<Label key="you" text="YOU" at={{ x: youQ!.x, y: youQ!.y - 45 }} k={sm(4, 10, t) * (1 - sm(96, 104, t))} col="#ffb066" />);
  const names: ["gamer" | "jealous" | "self", string, number][] = [["gamer", "GAMING BUDDY", B.labels[0]], ["jealous", "JEALOUS FRIEND", B.labels[1]], ["self", "?", B.labels[2]]];
  if (t >= B.labels[0] && t < 286) for (const [id, txt, at] of names) {
    const q = proj(lift(up[id]));
    if (t >= at && onScreen(q)) labels.push(<Label key={id} text={txt} at={{ x: q!.x, y: q!.y - 45 }} k={sm(at, at + 5, t) * (1 - sm(282, 286, t))} big={id === "self"} />);
  }
  // twist 2: "?" on the hooded one, flips to "YOU" at 440 (red-orange), leaves 452 so the bubble has the floor
  if (t >= 428 && t < 454) {
    const q = proj(lift(up.self));
    if (onScreen(q)) {
      const flip = t >= B.selfLine[0];
      labels.push(<Label key="self2" text={flip ? "YOU" : "?"} at={{ x: q!.x, y: q!.y - 50 }} big col={flip ? "#ffb066" : WHITE}
        k={(flip ? 0.6 + 0.4 * sm(440, 444, t) : sm(428, 432, t)) * (1 - sm(450, 454, t))} />);
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <HudDefs />
      <Caption t={t} />
      <Final t={t} />
      <Counter t={t} />
      {labels}
      {bubble}
    </svg>
  );
};
