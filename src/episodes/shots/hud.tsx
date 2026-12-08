// 999 SHOTS. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. L1 "WHO GETS THE SHOT?" top-centre: full at frame 0, fades 140-150; eases back 644-656 so the loop seam is seamless.
// 2. PREVIEW CARDS: every PRESSES entry (not 'final') pops a camera review photo above his camera (anchors().cam):
//    a white-bordered print with <PhotoScene kind/> clipped inside, 'SHOT #n' under it; grows out of the camera
//    (back-ease + tilt settle), develops from white, holds, slides away up-left/right (PREVIEW_LEN). The perfectionist's
//    single 'empty' card pops above anchors().lens at P_PRESS+3..P_PRESS+47 ('SHOT #1').
// 3. CARD FULL: a small red LCD-style callout near his camera during CARD_FULL (blinks 3x, then steady).
// 4. NOT YET.: a white bubble from the perfectionist's head during NOT_YET.
// 5. THE FREEZE 466-526: the screen becomes the #999 PRINT: shutter flash at 466, white border + gold rim slide in
//    466-474 around a full PhotoScene 'final', slow push-in, 'SHOT #999' tag, L2 "IT TOOK / 998 BAD SHOTS." 470-526
//    on a soft lower-third scrim; hard cut back at 526.
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import {
  CARD_FULL, FILM, FLOOR_Y, FREEZE, GOLD, INK, NOT_YET, PERF, PRESSES, PREVIEW_LEN, P_PRESS, PreviewKind, RED, WHITE, WORDS,
  cam, w2s,
} from "./tl";
import { anchors } from "./cast";
import { PhotoScene } from "./world";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
/** approx advance of a monospace caps string (Consolas ~0.55 em + letter spacing) */
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="sh-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="sh-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="sh-h-card" x="-25%" y="-25%" width="150%" height="160%">
      <feDropShadow dx={0} dy={10} stdDeviation={12} floodColor="#000" floodOpacity={0.7} />
    </filter>
    <filter id="sh-h-print" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx={0} dy={18} stdDeviation={26} floodColor="#000" floodOpacity={0.85} />
    </filter>
    <filter id="sh-h-red" x="-30%" y="-80%" width="160%" height="260%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={6} result="g" />
      <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="sh-h-gold" x="-5%" y="-5%" width="110%" height="110%">
      <feGaussianBlur in="SourceGraphic" stdDeviation={5} result="g" />
      <feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {/* photo gloss: a faint diagonal sheen on every print */}
    <linearGradient id="sh-h-gloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity={0.16} />
      <stop offset="0.42" stopColor="#fff" stopOpacity={0.03} />
      <stop offset="0.43" stopColor="#fff" stopOpacity={0} />
      <stop offset="1" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
    {/* placeholder photo tone (under PhotoScene, in case it draws nothing at a frame) */}
    <linearGradient id="sh-h-ph" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1b1838" />
      <stop offset="1" stopColor="#0b0c14" />
    </linearGradient>
    {/* the freeze: a soft lower-third scrim under L2 */}
    <linearGradient id="sh-h-scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity={0} />
      <stop offset="0.55" stopColor="#000" stopOpacity={0.42} />
      <stop offset="1" stopColor="#000" stopOpacity={0.6} />
    </linearGradient>
    <radialGradient id="sh-h-vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.6" stopColor="#000" stopOpacity={0} />
      <stop offset="1" stopColor="#000" stopOpacity={0.35} />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- L1
const TOP_FS = 58, TOP_LS = 5, TOP_Y = 340;
const Line1: React.FC<{ k: number }> = ({ k }) => {
  const L = WORDS.L1;
  const op = k < 400 ? 1 - ease.inOut(clamp((k - (L.out - 10)) / 10)) : ease.inOut(clamp((k - 644) / 12));
  if (op <= 0.001) return null;
  return (
    <text x={540 + TOP_LS / 2} y={TOP_Y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#sh-h-big)">{L.text}</text>
  );
};

// ---------------------------------------------------------------- preview cards
const CW = 300, CH = 220, BRD = 10, UP = 260, LBL_FS = 26, LBL_LS = 4;
/** one camera review print. (ax, ay) = the screen anchor it grows out of; dt = frames since the press; len = life */
const Card: React.FC<{ kind: PreviewKind; n: number; ax: number; ay: number; dt: number; len: number; tShot: number; side: number }> = ({
  kind, n, ax, ay, dt, len, tShot, side,
}) => {
  if (dt < 0 || dt >= len) return null;
  const OW = CW + 2 * BRD, OH = CH + 2 * BRD;
  // final spot: up from the anchor, clamped so print + label sit inside the safe area
  const tx = clamp(ax + side * 20, SAFE.x0 + OW / 2 + 6, SAFE.x1 - OW / 2 - 6);
  const ty = clamp(ay - UP, SAFE.y0 + OH / 2 + 10, SAFE.y1 - OH / 2 - 56);
  const pin = ease.out(clamp(dt / 8)), sc = lerp(0.18, 1, ease.back(clamp(dt / 9)));
  const outU = ease.in(clamp((dt - (len - 9)) / 9));
  const x = lerp(ax, tx, pin) + outU * 150 * side, y = lerp(ay, ty, pin) - outU * 90;
  const rot = lerp(side * -14, side * -3, ease.out(clamp(dt / 12))) + outU * side * 8;
  const op = clamp(dt / 2) * (1 - outU); // invisible on the press frame itself (frame 0 = the flash only)
  const dev = 1 - ease.out(clamp((dt - 1) / 7)); // develops from white (the capture)
  const label = `SHOT #${n}`;
  const lw = monoW(label, LBL_FS, LBL_LS) + 30;
  // a faint dotted leader from the label down to the camera
  const lead = (1 - outU) * clamp(dt / 6) * 0.55;
  return (
    <g opacity={op}>
      {lead > 0.01 && (
        <line x1={x} y1={y + OH / 2 + 56} x2={ax} y2={ay - 26} stroke={WHITE} strokeWidth={2} strokeOpacity={lead * 0.6}
          strokeDasharray="2 7" strokeLinecap="round" />
      )}
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(4)})`}>
        <g filter="url(#sh-h-card)">
          <rect x={-OW / 2} y={-OH / 2} width={OW} height={OH} rx={5} fill={WHITE} />
        </g>
        <svg x={-CW / 2} y={-CH / 2} width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} overflow="hidden">
          <rect width={CW} height={CH} fill="url(#sh-h-ph)" />
          <PhotoScene kind={kind} w={CW} h={CH} t={tShot} />
          <rect width={CW} height={CH} fill="url(#sh-h-gloss)" />
          {dev > 0.002 && <rect width={CW} height={CH} fill="#fff" opacity={dev} />}
        </svg>
        <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={1} />
        <g filter="url(#sh-h-soft)">
          <rect x={-lw / 2} y={OH / 2 + 14} width={lw} height={40} rx={20} fill={INK} fillOpacity={0.8} stroke={WHITE} strokeOpacity={0.5} strokeWidth={1.5} />
          <text x={LBL_LS / 2} y={OH / 2 + 14 + 20 + LBL_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700}
            fontSize={LBL_FS} letterSpacing={LBL_LS} fill={WHITE}>{label}</text>
        </g>
      </g>
    </g>
  );
};

const HeroCards: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const a = anchors(t);
  const [ax, ay] = w2s(t, a.cam.x, a.cam.y);
  return (
    <>
      {PRESSES.filter(([, , kind]) => kind !== "final").map(([f, n, kind], i) => (
        <Card key={f} kind={kind} n={n} ax={ax} ay={ay} dt={k - f} len={PREVIEW_LEN} tShot={f} side={i % 2 ? -1 : 1} />
      ))}
    </>
  );
};

const PerfCard: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const a = anchors(t);
  const [ax, ay] = w2s(t, a.lens.x, a.lens.y);
  return <Card kind="empty" n={1} ax={ax} ay={ay} dt={k - (P_PRESS + 3)} len={44} tShot={P_PRESS} side={-1} />;
};

// ---------------------------------------------------------------- CARD FULL
const CF_FS = 30, CF_LS = 4;
const CardFull: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const [a0, a1] = CARD_FULL;
  if (k < a0 || k >= a1) return null;
  const a = anchors(t);
  const [ax, ay] = w2s(t, a.cam.x, a.cam.y);
  const inE = ease.back(clamp((k - a0) / 7)), outE = clamp((a1 - k) / 6);
  // 3 hard blinks over the first 0.6 s, then steady
  const blink = k - a0 < 18 ? (Math.floor((k - a0) / 3) % 2 === 0 ? 1 : 0.25) : 1;
  const txt = WORDS.CARD_FULL.text;
  const w = monoW(txt, CF_FS, CF_LS) + 34 + 40, h = 54;
  const cx = clamp(ax + 150, SAFE.x0 + w / 2, SAFE.x1 - w / 2), cy = clamp(ay - 90, SAFE.y0 + h, SAFE.y1 - h);
  const x0 = cx - w / 2;
  return (
    <g opacity={outE} transform={`translate(${cx} ${cy}) scale(${inE.toFixed(4)}) translate(${-cx} ${-cy})`}>
      <line x1={x0 + 18} y1={cy + h / 2 - 4} x2={ax + 10} y2={ay - 18} stroke={RED} strokeWidth={2.5} strokeOpacity={0.8} strokeLinecap="round" />
      <circle cx={ax + 10} cy={ay - 18} r={4.5} fill={RED} />
      <g filter="url(#sh-h-soft)">
        <rect x={x0} y={cy - h / 2} width={w} height={h} rx={8} fill="#140607" fillOpacity={0.88} stroke={RED} strokeWidth={2.5} />
      </g>
      <g opacity={blink} filter="url(#sh-h-red)">
        {/* a little memory-card glyph */}
        <path d={`M${x0 + 20} ${cy - 13} h14 l7 7 v19 h-21 z`} fill="none" stroke={RED} strokeWidth={2.5} strokeLinejoin="round" />
        <line x1={x0 + 25} y1={cy - 6} x2={x0 + 25} y2={cy} stroke={RED} strokeWidth={2} />
        <line x1={x0 + 30} y1={cy - 6} x2={x0 + 30} y2={cy} stroke={RED} strokeWidth={2} />
        <line x1={x0 + 35} y1={cy - 3} x2={x0 + 35} y2={cy} stroke={RED} strokeWidth={2} />
        <text x={x0 + 58} y={cy + CF_FS * 0.36} fontFamily={MONO} fontWeight={700} fontSize={CF_FS} letterSpacing={CF_LS}
          fill={RED}>{txt}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- NOT YET. bubble
const B_FS = 40, B_LS = 3;
const NotYet: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const [a0, a1] = NOT_YET;
  if (k < a0 || k >= a1) return null;
  const h0 = anchors(t).perfHead ?? { x: PERF.x, y: FLOOR_Y - 250, r: 26 };
  const [hx, hy] = w2s(t, h0.x, h0.y);
  const hr = h0.r * cam(t).k;
  const txt = WORDS.NOT_YET.text;
  const w = monoW(txt, B_FS, B_LS) + 56, h = 76;
  const cx = clamp(hx + hr + w / 2 - 10, SAFE.x0 + w / 2, SAFE.x1 - w / 2);
  const cy = clamp(hy - hr - 70 - h / 2, SAFE.y0 + h / 2, SAFE.y1 - h / 2);
  // tail: from the bubble's bottom-left toward the head top-right
  const tb = cx - w / 2 + 48, ty = cy + h / 2;
  const tipX = hx + hr * 0.7, tipY = hy - hr * 0.9 - 10;
  const sc = ease.back(clamp((k - a0) / 8)) * (1 - ease.in(clamp((k - (a1 - 6)) / 6)));
  const wob = Math.sin((k - a0) * 0.35) * 1.2 * (1 - clamp((k - a0) / 20));
  if (sc <= 0.001) return null;
  return (
    <g transform={`translate(${tipX} ${tipY}) scale(${sc.toFixed(4)}) rotate(${wob.toFixed(2)}) translate(${-tipX} ${-tipY})`} filter="url(#sh-h-soft)">
      <path d={`M${tb - 14} ${ty - 2} L${tipX} ${tipY} L${tb + 18} ${ty - 2} Z`} fill={WHITE} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={WHITE} />
      <text x={cx + B_LS / 2} y={cy + B_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={B_FS}
        letterSpacing={B_LS} fill={INK}>{txt}</text>
    </g>
  );
};

// ---------------------------------------------------------------- THE FREEZE (#999 print)
const PR = { x0: 40, y0: 130, x1: 1040, y1: 1790 }, PB = 26; // the print rect + its white border (final)
const IW = PR.x1 - PR.x0 - 2 * PB, IH = PR.y1 - PR.y0 - 2 * PB; // inner photo size (PhotoScene draws at this size)
const L2_LINES = ["IT TOOK", "998 BAD SHOTS."];
const L2_FS = 76, L2_LS = 6;
const Freeze: React.FC<{ k: number }> = ({ k }) => {
  const [f0, f1] = FREEZE;
  if (k < f0 || k >= f1) return null;
  const p = ease.out(clamp((k - f0) / 8));
  // print rect: from the full screen to PR; the white border grows 0 -> PB
  const X0 = lerp(0, PR.x0, p), Y0 = lerp(0, PR.y0, p), X1 = lerp(1080, PR.x1, p), Y1 = lerp(1920, PR.y1, p), b = PB * p;
  const ix = X0 + b, iy = Y0 + b, iw = X1 - X0 - 2 * b, ih = Y1 - Y0 - 2 * b;
  // the photo content: drawn at IW x IH, scaled to cover the current inner rect, with a slow push-in over the hold
  const push = 1 + 0.035 * ease.inOut(clamp((k - f0) / (f1 - f0)));
  const s = Math.max(iw / IW, ih / IH) * push;
  const ox = iw / 2 - (IW / 2) * s, oy = ih / 2 - (IH / 2) * s;
  const rot = -1.1 * p;
  const flash = 0.55 * (1 - ease.out(clamp((k - f0) / 5)));
  const tagOp = ease.out(clamp((k - (f0 + 8)) / 6));
  const L = WORDS.L2;
  return (
    <g>
      <rect width={1080} height={1920} fill="#050508" />
      <g transform={`rotate(${rot.toFixed(3)} 540 960)`}>
        <g filter={p > 0.05 ? "url(#sh-h-print)" : undefined}>
          <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill={WHITE} />
        </g>
        <svg x={ix} y={iy} width={iw} height={ih} viewBox={`0 0 ${iw.toFixed(2)} ${ih.toFixed(2)}`} overflow="hidden">
          <rect width={iw} height={ih} fill="url(#sh-h-ph)" />
          <g transform={`translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(5)})`}>
            <PhotoScene kind="final" w={IW} h={IH} t={f0 - 1} />
          </g>
          <rect width={iw} height={ih} fill="url(#sh-h-vig)" />
          <rect x={0} y={ih * 0.6} width={iw} height={ih * 0.4} fill="url(#sh-h-scrim)" />
          <rect width={iw} height={ih} fill="url(#sh-h-gloss)" opacity={0.6} />
        </svg>
        {/* the thin GOLD inner rim */}
        <rect x={ix + 1.5} y={iy + 1.5} width={iw - 3} height={ih - 3} fill="none" stroke={GOLD} strokeWidth={3}
          opacity={p} filter="url(#sh-h-gold)" />
      </g>
      {/* tiny 'SHOT #999' tag, top-right of the photo, inside the safe area */}
      {tagOp > 0.001 && (
        <g opacity={tagOp} filter="url(#sh-h-soft)">
          <rect x={1000 - 200} y={300} width={200} height={42} rx={21} fill={INK} fillOpacity={0.72} stroke={GOLD} strokeWidth={1.5} />
          <circle cx={1000 - 200 + 24} cy={321} r={6} fill={GOLD} />
          <text x={1000 - 200 + 42} y={321 + 24 * 0.36} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={3} fill={WHITE}>SHOT #999</text>
        </g>
      )}
      {/* L2 on the photo, lower third */}
      <g filter="url(#sh-h-big)" fontFamily={MONO} fontWeight={700} fontSize={L2_FS} letterSpacing={L2_LS} fill={WHITE}>
        {L2_LINES.map((str, i) => {
          const e = ease.out(clamp((k - L.in - i * 7) / 12));
          if (e <= 0.001) return null;
          return (
            <text key={i} x={540 + L2_LS / 2} y={1400 + i * 96 + (1 - e) * 28} textAnchor="middle" opacity={e}>{str}</text>
          );
        })}
      </g>
      {flash > 0.002 && <rect width={1080} height={1920} fill="#fff" opacity={flash} />}
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  const frozen = k >= FREEZE[0] && k < FREEZE[1];
  return (
    <g>
      {!frozen && (
        <>
          <Line1 k={k} />
          <HeroCards k={k} t={t} />
          <PerfCard k={k} t={t} />
          <CardFull k={k} t={t} />
          <NotYet k={k} t={t} />
        </>
      )}
      <Freeze k={k} />
    </g>
  );
};
