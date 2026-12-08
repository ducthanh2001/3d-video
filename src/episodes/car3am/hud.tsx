// CAR3AM. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. L1A "CAR DIES AT 3 AM." top-centre, full at frame 0 (no fade-in); L1B "WHO SHOWS UP?" rises in from 30; both out 150-160.
// 2. LABELS under each window (w2s(cx, sill + 34) baseline), size follows the camera k (24 px at FULL k 0.92); QUIET ONE
//    dimmer. A label only shows while it sits fully inside the safe area and below the battery line (fades at the edges).
// 3. BATTERY: a red battery icon + "N %" under the top lines (y 470) during WORDS.BATTERY; pops on every change, blinks at
//    1 % and 0 %, fades out 336-348.
// 4. BUBBLE "HELP. CAR DIED." types in over the phone (phoneAt) 40-44, sent at 44; 4 small copies fly to the 4 windows
//    (arrive QUIET 52 / GROUP 56 / PARTY 61 / BEST 66) and ring the window; all gone by 70.
// 5. THUMB: a drawn thumbs-up reaction badge popping at the GROUP CHAT window's upper-right corner 124-160.
// 6. SO FUNNY.: speech bubble above heads(t).party 288-312 (fallback PARTY.filmX if heads is null).
// 7. L2 "YOU ONLY NEED ONE." top-centre 420-496 (rise + fade).
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import { BATTERY, FILM, FLOOR_Y, PARTY, RED, WHITE, WINDOWS, WORDS, batteryAt, cam, u, w2s } from "./tl";
import { heads, phoneAt } from "./cast";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
const PANEL = "#0b0c10";
/** approx advance of a monospace caps string (Consolas ~0.55 em + letter spacing) */
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;
/** 0..1: how well a box sits inside the safe area (fades over `m` px past an edge; `top` overrides the top edge) */
const inSafe = (x0: number, y0: number, x1: number, y1: number, m = 24, top = SAFE.y0) =>
  clamp(1 + (x0 - SAFE.x0) / m) * clamp(1 + (SAFE.x1 - x1) / m) * clamp(1 + (y0 - top) / m) * clamp(1 + (SAFE.y1 - y1) / m);

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="c3-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="c3-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="c3-h-red" x="-40%" y="-80%" width="180%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={3} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.9} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={5} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>
);

// ---------------------------------------------------------------- top lines
const TOP_FS = 58, TOP_LS = 5, L1A_Y = 335, L1B_Y = 405, L2_Y = 360;
const TopText: React.FC<{ s: string; y: number; op: number }> = ({ s, y, op }) =>
  op <= 0.001 ? null : (
    <text x={540 + TOP_LS / 2} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#c3-h-big)">{s}</text>
  );
const Line1: React.FC<{ k: number }> = ({ k }) => {
  const A = WORDS.L1A, B = WORDS.L1B;
  const outA = 1 - ease.inOut(clamp((k - (A.out - 10)) / 10));
  const inB = ease.out(clamp((k - B.in) / 14)), outB = 1 - ease.inOut(clamp((k - (B.out - 10)) / 10));
  return (
    <g>
      {k < A.out ? <TopText s={A.text} y={L1A_Y} op={outA} /> : null}
      {k >= B.in && k < B.out ? <TopText s={B.text} y={L1B_Y + (1 - inB) * 24} op={Math.min(inB, outB)} /> : null}
    </g>
  );
};
const Line2: React.FC<{ k: number }> = ({ k }) => {
  const L = WORDS.L2;
  if (k < L.in || k >= L.out) return null;
  const e = ease.out(clamp((k - L.in) / 16)), outP = ease.inOut(clamp((L.out - k) / 12));
  return <TopText s={L.text} y={L2_Y + (1 - e) * 26} op={Math.min(e, outP)} />;
};

// ---------------------------------------------------------------- window labels
const LAB_FS = 24, LAB_LS = 2.5;
const Labels: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.LABELS;
  if (k < a) return null;
  const c = cam(k), s = c.k / 0.92;
  // in from 30; out with the white flare at the end (498-507) so the loop lands on the label-free frame 0
  const fin = ease.inOut(clamp((k - a) / 12)) * (1 - ease.inOut(u(k, b - 12, b - 3)));
  if (fin <= 0.001) return null;
  const fs = LAB_FS * s, ls = LAB_LS * s;
  return (
    <g fontFamily={MONO} fontWeight={700} letterSpacing={ls} fontSize={fs} fill={WHITE} filter="url(#c3-h-soft)">
      {WINDOWS.map((w) => {
        const [x, y] = w2s(k, w.cx, w.sill + 34);
        const hw = monoW(w.label, fs, ls) / 2;
        // only while fully on screen and below the battery line (when the camera is low/pushed in, the windows leave the top)
        const vis = inSafe(x - hw, y - fs, x + hw, y + 6, 20, 500);
        const op = fin * vis * (w.id === "QUIET" ? 0.55 : 0.92);
        if (op <= 0.01) return null;
        return <text key={w.id} x={x + ls / 2} y={y} textAnchor="middle" opacity={op}>{w.label}</text>;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- battery (red)
const BAT_Y = 470, BAT_FS = 36;
const Battery: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.BATTERY;
  if (k < a || k >= b) return null;
  const v = batteryAt(k);
  // fill: creeps a little toward the next key, then steps on it (exaggerated so the drain reads: 10 % = 40 % of the body)
  let fv = v, last = 0;
  for (let i = 0; i < BATTERY.length; i++) {
    const [f0, v0] = BATTERY[i];
    if (k >= f0) last = f0;
    if (i < BATTERY.length - 1 && k >= f0 && k < BATTERY[i + 1][0]) {
      const [f1, v1] = BATTERY[i + 1];
      fv = v0 - (v0 - v1) * 0.35 * clamp((k - f0) / (f1 - f0));
    }
  }
  const pop = last > 0 && k - last < 8 ? Math.sin(Math.PI * clamp((k - last) / 8)) : 0;
  const blink = v <= 1 ? (Math.floor(k / 6) % 2 === 0 ? 1 : 0.25) : 1;
  const op = (1 - ease.inOut(u(k, b - 12, b))) * blink;
  if (op <= 0.001) return null;
  const txt = `${v} %`, tw = monoW(txt, BAT_FS, 3);
  const BW = 60, BH = 30, gap = 18, total = BW + 6 + gap + tw;
  const x0 = 540 - total / 2, y0 = BAT_Y - BH / 2;
  const inner = BW - 8, fw = Math.max(0, inner * (fv / 25));
  const sc = 1 + 0.14 * pop, rim = v <= 1 ? RED : WHITE;
  return (
    <g opacity={op} transform={`translate(540 ${BAT_Y}) scale(${sc}) translate(-540 ${-BAT_Y})`} filter="url(#c3-h-red)">
      <rect x={x0} y={y0} width={BW} height={BH} rx={5} fill={PANEL} fillOpacity={0.6} stroke={rim} strokeWidth={3} />
      <rect x={x0 + BW + 1} y={BAT_Y - 7} width={6} height={14} rx={2} fill={rim} />
      {fw > 0.3 ? <rect x={x0 + 4} y={y0 + 4} width={fw} height={BH - 8} rx={2} fill={RED} /> : null}
      <text x={x0 + BW + 6 + gap} y={BAT_Y + BAT_FS * 0.36} fontFamily={MONO} fontWeight={700} fontSize={BAT_FS} letterSpacing={3}
        fill={RED}>{txt}</text>
    </g>
  );
};

// ---------------------------------------------------------------- the text bubble + 4 copies to the windows
const BUB_FS = 34, BUB_LS = 3, BUB_H = 64;
const FLY: Record<string, [number, number]> = { QUIET: [46, 52], GROUP: [47, 56], PARTY: [48, 61], BEST: [49, 66] };
const bubblePath = (x0: number, y0: number, w: number, h: number, tailX: number, tail: number) => {
  const r = h / 2.4;
  return `M${x0 + r} ${y0} H${x0 + w - r} Q${x0 + w} ${y0} ${x0 + w} ${y0 + r} V${y0 + h - r} Q${x0 + w} ${y0 + h} ${x0 + w - r} ${y0 + h}`
    + ` H${tailX + 12} L${tailX + 4} ${y0 + h + tail} L${tailX - 10} ${y0 + h} H${x0 + r} Q${x0} ${y0 + h} ${x0} ${y0 + h - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`;
};
/** bubble anchor (screen): above the phone, clamped into the safe area */
const bubbleAt = (k: number, w: number) => {
  const ph = phoneAt(k), [px, py] = w2s(k, ph.x, ph.y);
  const sent = ease.back(u(k, 44, 48));
  const cx = clamp(px, SAFE.x0 + w / 2 + 10, SAFE.x1 - w / 2 - 10);
  const by = clamp(py - 120 - 30 * sent, 560, SAFE.y1 - 80);
  return { px, py, cx, by };
};
const Bubble: React.FC<{ k: number }> = ({ k }) => {
  const B = WORDS.BUBBLE;
  if (k < B.in || k >= B.out) return null;
  const full = B.text, nType = Math.min(full.length, Math.floor(((k - B.in) / 4) * full.length) + 1);
  const w = monoW(full, BUB_FS, BUB_LS) + 44;
  const { px, cx, by } = bubbleAt(k, w);
  const pin = ease.back(u(k, B.in, B.in + 4));
  const mainOp = 1 - ease.inOut(u(k, 50, 58));
  const x0 = cx - w / 2, y0 = by - BUB_H / 2;
  const wT = monoW(full.slice(0, nType), BUB_FS, BUB_LS) + 44;   // the bubble grows with the typed text
  const tailX = clamp(px, x0 + 30, x0 + Math.max(60, wT - 30));
  const c = cam(k);
  return (
    <g>
      {mainOp > 0.01 ? (
        <g opacity={mainOp} transform={`translate(${cx} ${by}) scale(${0.6 + 0.4 * pin}) translate(${-cx} ${-by})`} filter="url(#c3-h-soft)">
          <path d={bubblePath(x0, y0, wT, BUB_H, tailX, 18)} fill={WHITE} />
          <text x={x0 + 22 + BUB_LS / 2} y={by + BUB_FS * 0.36} fontFamily={MONO} fontWeight={700} fontSize={BUB_FS}
            letterSpacing={BUB_LS} fill={PANEL}>{full.slice(0, nType)}</text>
        </g>
      ) : null}
      {WINDOWS.map((win) => {
        const [d0, d1] = FLY[win.id];
        if (k < d0 || k > d1 + 4) return null;
        // world-space flight: from where the bubble sat at departure to the window centre, arcing up
        const st = bubbleAt(d0, w), c0 = cam(d0);
        const bwx = (st.cx - 540) / c0.k + c0.cx, bwy = (st.by - 960) / c0.k + c0.cy;
        const p = ease.inOut(u(k, d0, d1));
        const ex = win.cx, ey = (win.top + win.sill) / 2;
        const [sx, sy] = w2s(k, lerp(bwx, ex, p), lerp(bwy, ey, p) - Math.sin(Math.PI * p) * 110);
        const sc = lerp(0.45, 0.28, p) * (c.k / 0.92);
        const op = clamp((k - d0) / 2) * (1 - u(k, d1, d1 + 2));
        const rp = u(k, d1, d1 + 4), [rx, ry] = w2s(k, ex, ey);
        return (
          <g key={win.id}>
            {op > 0.01 ? (
              <g opacity={op} transform={`translate(${sx} ${sy}) scale(${sc})`} filter="url(#c3-h-soft)">
                <path d={bubblePath(-w / 2, -BUB_H / 2, w, BUB_H, 0, 18)} fill={WHITE} />
                <text x={BUB_LS / 2} y={BUB_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={BUB_FS}
                  letterSpacing={BUB_LS} fill={PANEL}>{full}</text>
              </g>
            ) : null}
            {k >= d1 && rp < 1 ? (
              <circle cx={rx} cy={ry} r={(20 + 70 * ease.out(rp)) * c.k} fill="none" stroke={WHITE} strokeWidth={4 * (1 - rp) + 0.5}
                opacity={0.9 * (1 - rp)} />
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the thumbs-up reaction (drawn, not an emoji)
/** a thumbs-up hand in a ~100-unit box centred on 0,0: cuff on the left, fist, thumb pointing up */
const ThumbIcon: React.FC = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <rect x={-46} y={-8} width={22} height={50} rx={4} fill={WHITE} stroke={PANEL} strokeWidth={4} />
    <path
      d="M-20 -6 L-8 -12 Q0 -20 2 -36 Q4 -50 15 -48 Q26 -46 24 -30 L20 -12 L40 -12 Q51 -12 50 -1 Q49 5 45 7 Q51 11 48 18
         Q46 23 42 24 Q47 29 43 34 Q40 38 36 38 Q39 43 34 46 Q31 48 25 48 L-8 48 Q-16 48 -20 43 Z"
      fill={WHITE} stroke={PANEL} strokeWidth={4} />
    <path d="M22 7 L45 7 M24 23 L42 24 M24 37 L36 38" stroke={PANEL} strokeWidth={3} fill="none" />
  </g>
);
const Thumb: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.THUMB;
  if (k < a || k >= b) return null;
  const g = WINDOWS.find((w) => w.id === "GROUP")!;
  const s = cam(k).k / 0.92;
  const [x, y] = w2s(k, g.cx + 92, g.top + 60);
  const pin = ease.back(u(k, a, a + 7));
  const out = 1 - ease.inOut(u(k, b - 7, b));
  const bob = Math.sin(((k - a) / 30) * Math.PI * 2 * 0.9) * 4;
  const tilt = (1 - pin) * -25 + Math.sin(((k - a) / 30) * Math.PI * 2 * 0.7) * 4;
  const sc = (0.25 + 0.75 * pin) * (0.85 + 0.15 * out) * s;
  const ring = u(k, a, a + 10);
  return (
    <g opacity={out} transform={`translate(${x} ${y + bob})`} filter="url(#c3-h-big)">
      {ring < 1 ? <circle r={74 * s * (1 + 0.8 * ring)} fill="none" stroke={WHITE} strokeWidth={4} opacity={1 - ring} /> : null}
      <g transform={`scale(${sc})`}>
        <circle r={74} fill={PANEL} stroke={WHITE} strokeWidth={5} />
        <g transform={`rotate(${tilt}) translate(-2 -2)`}><ThumbIcon /></g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- SO FUNNY. (party friend speech bubble)
const SF_FS = 42, SF_LS = 4, SF_H = 76;
const SoFunny: React.FC<{ k: number }> = ({ k }) => {
  const S = WORDS.SO_FUNNY;
  if (k < S.in || k >= S.out) return null;
  const s = cam(k).k / 0.92;
  const hp = heads(k).party;
  // fallback: where he stands filming (head top ~300 world px above the road)
  const [hx, hy] = hp ? w2s(k, hp.x, hp.y - hp.r) : w2s(k, PARTY.filmX, FLOOR_Y - 300);
  const w = monoW(S.text, SF_FS, SF_LS) + 56;
  const pin = ease.back(u(k, S.in, S.in + 6));
  const out = 1 - ease.inOut(u(k, S.out - 6, S.out));
  const cx = clamp(hx - 60, SAFE.x0 + w / 2 + 10, SAFE.x1 - w / 2 - 10);
  const by = clamp(hy - 30 * s - 26 - SF_H / 2, SAFE.y0 + 260, SAFE.y1 - SF_H);
  const x0 = cx - w / 2, y0 = by - SF_H / 2;
  const tailX = clamp(hx, x0 + 34, x0 + w - 34);
  const jig = Math.sin(((k - S.in) / 30) * Math.PI * 2 * 3) * 2.5 * (k - S.in < 14 ? 1 : 0.3);
  const ax = cx, ay = by + SF_H / 2;
  return (
    <g opacity={out} transform={`translate(${ax} ${ay}) scale(${0.5 + 0.5 * pin}) rotate(${jig}) translate(${-ax} ${-ay})`}
      filter="url(#c3-h-soft)">
      <path d={bubblePath(x0, y0, w, SF_H, tailX, 26)} fill={WHITE} />
      <text x={cx + SF_LS / 2} y={by + SF_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={SF_FS}
        letterSpacing={SF_LS} fill={PANEL}>{S.text}</text>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Labels k={k} />
      <Bubble k={k} />
      <Thumb k={k} />
      <SoFunny k={k} />
      <Battery k={k} />
      <Line1 k={k} />
      <Line2 k={k} />
    </g>
  );
};
