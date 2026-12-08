// THEY PULLED HIM BACK. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. L1 "THEY PULLED HIM BACK." top-centre (y 340): full at frame 0, fades out 148-160.
// 2. "GET BACK." bubble from heads(t).speaker 206-250 (NOT ENOUGH) (fallback: the mocker nearest the hero), tail to the head.
// 3. TENSION counter 0-358 (y ~470): white -> RED from ~80 %, 100 at 345, flashes 345-352, pops + shakes at RELEASE 352, gone by 358.
// 4. DISTANCE counter 360-460: 0 -> 1,000 M over the flight (DIST keys), same slot as TENSION.
// 5. L2A 'IF LIFE IS PULLING YOU BACK,' 470-596, then L2B (tl.ts) below it 505-596, its GOLD_WORDS match (COMEBACK) in GOLD.
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease, lerp } from "../../kit/core";
import { DIST, FIG_S, FILM, GOLD, GROUND_Y, MOCK_X, RED, RELEASE, TENSION, WHITE, WORDS, cam, w2s } from "./tl";
import { heads } from "./cast";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;
const commas = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="sl-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="sl-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="sl-h-glow" x="-20%" y="-80%" width="140%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={3} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.9} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={8} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>
);

// ---------------------------------------------------------------- top lines
const TOP_FS = 58, TOP_LS = 5, TOP_Y = 340;
const Line1: React.FC<{ k: number }> = ({ k }) => {
  const op = 1 - ease.inOut(clamp((k - (WORDS.L1.out - 12)) / 12));
  if (op <= 0.001) return null;
  return (
    <text x={540 + TOP_LS / 2} y={TOP_Y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#sl-h-big)">{WORDS.L1.text}</text>
  );
};
// L2A (28 chars) needs a smaller size to fit x 60-1020: 28 * (50 * 0.55 + 3) = 854 px
const L2_LS = 3, L2_Y = 340, L2_DY = 66, L2_MAXW = 940;
/** integrator: auto-fit. Wrap a line in two near its middle space if it is too wide at 50 px, then pick one font size that fits every row */
const fitFs = (rows: string[]) => Math.min(50, ...rows.map((r) => ((L2_MAXW + L2_LS) / r.length - L2_LS) / 0.55));
const wrap2 = (s: string): string[] => {
  if (monoW(s, 46, L2_LS) <= L2_MAXW) return [s];
  const mid = s.length / 2; let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
};
const L2Row: React.FC<{ k: number; a: number; b: number; y: number; fs: number; children: React.ReactNode }> = ({ k, a, b, y, fs, children }) => {
  if (k < a || k >= b) return null;
  const e = ease.out(clamp((k - a) / 16)), op = Math.min(e, clamp((b - k) / 12));
  return (
    <text x={540 + L2_LS / 2} y={y + (1 - e) * 28} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={fs}
      letterSpacing={L2_LS} fill={WHITE} opacity={op} filter="url(#sl-h-big)">{children}</text>
  );
};
/** words of L2B to set in GOLD (the user's line 2 has changed several times; add the new gold word here if it changes) */
const GOLD_WORDS = ["NEXT LEVEL.", "COMEBACK", "GO FURTHER.", "FLY FURTHER.", "LAUNCH", "LOADING"];
const goldRow = (row: string, gw: string) => {
  const gi = row.indexOf(gw);
  if (gi < 0) return <>{row}</>;
  return <>{row.slice(0, gi)}<tspan fill={GOLD}>{gw}</tspan>{row.slice(gi + gw.length)}</>;
};
const Line2: React.FC<{ k: number }> = ({ k }) => {
  const A = WORDS.L2A, B = WORDS.L2B;
  // L2A first (470), alone and readable; L2B on its own line(s) below from 505 (+8 f for its 2nd row), its GOLD part in GOLD
  const gw = GOLD_WORDS.find((w) => B.text.includes(w)) ?? B.text.slice(B.text.lastIndexOf(" ") + 1);
  const rowsB = wrap2(B.text), fs = fitFs([A.text, ...rowsB]);
  return (
    <g>
      <L2Row k={k} a={A.in} b={A.out} y={L2_Y} fs={fs}>{A.text}</L2Row>
      {rowsB.map((r, i) => (
        <L2Row key={i} k={k} a={B.in + i * 8} b={B.out} y={L2_Y + L2_DY * (1.25 + i)} fs={fs}>{goldRow(r, gw)}</L2Row>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- GET BACK. bubble
const B_FS = 46, B_LS = 4, B_PADX = 30, B_H = 84;
const GetBack: React.FC<{ k: number }> = ({ k }) => {
  const { in: a, out: b, text } = WORDS.GET_BACK;
  if (k < a || k >= b) return null;
  const sp = heads(k).speaker;
  const c = cam(k);
  const [hx, hy] = sp ? w2s(k, sp.x, sp.y) : w2s(k, MOCK_X[3], GROUND_Y - 175 * FIG_S);
  const hr = (sp ? sp.r : 30) * c.k;
  const op = Math.min(ease.out(clamp((k - a) / 4)), clamp((b - k) / 6));
  const s = ease.back(clamp((k - a) / 7));
  const w = monoW(text, B_FS, B_LS) + 2 * B_PADX;
  // above-right of the head, below the TENSION counter (y >= 620), inside the safe area
  const cx = clamp(hx + 70, SAFE.x0 + w / 2 + 4, SAFE.x1 - w / 2 - 4);
  const cy = clamp(hy - hr - 150, 620 + B_H / 2, SAFE.y1 - B_H / 2);
  const x0 = cx - w / 2, y0 = cy - B_H / 2, y1 = cy + B_H / 2;
  // tail from the bubble bottom toward the head (clamped on-screen when the speaker is off the left edge)
  const bx = clamp(hx, x0 + 40, x0 + w - 40);
  const tipX = clamp(lerp(bx, hx, 0.7), 20, 1060), tipY = Math.max(y1 + 24, Math.min(hy - hr - 14, y1 + 90));
  return (
    <g opacity={op} filter="url(#sl-h-soft)" transform={`translate(${bx} ${y1}) scale(${s.toFixed(4)}) translate(${-bx} ${-y1})`}>
      <path d={`M ${bx - 16} ${y1 - 2} L ${tipX} ${tipY} L ${bx + 16} ${y1 - 2} Z`} fill="#0b0c10" fillOpacity={0.92} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={x0} y={y0} width={w} height={B_H} rx={22} fill="#0b0c10" fillOpacity={0.92} stroke={WHITE} strokeWidth={2.5} />
      <rect x={bx - 14} y={y1 - 5} width={28} height={6} fill="#0b0c10" />
      <text x={cx + B_LS / 2} y={cy + B_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={B_FS}
        letterSpacing={B_LS} fill={WHITE}>{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- counters (TENSION 0-360, DISTANCE 360-460)
const C_LFS = 30, C_LLS = 10, C_NFS = 104, C_LY = 446, C_NY = 548;
/** smooth (eased per segment) interpolation of keyed values */
const smoothK = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, ease.inOut((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
};
// the contract keys (100 at 330, flash 330-360)
const TKEYS: [number, number][] = TENSION;
const mixHex = (a: string, b: string, u: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(lerp(p(a, i), p(b, i), u)).toString(16).padStart(2, "0")).join("");
};
const Counter: React.FC<{ label: string; value: string; unit: string; color: string; op: number; scale?: number; glow?: boolean }> = ({ label, value, unit, color, op, scale = 1, glow }) => {
  if (op <= 0.001) return null;
  const uFs = C_NFS * 0.6;
  const nw = monoW(value, C_NFS, 2), uw = monoW(unit, uFs, 2);
  const total = nw + 18 + uw, x0 = 540 - total / 2, py = C_NY - C_NFS * 0.35;
  return (
    <g opacity={op} transform={`translate(540 ${py}) scale(${scale.toFixed(4)}) translate(-540 ${-py})`}>
      <text x={540 + C_LLS / 2} y={C_LY} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={C_LFS} letterSpacing={C_LLS}
        fill={color} fillOpacity={0.85} filter="url(#sl-h-soft)">{label}</text>
      <g filter={glow ? "url(#sl-h-glow)" : "url(#sl-h-big)"} fontFamily={MONO} fontWeight={700} fill={color}>
        <text x={x0} y={C_NY} fontSize={C_NFS} letterSpacing={2}>{value}</text>
        <text x={x0 + nw + 18} y={C_NY} fontSize={uFs} letterSpacing={2}>{unit}</text>
      </g>
    </g>
  );
};
const PEAK = 345, FADE_END = RELEASE + 6; // flash red at 100 % PEAK..RELEASE, pop + shake at RELEASE (the snap), gone by 358
const Tension: React.FC<{ k: number }> = ({ k }) => {
  const [a] = WORDS.TENSION;
  if (k < a || k >= FADE_END) return null;
  const v = Math.round(smoothK(TKEYS, k));
  const red = clamp((v - 80) / 7);
  const peak = k >= PEAK && k < RELEASE;
  const flash = peak ? (Math.floor((k - PEAK) / 3) % 2 === 0 ? 1 : 0.5) : 1;
  const op = (1 - clamp((k - RELEASE) / (FADE_END - RELEASE))) * flash;
  const changed = Math.round(smoothK(TKEYS, k - 1)) !== v; // a tiny tick-pop each time the number changes
  const snap = k >= RELEASE ? Math.exp(-(k - RELEASE) / 2.5) : 0; // the snap: a pop + a short decaying shake
  const shx = snap * 10 * Math.sin((k - RELEASE) * 2.6), shy = snap * 5 * Math.cos((k - RELEASE) * 3.3);
  return (
    <g transform={`translate(${shx.toFixed(2)} ${shy.toFixed(2)})`}>
      <Counter label="TENSION" value={String(v)} unit="%" color={mixHex(WHITE, RED, red)} op={op}
        scale={(peak ? 1.08 : 1) + (changed ? 0.025 : 0) + snap * 0.18} glow={red > 0.5} />
    </g>
  );
};
const Distance: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.DISTANCE;
  if (k < a || k >= b) return null;
  const v = Math.round(smoothK(DIST, k) / 5) * 5;
  const op = clamp((k - a + 1) / 5) * (1 - clamp((k - (b - 8)) / 8));
  const land = clamp(1 - Math.abs(k - (DIST[1][0] + 2)) / 6) * 0.08;
  return <Counter label="DISTANCE" value={commas(v)} unit="M" color={WHITE} op={op} scale={1 + land} />;
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Tension k={k} />
      <Distance k={k} />
      <GetBack k={k} />
      <Line1 k={k} />
      <Line2 k={k} />
    </g>
  );
};
