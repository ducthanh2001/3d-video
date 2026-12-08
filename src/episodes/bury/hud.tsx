// THEY TRIED TO BURY HIM. HUD (screen space). OWNED BY THE HUD/AUDIO agent.
// 1. L1 "THEY TRIED TO BURY HIM." top-centre, full at frame 0 (the match cut lands on it), fades out 108-120.
// 2. STAY_DOWN: the left mocker's speech bubble (cast.heads(t).speaker, fallback above MOCKERS[0]) 10-60, kept below L1
//    and clear of the DIRT counter.
// 3. DIRT counter 16-255 top-centre under L1: small "DIRT" + big "n / 7" (n = LOADS landed), a pop on every landing, 7 pips;
//    at 7 / 7 the number turns RED (the pressure at its peak).
// 4. DAY counter 255-336 upper left (the mound + R.I.P. sign sit top-centre in the UNDER camera): odometer roll 1 -> 100
//    (tl.dayAt), a blinking fast-forward mark = time-lapse.
// 5. L2 "THEY DIDN'T KNOW / HE WAS A SEED." top-centre 436-556, rise + fade, "SEED." in GOLD with a glow, a dark haze
//    behind it (the gold canopy is right under it).
// Every word stays inside the phone safe area (x 60-1020, y 270-1650).
import React from "react";
import { clamp, ease } from "../../kit/core";
import { FILM, GOLD, GROUND_Y, LOADS, MOCKERS, RED, WHITE, WORDS, cam, dayAt, w2s } from "./tl";
import { heads } from "./cast";

const MONO = 'Consolas, "Lucida Console", "Courier New", monospace';
const wrap = (t: number) => ((t % FILM) + FILM) % FILM;
const SAFE = { x0: 60, x1: 1020, y0: 270, y1: 1650 };
/** approx advance of a monospace caps string (Consolas ~0.55 em + letter spacing) */
const monoW = (s: string, fs: number, ls: number) => s.length * (fs * 0.55 + ls) - ls;
type Box = { x0: number; y0: number; x1: number; y1: number };
const hit = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const DAY_NFS = 84;

export const HudDefs: React.FC = () => (
  <defs>
    <filter id="bu-h-soft" x="-20%" y="-60%" width="140%" height="220%">
      <feDropShadow dx={0} dy={2} stdDeviation={3} floodColor="#000" floodOpacity={0.9} />
    </filter>
    <filter id="bu-h-big" x="-10%" y="-50%" width="120%" height="200%">
      <feDropShadow dx={0} dy={4} stdDeviation={7} floodColor="#000" floodOpacity={0.95} />
    </filter>
    <filter id="bu-h-red" x="-20%" y="-60%" width="140%" height="220%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={3} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.9} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={6} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="bu-h-gold" x="-30%" y="-80%" width="160%" height="260%">
      <feGaussianBlur in="SourceAlpha" stdDeviation={4} result="b" />
      <feFlood floodColor="#000" floodOpacity={0.95} /><feComposite in2="b" operator="in" result="sh" />
      <feGaussianBlur in="SourceGraphic" stdDeviation={9} result="g" />
      <feMerge><feMergeNode in="sh" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="bu-h-haze" x="-30%" y="-100%" width="160%" height="300%">
      <feGaussianBlur stdDeviation={34} />
    </filter>
    <clipPath id="bu-h-day-clip"><rect x={-40} y={-DAY_NFS * 0.98} width={80} height={DAY_NFS * 1.24} /></clipPath>
  </defs>
);

// ---------------------------------------------------------------- top lines
const TOP_FS = 56, TOP_LS = 4, TOP_Y = 340, TOP_DY = 76;
const L1: React.FC<{ k: number }> = ({ k }) => {
  const { out } = WORDS.L1;
  const op = 1 - ease.inOut(clamp((k - (out - 12)) / 12));
  if (op <= 0.001) return null;
  return (
    <text x={540 + TOP_LS / 2} y={TOP_Y} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={TOP_FS}
      letterSpacing={TOP_LS} fill={WHITE} opacity={op} filter="url(#bu-h-big)">{WORDS.L1.text}</text>
  );
};

const L2: React.FC<{ k: number }> = ({ k }) => {
  const { in: a, out: b } = WORDS.L2;
  if (k < a || k >= b) return null;
  const outP = ease.inOut(clamp((b - k) / 12));
  const e1 = ease.out(clamp((k - a) / 16)), e2 = ease.out(clamp((k - a - 10) / 16));
  const seedE = ease.back(clamp((k - a - 18) / 12));            // "SEED." lands last, a little pop
  const glow = 0.75 + 0.25 * Math.sin(((k - a) / 30) * Math.PI * 2 * 0.8);
  const adv = TOP_FS * 0.55 + TOP_LS;
  const w2 = monoW("HE WAS A SEED.", TOP_FS, TOP_LS), x2 = 540 - w2 / 2;
  const xs = x2 + 9 * adv;                                      // where "SEED." starts
  const ws = monoW("SEED.", TOP_FS, TOP_LS);
  const y2 = TOP_Y + TOP_DY + (1 - e2) * 26;
  const pcx = xs + ws / 2, pcy = y2 - TOP_FS * 0.36;
  return (
    <g opacity={outP}>
      {/* a dark haze behind the two lines: the gold canopy sits right under them */}
      <ellipse cx={540} cy={TOP_Y + 22} rx={430} ry={105} fill="#000" opacity={0.55 * Math.max(e1, e2)} filter="url(#bu-h-haze)" />
      <g fontFamily={MONO} fontWeight={700} fontSize={TOP_FS} letterSpacing={TOP_LS}>
        <text x={540 + TOP_LS / 2} y={TOP_Y + (1 - e1) * 26} textAnchor="middle" fill={WHITE} opacity={e1} filter="url(#bu-h-big)">
          THEY DIDN&apos;T KNOW
        </text>
        <text x={x2} y={y2} fill={WHITE} opacity={e2} filter="url(#bu-h-big)">HE WAS A</text>
        <g transform={`translate(${pcx.toFixed(1)} ${pcy.toFixed(1)}) scale(${(0.7 + 0.3 * seedE).toFixed(4)}) translate(${(-pcx).toFixed(1)} ${(-pcy).toFixed(1)})`}
          opacity={clamp(seedE * 1.4) * e2}>
          <text x={xs} y={y2} fill={GOLD} filter="url(#bu-h-gold)" opacity={0.6 + 0.4 * glow}>SEED.</text>
          <text x={xs} y={y2} fill={GOLD}>SEED.</text>
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- DIRT counter (top-centre under L1)
const D_LFS = 30, D_LLS = 8, D_NFS = 84, D_NLS = 6, D_LY = 448, D_NY = 530, D_PY = 566;
const loadsAt = (k: number) => LOADS.filter(([f]) => k >= f).length;
const dirtBox = (): Box => {
  const w = monoW("7 / 7", D_NFS, D_NLS);
  return { x0: 540 - w / 2 - 20, y0: D_LY - D_LFS - 10, x1: 540 + w / 2 + 20, y1: D_PY + 14 };
};
const Dirt: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.DIRT;
  if (k < a || k >= b) return null;
  const op = Math.min(ease.out(clamp((k - a) / 4)), ease.inOut(clamp((b - k) / 10)));
  const n = loadsAt(k), last = LOADS[n - 1]?.[0] ?? a;
  const q = k - last;
  const pop = q >= 0 && q < 10 ? 0.28 * Math.exp(-q / 3) * (1 + 0.15 * (n - 1)) : 0;
  const peak = n >= LOADS.length;
  const pipW = 26, gap = 12, pipsW = LOADS.length * pipW + (LOADS.length - 1) * gap;
  const py = D_NY - D_NFS * 0.36;
  return (
    <g opacity={op}>
      <text x={540 + D_LLS / 2} y={D_LY} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={D_LFS}
        letterSpacing={D_LLS} fill="#d9d6cf" filter="url(#bu-h-soft)">DIRT</text>
      <g transform={`translate(540 ${py}) scale(${(1 + pop).toFixed(4)}) translate(-540 ${-py})`}>
        <text x={540 + D_NLS / 2} y={D_NY} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={D_NFS}
          letterSpacing={D_NLS} fill={peak ? RED : WHITE} filter={peak ? "url(#bu-h-red)" : "url(#bu-h-big)"}>{`${n} / ${LOADS.length}`}</text>
      </g>
      {/* 7 pips: one clump of dirt each, filled as it lands */}
      <g filter="url(#bu-h-soft)">
        {LOADS.map(([f], i) => {
          const on = k >= f, pi = on ? clamp((k - f) / 5) : 0;
          const x = 540 - pipsW / 2 + i * (pipW + gap);
          return (
            <rect key={i} x={x} y={D_PY - 9} width={pipW} height={10} rx={2}
              fill={peak ? RED : WHITE} fillOpacity={on ? 0.4 + 0.6 * pi : 0}
              stroke={peak ? RED : WHITE} strokeOpacity={0.7} strokeWidth={2} />
          );
        })}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- STAY DOWN. (speech bubble)
const B_FS = 40, B_LS = 4, B_PADX = 26, B_H = 68, B_TOP_MIN = 368;
const StayDown: React.FC<{ k: number; t: number }> = ({ k, t }) => {
  const { in: a, out: b, text } = WORDS.STAY_DOWN;
  if (k < a || k >= b) return null;
  const e = ease.back(clamp((k - a) / 7)), op = Math.min(clamp((k - a) / 3), ease.inOut(clamp((b - k) / 7)));
  const c = cam(t);
  const sp = heads(t).speaker;
  let hx: number, hy: number, hr: number;
  if (sp) { [hx, hy] = w2s(t, sp.x, sp.y); hr = sp.r * c.k; }
  else { [hx, hy] = w2s(t, MOCKERS[0].x, GROUND_Y - 272); hr = 28 * c.k; }   // ASSUMPTION: a ~300 px standing mocker (rig.ts), head centre ~272 up
  const w = monoW(text, B_FS, B_LS) + 2 * B_PADX;
  const headTop = hy - hr;
  // preferred: centred above the head; never above B_TOP_MIN (L1 lives at y 340)
  let y0 = Math.max(B_TOP_MIN, headTop - 26 - B_H);
  let x0 = hx - w / 2;
  // if that would sit on the head, slide the bubble to the right of the head (smoothly, as the camera moves)
  // (only when the head is actually inside the bubble's band: a head above the clamped bubble, off the top in CLOSE, does not count)
  const over = clamp((y0 + B_H - (headTop - 8)) / 22) * clamp((hy + hr + 8 - y0) / 22);
  x0 += over * (w / 2 + hr + 22);
  x0 = clamp(x0, SAFE.x0, SAFE.x1 - w);
  // never over the DIRT counter: slide left of it, else drop under it
  if (k >= WORDS.DIRT[0] - 2) {
    const d = dirtBox();
    if (hit({ x0, y0, x1: x0 + w, y1: y0 + B_H }, d)) {
      if (d.x0 - 14 - w >= SAFE.x0) x0 = d.x0 - 14 - w; else y0 = d.y1 + 12;
    }
  }
  y0 = clamp(y0, B_TOP_MIN, SAFE.y1 - B_H);
  const x1 = x0 + w, y1 = y0 + B_H, cx = x0 + w / 2, cy = y0 + B_H / 2;
  // tail: from the bubble edge facing the head, pointing at it (stops short of the head)
  let base: [number, number][], root: [number, number];
  if (hy > y1) { const bx = clamp(hx, x0 + 26, x1 - 26); base = [[bx - 14, y1 - 1], [bx + 14, y1 - 1]]; root = [bx, y1]; }
  else if (hx < x0) { const by = clamp(hy, y0 + 20, y1 - 20); base = [[x0 + 1, by - 13], [x0 + 1, by + 13]]; root = [x0, by]; }
  else if (hx > x1) { const by = clamp(hy, y0 + 20, y1 - 20); base = [[x1 - 1, by - 13], [x1 - 1, by + 13]]; root = [x1, by]; }
  else { const bx = clamp(hx, x0 + 26, x1 - 26); base = [[bx - 14, y0 + 1], [bx + 14, y0 + 1]]; root = [bx, y0]; }
  const dx = hx - root[0], dy = hy - root[1], d = Math.hypot(dx, dy) || 1;
  let reach = clamp(d - hr - 10, 8, 60);
  // a head above the bubble (CLOSE camera): a short nub only, never up into L1
  if (dy < 0) reach = Math.min(reach, Math.max(6, (root[1] - 356) / Math.max(0.2, -dy / d)));
  const tx = root[0] + (dx / d) * reach, ty = root[1] + (dy / d) * reach;
  const sc = 0.6 + 0.4 * e;
  return (
    <g opacity={op} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${sc.toFixed(4)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`} filter="url(#bu-h-soft)">
      <path d={`M${base[0][0].toFixed(1)} ${base[0][1].toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} L${base[1][0].toFixed(1)} ${base[1][1].toFixed(1)}`}
        fill="#0b0c10" stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={x0} y={y0} width={w} height={B_H} rx={18} fill="#0b0c10" fillOpacity={0.92} stroke={WHITE} strokeWidth={2.5} />
      {/* cover the bubble's outline where the tail joins it */}
      <path d={`M${base[0][0].toFixed(1)} ${base[0][1].toFixed(1)} L${(root[0] + (tx - root[0]) * 0.25).toFixed(1)} ${(root[1] + (ty - root[1]) * 0.25).toFixed(1)} L${base[1][0].toFixed(1)} ${base[1][1].toFixed(1)} Z`}
        fill="#0b0c10" />
      <text x={cx + B_LS / 2} y={cy + B_FS * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={B_FS}
        letterSpacing={B_LS} fill={WHITE}>{text}</text>
    </g>
  );
};

// ---------------------------------------------------------------- DAY counter (time-lapse odometer, upper left)
const DAY_LFS = 30, DAY_LS = 8, DAY_X = 92, DAY_LY = 448, DAY_NY = 530;
const DIG_W = DAY_NFS * 0.6;
const dayV = (k: number) => (k < 255 ? 1 : k > 330 ? 100 : 1 + 99 * ((k - 255) / 75));
const wheel = (v: number, d: number) => {
  if (d === 0) { const i = Math.floor(v), f = v - i; return (i % 10) + ease.inOut(clamp((f - 0.45) / 0.55)); } // units snap: readable mid-roll
  const p = Math.pow(10, d);
  return (Math.floor(v / p) % 10) + clamp(((v % p) / p) * 10 - 9);
};
const Digit: React.FC<{ pos: number; x: number; op: number }> = ({ pos, x, op }) => {
  const a = Math.floor(pos), f = pos - a, h = DAY_NFS * 1.05;
  if (op <= 0.001) return null;
  return (
    <g clipPath="url(#bu-h-day-clip)" transform={`translate(${x.toFixed(1)} 0)`} opacity={op}>
      {[0, 1].map((j) => {
        const n = (((a + j) % 10) + 10) % 10, dy = (j - f) * h;
        if (Math.abs(dy) >= h) return null;
        return <text key={j} x={0} y={dy} textAnchor="middle" fillOpacity={1 - (Math.abs(dy) / h) * 0.85}>{n}</text>;
      })}
    </g>
  );
};
const Day: React.FC<{ k: number }> = ({ k }) => {
  const [a, b] = WORDS.DAY;
  if (k < a || k >= b) return null;
  const op = Math.min(ease.out(clamp((k - a) / 5)), ease.inOut(clamp((b - k) / 6)));
  // the odometer value; once it lands on 100 it holds (tl.dayAt) with a small pop
  const v = k >= 330 ? dayAt(k) : dayV(k);
  const pop = k >= 330 ? 0.22 * Math.exp(-(k - 330) / 3) : 0;
  const lblW = monoW("DAY", DAY_LFS, DAY_LS);
  const show = (d: number) => clamp((v - Math.pow(10, d) + 0.6) / 0.6);   // leading digits appear as they are reached
  const blink = (Math.floor(k / 4) % 2 === 0 ? 1 : 0.35) * (k < 330 ? 1 : 0);
  const nx = DAY_X + DIG_W * 0.5;
  const py = DAY_NY - DAY_NFS * 0.36;
  return (
    <g opacity={op} filter="url(#bu-h-soft)">
      <text x={DAY_X} y={DAY_LY} fontFamily={MONO} fontWeight={700} fontSize={DAY_LFS} letterSpacing={DAY_LS} fill="#d9d6cf">DAY</text>
      {/* fast-forward mark = time-lapse */}
      <g transform={`translate(${DAY_X + lblW + 22} ${DAY_LY - 22})`} fill={WHITE} opacity={blink}>
        <path d="M0 0 L16 11 L0 22 Z" /><path d="M16 0 L32 11 L16 22 Z" />
      </g>
      <g transform={`translate(${DAY_X} ${py}) scale(${(1 + pop).toFixed(4)}) translate(${-DAY_X} ${-py})`}>
        <g transform={`translate(0 ${DAY_NY})`} fontFamily={MONO} fontWeight={700} fontSize={DAY_NFS} fill={WHITE} filter="url(#bu-h-big)">
          {/* left-aligned: hundreds / tens appear as they are reached, pushing the units right */}
          <Digit pos={wheel(v + 1e-6, 2)} x={nx} op={show(2)} />
          <Digit pos={wheel(v + 1e-6, 1)} x={nx + DIG_W * show(2)} op={show(1)} />
          <Digit pos={wheel(v + 1e-6, 0)} x={nx + DIG_W * (show(2) + show(1))} op={1} />
        </g>
      </g>
    </g>
  );
};

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const k = wrap(t);
  return (
    <g>
      <Dirt k={k} />
      <Day k={k} />
      <StayDown k={k} t={k} />
      <L1 k={k} />
      <L2 k={k} />
    </g>
  );
};
