// SKIP. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. LINE1 "WOULD YOU PRESS IT?" top-centre: full at frame 0 (the loop arrives with it), out 60-70, back 612-626, held to 629.
// 2. SKIP_LABEL: a thin pill + leader line to the red button (cast.remoteAt through tl.w2s), 0-72 and 596-629.
// 3. AGE under his feet (HERO_X, FLOOR_Y + 40 world), odometer roll on every change, extra spins in the burst 356-410.
// 4. TAGS (pale blue, tl.GHOST) above ghosts.ghostHead(...), fallback upper right of the hero.
// 5. NO_REWIND (red) callout next to the remote, 425-480, a small shake on each REWIND_PRESS.
// 6. LINE2 "THE HARD PARTS / WERE HIS LIFE." top-centre 482-556 (gentle rise + fade).
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease } from "../../kit/core";
import {
  AGE_KEYS, BURST, FILM, FLOOR_Y, GHOST, HERO_X, LAMP, LINE1, LINE2, NO_REWIND, RED, REMOTE, REWIND_PRESS, SKIP_LABEL, TAGS,
  WHITE, cam, w2s,
} from "./tl";
import { heroHead, remoteAt } from "./cast";
import { ghostHead } from "./ghosts";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
/** approx advance of a monospace caps string (Consolas ~0.55 em + letter spacing) */
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="sk-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="sk-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="sk-h-blue" x="-20%" y="-80%" width="140%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={3} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.85} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={6} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="sk-h-red" x="-20%" y="-80%" width="140%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={3} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.9} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={7} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <clipPath id="sk-h-age-clip"><rect x={-60} y={-AGE_NFS * 0.98} width={120} height={AGE_NFS * 1.24} /></clipPath>
  </defs>
);

// ---------------------------------------------------------------- top lines
const TOP_FS = 58, TOP_LS = 5, TOP_Y = 362;
const Line1: React.FC<{ k: number }> = ({ k }) => {
  // full at 0..60, out by 70, back in 612-626 (eased), full 626..629
  const op = k < LINE1.in2 ? 1 - ease.inOut(clamp((k - (LINE1.out - 10)) / 10)) : ease.inOut(clamp((k - LINE1.in2) / 14));
  if (op <= 0.001) return null;
  return (
    <text x={540 + TOP_LS / 2} y={TOP_Y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#sk-h-big)">{LINE1.text}</text>
  );
};
const L2_LINES = ["THE HARD PARTS", "WERE HIS LIFE."];
const Line2: React.FC<{ k: number }> = ({ k }) => {
  if (k < LINE2.in || k >= LINE2.out) return null;
  const outP = clamp((LINE2.out - k) / 12);
  return (
    <g filter="url(#sk-h-big)" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS} letterSpacing={TOP_LS} fill={WHITE}>
      {L2_LINES.map((s, i) => {
        const e = ease.out(clamp((k - LINE2.in - i * 10) / 16));
        return (
          <text key={i} x={540 + TOP_LS / 2} y={TOP_Y + i * 76 + (1 - e) * 26} textAnchor="middle" opacity={Math.min(e, outP)}>{s}</text>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the remote's red button (screen)
/** ASSUMPTION: remoteAt gives the remote's centre (world) and rot in degrees; the big button sits in the upper half */
const buttonS = (t: number) => {
  const r = remoteAt(t), a = (r.rot * Math.PI) / 180, ly = -REMOTE.h * 0.22;
  const [x, y] = w2s(t, r.x - Math.sin(a) * ly, r.y + Math.cos(a) * ly);
  const [cx, cy] = w2s(t, r.x, r.y);
  return { x, y, cx, cy, k: cam(t).k, vis: r.vis };
};

const P_FS = 30, P_LS = 4, P_H = 58, P_PADX = 26;
const SkipLabel: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  let op = 0;
  if (k < SKIP_LABEL.out) op = 1 - ease.inOut(clamp((k - (SKIP_LABEL.out - 10)) / 10));
  else if (k >= SKIP_LABEL.in2) op = ease.inOut(clamp((k - SKIP_LABEL.in2) / 10));
  const b = buttonS(t);
  op *= clamp(b.vis);
  if (op <= 0.001) return null;
  const w = monoW(SKIP_LABEL.text, P_FS, P_LS) + 2 * P_PADX;
  // up and slightly right of the button, below LINE1, clear of the remote top and the lamp (right)
  const remTop = b.cy - (REMOTE.h / 2) * b.k;
  const cx = clamp(b.x + 40, SAFE.x0 + w / 2, SAFE.x1 - w / 2);
  let cyP = Math.min(remTop - 150, b.y - 260);
  // never over his head or the lamp shade (the CALL MOM note): if the pill overlaps one, lift it above it
  const h = heroHead(t), [hx, hy] = w2s(t, h.x, h.y), hr = h.r * b.k;
  const [lx0, ly0] = w2s(t, LAMP.x - 70, LAMP.shadeY - 60), [lx1, ly1] = w2s(t, LAMP.x + 70, LAMP.shadeY + 50);
  const avoid = [{ x0: hx - hr - 10, y0: hy - hr - 10, x1: hx + hr + 10, y1: hy + hr + 10 }, { x0: lx0, y0: ly0, x1: lx1, y1: ly1 }];
  for (let it = 0; it < 3; it++) for (const a of avoid) {
    if (cx - w / 2 < a.x1 && cx + w / 2 > a.x0 && cyP - P_H / 2 < a.y1 && cyP + P_H / 2 > a.y0) cyP = a.y0 - P_H / 2 - 14;
  }
  cyP = clamp(cyP, 470, SAFE.y1 - P_H);
  const x0 = cx - w / 2, y0 = cyP - P_H / 2, y1 = cyP + P_H / 2;
  // leader: from the pill's bottom edge (above the button, clamped inside the pill) to just outside the button
  const lx = clamp(b.x, x0 + P_H / 2, x0 + w - P_H / 2);
  const dx = b.x - lx, dy = b.y - y1, d = Math.hypot(dx, dy) || 1;
  const gap = REMOTE.btnR * b.k + 12;
  const ex = b.x - (dx / d) * gap, ey = b.y - (dy / d) * gap;
  const pulse = 0.5 + 0.5 * Math.sin((k / 30) * Math.PI * 2 * 1.2);
  return (
    <g opacity={op} filter="url(#sk-h-soft)">
      <line x1={lx} y1={y1} x2={ex} y2={ey} stroke={WHITE} strokeWidth={2.5} strokeOpacity={0.85} strokeLinecap="round" />
      <circle cx={ex} cy={ey} r={5 + pulse * 1.5} fill={RED} />
      <rect x={x0} y={y0} width={w} height={P_H} rx={P_H / 2} fill="#0b0c10" fillOpacity={0.82} stroke={WHITE} strokeWidth={2.5} />
      <text x={cx + P_LS / 2} y={cyP + P_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={P_FS}
        letterSpacing={P_LS} fill={WHITE}>{SKIP_LABEL.text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- AGE (odometer)
const AGE_NFS = 56, AGE_LFS = 26, AGE_LS = 6, AGE_DY = 40;
const DIG_W = AGE_NFS * 0.6;
const linK = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return b > a ? va + (vb - va) * (t - a) / (b - a) : vb;
  }
  return keys[keys.length - 1][1];
};
/** continuous age (odometer position): = tl.ageAt (integers on every hold) */
const ageV = (k: number) => linK(AGE_KEYS, k);
const B0 = BURST[0], B1 = 410;
/** the burst: the units wheel spins 3 extra full turns, accelerating (lands on the same digit) */
const burstSpin = (k: number) => (k <= B0 || k >= B1 ? 0 : 30 * ease.inOut(clamp((k - B0) / (B1 - B0))));
const wheel = (v: number, d: number) => {
  if (d === 0) return v % 10;
  const p = Math.pow(10, d);
  return (Math.floor(v / p) % 10) + clamp(((v % p) / p) * 10 - 9);
};
const Digit: React.FC<{ pos: number; x: number }> = ({ pos, x }) => {
  const a = Math.floor(pos), f = pos - a, h = AGE_NFS * 1.05;
  return (
    <g clipPath="url(#sk-h-age-clip)" transform={`translate(${x} 0)`}>
      {[0, 1].map((j) => {
        const n = (((a + j) % 10) + 10) % 10, dy = (j - f) * h;
        if (Math.abs(dy) >= h) return null;
        return <text key={j} x={0} y={dy} textAnchor="middle" fillOpacity={1 - (Math.abs(dy) / h) * 0.85}>{n}</text>;
      })}
    </g>
  );
};
const Age: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const c = cam(t);
  const s = clamp(0.55 + 0.4 * c.k, 1.0, 1.45); // CLOSE 1.45, MID 1.11, BEDSIDE 1.2, WIDE 1.0 (number >= 56 px)
  const v = ageV(k);
  const lblW = monoW("AGE", AGE_LFS, AGE_LS);
  const total = lblW + 14 + 2 * DIG_W;
  let [sx, sy] = w2s(t, HERO_X, FLOOR_Y + AGE_DY);
  sx = clamp(sx, SAFE.x0 + (total / 2) * s + 6, SAFE.x1 - (total / 2) * s - 6);
  sy = clamp(sy, SAFE.y0 + AGE_NFS * s, SAFE.y1 - 16 * s);
  const x0 = -total / 2;
  let pop = 0; // a small lift when a roll settles
  const still = (q: number) => Math.abs(ageV(q) - ageV(q - 1)) < 0.01;
  if (still(k)) for (let j = 1; j <= 6; j++) if (!still(k - j)) { pop = (1 - (j - 1) / 6) * 0.12; break; }
  const spin = burstSpin(k);
  return (
    <g transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${(s * (1 + pop)).toFixed(4)})`} filter="url(#sk-h-soft)" fill={WHITE}>
      <text x={x0} y={0} fontFamily={MONO} fontWeight={700} fontSize={AGE_LFS} letterSpacing={AGE_LS} fill="#d9d6cf">AGE</text>
      <g fontFamily={MONO} fontWeight={700} fontSize={AGE_NFS}>
        <Digit pos={wheel(v + 1e-6, 1)} x={x0 + lblW + 14 + 0.5 * DIG_W} />
        <Digit pos={wheel(v + 1e-6, 0) + spin} x={x0 + lblW + 14 + 1.5 * DIG_W} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- ghost tags (pale blue)
const T_FS = 38, T_LS = 4;
const Tag: React.FC<{ k: number; t: number; i: number }> = ({ k, t, i }) => {
  const tg = TAGS[i];
  if (k < tg.in || k >= tg.out) return null;
  const e = ease.out(clamp((k - tg.in) / 8)), op = Math.min(e, clamp((tg.out - k) / 6));
  const c = cam(t);
  const gh = ghostHead(tg.on, t);
  let hx: number, hy: number, hr: number;
  if (gh) { [hx, hy] = w2s(t, gh.x, gh.y); hr = gh.r * c.k; }
  else { const h = heroHead(t); [hx, hy] = w2s(t, h.x + 150, h.y - 90); hr = 0; }
  const w = monoW(tg.text, T_FS, T_LS);
  let cx = clamp(hx, SAFE.x0 + w / 2 + 4, SAFE.x1 - w / 2 - 4);
  let y = clamp(hy - hr - 36 + (1 - e) * 12, 470, SAFE.y1 - 10);
  // never over the hero's (white) head: if the label box would touch it, lift the label above his head
  const hh = heroHead(t), [hsx, hsy] = w2s(t, hh.x, hh.y), hsr = hh.r * c.k;
  if (Math.abs(cx - hsx) < w / 2 + hsr + 14 && y > hsy - hsr - T_FS - 12 && y - T_FS < hsy + hsr + 12) {
    y = Math.max(470, hsy - hsr - 28);
    cx = clamp(Math.max(cx, hsx + w / 2 - hsr), SAFE.x0 + w / 2 + 4, SAFE.x1 - w / 2 - 4);
  }
  return (
    <g opacity={op}>
      <rect x={cx - w / 2 - 14} y={y - T_FS * 0.86} width={w + 28} height={T_FS * 1.18} rx={10} fill="#05080c" opacity={0.62} />
      <g filter="url(#sk-h-blue)">
        <text x={cx + T_LS / 2} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={T_FS} letterSpacing={T_LS} fill={GHOST}>{tg.text}</text>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- NO REWIND (red callout)
const N_FS = 46, N_LS = 5;
const NoRewind: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  if (k < NO_REWIND.in || k >= NO_REWIND.out) return null;
  const op = Math.min(clamp((k - NO_REWIND.in) / 3), clamp((NO_REWIND.out - k) / 10));
  let shx = 0, shy = 0; // a small shake on each REWIND press
  for (const p of REWIND_PRESS) {
    const q = k - p;
    if (q >= 0 && q < 9) { const a = 9 * (1 - q / 9); shx += Math.sin(q * 2.6) * a; shy += Math.cos(q * 3.3) * a * 0.5; }
  }
  const b = buttonS(t);
  const w = monoW(NO_REWIND.text, N_FS, N_LS);
  const cx = clamp(b.cx + 120 + w / 2, SAFE.x0 + w / 2, SAFE.x1 - w / 2) + shx;
  const y = clamp(b.cy - 170, 470, SAFE.y1 - 10) + shy;
  // leader from under the word's left end down to the remote's edge
  const lx = cx - w / 2 + 20, ly = y + 14;
  const dx = b.cx - lx, dy = b.cy - ly, d = Math.hypot(dx, dy) || 1, gap = (REMOTE.w * 0.7) * b.k + 8;
  return (
    <g opacity={op} filter="url(#sk-h-red)">
      <line x1={lx} y1={ly} x2={b.cx - (dx / d) * gap} y2={b.cy - (dy / d) * gap} stroke={RED} strokeWidth={2.5} strokeLinecap="round" />
      <text x={cx + N_LS / 2} y={y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={N_FS} letterSpacing={N_LS} fill={RED}>{NO_REWIND.text}</text>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Age k={k} t={k} />
      {TAGS.map((_, i) => <Tag key={i} k={k} t={k} i={i} />)}
      <NoRewind k={k} t={k} />
      <SkipLabel k={k} t={k} />
      <Line1 k={k} />
      <Line2 k={k} />
    </g>
  );
};
