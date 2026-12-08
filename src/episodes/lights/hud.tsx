// THEY TURNED OFF THE LIGHTS. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. L1 "THEY TURNED OFF / THE LIGHTS." top-centre: full at frame 0, fades out 128-140.
// 2. CALLOUT: at every OFFS frame an enlarged copy of that chain's label pops beside the pulled chain (w2s(LAMPS_X[i], CHAIN_Y)),
//    fading over ~20 f (the WORLD keeps the small tag on the chain).
// 3. DARKNESS counter 0-300: "DARKNESS" + big "n %" (darknessAt), a small pop + dim pulse on each click; under L1.
// 4. "GOOD LUCK SEEING." speech bubble from heads(t).speaker, 252-282.
// 5. L2 "STARS NEED THE DARK." top-centre 420-570 (STARS in GOLD), rise + fade.
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease } from "../../kit/core";
import { CANDLE, CHAIN_Y, FILM, GOLD, LAMPS_X, OFFS, WHITE, WORDS, cam, darknessAt, w2s } from "./tl";
import { heads } from "./cast";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
/** approx advance of a monospace caps string (Consolas ~0.55 em + letter spacing) */
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="li-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="li-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="li-h-gold" x="-20%" y="-80%" width="140%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={4} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.9} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={7} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>
);

// ---------------------------------------------------------------- top lines
const TOP_FS = 58, TOP_LS = 5, TOP_Y = 340, TOP_LH = 74;
const L1_LINES = ["THEY TURNED OFF", "THE LIGHTS."];
const Line1: React.FC<{ k: number }> = ({ k }) => {
  const op = 1 - ease.inOut(clamp((k - (WORDS.L1.out - 12)) / 12));
  if (op <= 0.001) return null;
  return (
    <g filter="url(#li-h-big)" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS} letterSpacing={TOP_LS} fill={WHITE} opacity={op}>
      {L1_LINES.map((s, i) => (
        <text key={i} x={540 + TOP_LS / 2} y={TOP_Y + i * TOP_LH} textAnchor="middle">{s}</text>
      ))}
    </g>
  );
};

const Line2: React.FC<{ k: number }> = ({ k }) => {
  const { in: a, out: b } = WORDS.L2;
  if (k < a || k >= b) return null;
  const e = ease.out(clamp((k - a) / 18)), op = Math.min(e, clamp((b - k) / 14));
  const y = TOP_Y + 20 + (1 - e) * 30;
  // one line, centred: "STARS" gold (glow), the rest white; laid out by monospace advance so the colours can split
  const fs = 62, ls = 6, adv = fs * 0.55 + ls;
  const full = WORDS.L2.text, w = monoW(full, fs, ls), x0 = 540 - w / 2;
  const goldN = "STARS".length;
  return (
    <g opacity={op} fontFamily={MONO} fontWeight={700} fontSize={fs} letterSpacing={ls}>
      <g filter="url(#li-h-gold)"><text x={x0} y={y} fill={GOLD}>{full.slice(0, goldN)}</text></g>
      <g filter="url(#li-h-big)"><text x={x0 + (goldN + 1) * adv} y={y} fill={WHITE}>{full.slice(goldN + 1)}</text></g>
    </g>
  );
};

// ---------------------------------------------------------------- DARKNESS counter
const D_LFS = 30, D_LLS = 8, D_NFS = 92, D_Y = 520;
const Darkness: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.DARKNESS;
  if (k >= b + 12) return null;
  const op = k < b ? 1 : 1 - ease.inOut(clamp((k - b) / 12));
  const n = darknessAt(k);
  // the last click (if any) for the pop + dim pulse
  let last = -99;
  for (const o of OFFS) if (k >= o[0] && o[0] >= a) last = o[0];
  const q = k - last;
  const pop = q >= 0 && q < 8 ? (1 - q / 8) ** 2 : 0;
  const dim = q >= 0 && q < 6 ? 1 - 0.45 * Math.sin((q / 6) * Math.PI) : 1;
  const s = 1 + 0.14 * pop;
  const num = `${n} %`;
  return (
    <g opacity={op} filter="url(#li-h-big)" fontFamily={MONO} fontWeight={700} fill={WHITE}>
      <text x={540 + D_LLS / 2} y={D_Y} textAnchor="middle" fontSize={D_LFS} letterSpacing={D_LLS} fill="#d9d6cf">DARKNESS</text>
      <g transform={`translate(540 ${D_Y + 92}) scale(${s.toFixed(4)})`} opacity={dim}>
        <text x={0} y={0} textAnchor="middle" fontSize={D_NFS} letterSpacing={4}>{num}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- chain-label callouts
const C_FS = 48, C_LS = 5, C_LEN = 21;
const Callout: React.FC<{ k: number; f: number; i: number; label: string }> = ({ k, f, i, label }) => {
  const q = k - f;
  if (q < 0 || q >= C_LEN) return null;
  // pops in on the click frame, fades over ~20 f; gives way to the GOOD LUCK bubble (only NO stays during it)
  const gl = WORDS.GOOD_LUCK.in, bub = f < gl && k >= gl - 4 ? clamp((gl + 2 - k) / 6) : 1;
  const op = Math.min(clamp((q + 1) / 2), 1 - ease.in(clamp((q - 6) / (C_LEN - 6)))) * bub;
  if (op <= 0.001) return null;
  const [sx, sy] = w2s(k, LAMPS_X[i], CHAIN_Y - 55); // beside the lower chain, above the puller's hand
  const w = monoW(label, C_FS, C_LS);
  // beside the chain: to the right, unless that would leave the safe area (then to the left)
  const gap = 34;
  const s = 1 + 0.25 * (1 - ease.out(clamp(q / 5))), hw = (w * s) / 2 + 16 * s; // half box width incl. the pop
  let cx = sx + gap + hw;
  if (cx + hw > SAFE.x1 - 4) cx = sx - gap - hw;
  cx = clamp(cx, SAFE.x0 + hw + 4, SAFE.x1 - hw - 4);
  const y = clamp(sy - 6 - q * 0.8, 700, SAFE.y1 - 20); // drifts up a little; always below the counter
  return (
    <g opacity={op}>
      <g transform={`translate(${cx.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)})`}>
        <rect x={-w / 2 - 16} y={-C_FS * 0.9} width={w + 32} height={C_FS * 1.24} rx={10} fill="#050506" fillOpacity={0.6} />
        <text x={C_LS / 2} y={0} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={C_FS} letterSpacing={C_LS} fill={WHITE}
          filter="url(#li-h-soft)">{label}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- GOOD LUCK SEEING. bubble
const B_FS = 40, B_LS = 4, B_H = 76, B_PAD = 28;
const Bubble: React.FC<{ k: number }> = ({ k }) => {
  const { in: a, out: b, text } = WORDS.GOOD_LUCK;
  if (k < a || k >= b) return null;
  const e = ease.out(clamp((k - a) / 6)), op = Math.min(e, clamp((b - k) / 6));
  const c = cam(k);
  const sp = heads(k).speaker;
  // fallback: a mocker leaning over the bench right of the candle
  const hw = sp ?? { x: CANDLE.x + 70, y: 1210, r: 24 };
  const [hx, hy] = w2s(k, hw.x, hw.y), hr = hw.r * c.k;
  const w = monoW(text, B_FS, B_LS) + 2 * B_PAD;
  const cx = clamp(hx + 60, SAFE.x0 + w / 2, SAFE.x1 - w / 2);
  const cy = clamp(hy - hr - 120 + (1 - e) * 16, 680, SAFE.y1 - B_H);
  const x0 = cx - w / 2, y1 = cy + B_H / 2;
  // tail from the bubble's bottom toward the head
  const tx = clamp(hx, x0 + 40, x0 + w - 70);
  const tipY = Math.max(y1 + 12, hy - hr - 10);
  const sc = 0.85 + 0.15 * e;
  return (
    <g opacity={op} filter="url(#li-h-soft)" transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})`}>
      <path d={`M ${tx - 16} ${y1 - 2} L ${hx} ${tipY} L ${tx + 22} ${y1 - 2} Z`} fill={WHITE} />
      <rect x={x0} y={cy - B_H / 2} width={w} height={B_H} rx={B_H / 2} fill={WHITE} />
      <text x={cx + B_LS / 2} y={cy + B_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={B_FS}
        letterSpacing={B_LS} fill="#0b0c10">{text}</text>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Darkness k={k} />
      {OFFS.map(([f, i, label]) => <Callout key={f} k={k} f={f} i={i} label={label} />)}
      <Bubble k={k} />
      <Line1 k={k} />
      <Line2 k={k} />
    </g>
  );
};
