// The four builds, drawn in each tower's LOCAL frame (origin = the middle of its base on the ground, up = -y):
// TALENT: the most beautiful: a slender glass tower with stone pilasters, balconies, arched windows, a domed crown, a spire,
//   a roof terrace with a hammock and a flag; lit windows at night; sits straight on the ground (no foundation).
// MOTIVATION: three bursts, each in a different brick (cinder blocks / small stack-bond bricks / rough stones), offset and
//   tilted at visible joints; stops at 15 storeys.
// DISCIPLINE: short, broad, straight: an ashlar plinth, concrete columns and floor slabs, brick infill in running bond,
//   deep-set windows, steel cross-bracing, a parapet. Rises one course a day from DAY 240.
// EXCUSES: a pallet of bricks going green with moss, a folding chair, a folding table with a glass of water, a cardboard sign.
import React from "react";
import { V, clamp, hash, lerp } from "../../kit/core";
import { GOLD, RED, SANS, MOT_SH, TAL_N, TAL_PLINTH, TAL_SH, mix } from "./tl";

const d = (pts: V[], close = true) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L") + (close ? "Z" : "");

export const TowerDefs: React.FC = () => (
  <defs>
    <linearGradient id="tw-glass" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stopColor="#e9f0f5" />
      <stop offset="0.38" stopColor="#9fb3c4" />
      <stop offset="0.7" stopColor="#56687a" />
      <stop offset="1" stopColor="#2b3542" />
    </linearGradient>
    <linearGradient id="tw-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecebe5" /><stop offset="1" stopColor="#c9c6bc" /></linearGradient>
    <linearGradient id="tw-stoneD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6d2c6" /><stop offset="1" stopColor="#aaa597" /></linearGradient>
    <linearGradient id="tw-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity={0.16} /><stop offset="0.45" stopColor="#fff" stopOpacity={0} />
      <stop offset="0.7" stopColor="#000" stopOpacity={0.08} /><stop offset="1" stopColor="#000" stopOpacity={0.34} />
    </linearGradient>
    <linearGradient id="tw-dome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f2f0ea" /><stop offset="0.55" stopColor="#bdbab0" /><stop offset="1" stopColor="#7d7a72" /></linearGradient>
    <linearGradient id="tw-concV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d4d2ca" /><stop offset="1" stopColor="#9e9c95" /></linearGradient>
    <radialGradient id="tw-lamp"><stop offset="0" stopColor="#fff3cf" stopOpacity={0.9} /><stop offset="1" stopColor="#ffe2a0" stopOpacity={0} /></radialGradient>
  </defs>
);

// ================================================================= TALENT
/** half width at height h (a slight taper: slender and elegant) */
export const talHW = (h: number) => (172 - 42 * clamp(h / 950)) / 2;
export const TAL_TOP = TAL_PLINTH + TAL_N * TAL_SH; // 950
const storeyY = (k: number) => -(TAL_PLINTH + k * TAL_SH);

/** one storey (k >= 1), f = how much of it is built (1 = done), pass = body or night glow */
const TalStorey: React.FC<{ k: number; f: number; glow: boolean; night: number }> = ({ k, f, glow, night }) => {
  const yb = storeyY(k), yt = yb - TAL_SH, hb = talHW(-yb), ht = talHW(-yt);
  const hw = (hb + ht) / 2, pil = 11, mull = 5, np = 3;
  const inner = 2 * hw - 2 * pil - 8, pw = (inner - (np - 1) * mull) / np;
  const arched = k % 6 === 5 || k === TAL_N - 1, balcony = k % 3 === 2;
  const done = f >= 1;
  const panes = Array.from({ length: np }, (_, i) => {
    const x = -hw + pil + 4 + i * (pw + mull), y0 = yt + 8, y1 = yb - 6;
    const vis = done ? 1 : clamp((f - 0.3 - i * 0.2) / 0.15);
    return { x, y0, y1, vis, i };
  });
  const pane = (p: { x: number; y0: number; y1: number }) => arched
    ? `M${p.x} ${p.y1} L${p.x} ${p.y0 + pw / 2} A${pw / 2} ${pw / 2} 0 0 1 ${p.x + pw} ${p.y0 + pw / 2} L${p.x + pw} ${p.y1}Z`
    : `M${p.x} ${p.y0} L${p.x + pw} ${p.y0} L${p.x + pw} ${p.y1} L${p.x} ${p.y1}Z`;
  if (glow) {
    if (night < 0.02 || !done) return null;
    return (
      <g>
        {panes.map((p) => (hash(k * 7.3 + p.i * 3.1 + 0.4) > 0.28 ? <path key={p.i} d={pane(p)} fill={hash(k * 3 + p.i) > 0.5 ? "#ffe9bd" : "#fff6dc"} opacity={night * 0.92} /> : null))}
      </g>
    );
  }
  const ph = (TAL_SH) * (done ? 1 : clamp(f / 0.9));
  return (
    <g>
      {/* the wall behind the glass (stone) + pilasters rising */}
      {done ? <path d={d([[-hb, yb], [hb, yb], [ht, yt], [-ht, yt]])} fill="url(#tw-stone)" /> : null}
      <rect x={-hw} y={yb - ph} width={pil} height={ph} fill="url(#tw-stone)" />
      <rect x={hw - pil} y={yb - ph} width={pil} height={ph} fill="url(#tw-stoneD)" />
      <rect x={-hw + 2} y={yb - ph} width={2} height={ph} fill="#fff" opacity={0.5} />
      {/* glass panes with mullions + reflections */}
      {panes.map((p) => p.vis > 0 ? (
        <g key={p.i} opacity={p.vis}>
          <path d={pane(p)} fill="url(#tw-glass)" stroke="#5b6670" strokeWidth={1.4} />
          <line x1={p.x + pw / 2} y1={p.y0 + (arched ? 4 : 0)} x2={p.x + pw / 2} y2={p.y1} stroke="#d6dbe0" strokeWidth={1.3} opacity={0.75} />
          <line x1={p.x} y1={lerp(p.y0, p.y1, 0.55)} x2={p.x + pw} y2={lerp(p.y0, p.y1, 0.55)} stroke="#d6dbe0" strokeWidth={1.1} opacity={0.6} />
          <path d={`M${p.x + pw * 0.15} ${p.y1} L${p.x + pw * 0.62} ${p.y0 + (arched ? pw * 0.3 : 0)} L${p.x + pw * 0.8} ${p.y0 + (arched ? pw * 0.3 : 0)} L${p.x + pw * 0.33} ${p.y1}Z`} fill="#ffffff" opacity={0.22} />
        </g>
      ) : null)}
      {done && <rect x={-ht} y={yt} width={2 * ht} height={7} fill="url(#tw-stoneD)" />}
      {done && <path d={d([[-hb, yb], [hb, yb], [ht, yt], [-ht, yt]])} fill="url(#tw-side)" />}
      {/* the floor slab / cornice at the bottom of the storey */}
      <rect x={-hb - 3} y={yb - 3} width={2 * hb + 6} height={5} fill="#f4f2ea" />
      <rect x={-hb - 3} y={yb + 1.5} width={2 * hb + 6} height={1.5} fill="#77746c" />
      {/* balconies: a slab and a railing */}
      {balcony && (
        <g>
          <rect x={-hb - 9} y={yb - 4} width={2 * hb + 18} height={6} fill="#f6f4ee" stroke="#8a877e" strokeWidth={1} />
          <line x1={-hb - 8} y1={yb - 17} x2={hb + 8} y2={yb - 17} stroke="#e8e6df" strokeWidth={2.4} />
          {Array.from({ length: Math.floor((2 * hb + 16) / 6) + 1 }, (_, i) => <line key={i} x1={-hb - 8 + i * 6} y1={yb - 4} x2={-hb - 8 + i * 6} y2={yb - 17} stroke="#d8d6ce" strokeWidth={1.2} />)}
        </g>
      )}
    </g>
  );
};

/** the ground storey: rusticated stone, an arched entrance, two arched windows, steps */
const TalGround: React.FC<{ glow: boolean; night: number; crack?: number }> = ({ glow, night, crack = 0 }) => {
  const yb = storeyY(0), yt = yb - TAL_SH, hw = talHW(TAL_PLINTH + TAL_SH / 2);
  const arch = (cx: number, w: number, h: number) => `M${cx - w / 2} ${yb} L${cx - w / 2} ${yb - h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${cx + w / 2} ${yb - h + w / 2} L${cx + w / 2} ${yb}Z`;
  const win = (cx: number) => `M${cx - 10} ${yb - 12} L${cx - 10} ${yb - 34} A10 10 0 0 1 ${cx + 10} ${yb - 34} L${cx + 10} ${yb - 12}Z`;
  if (glow) return night > 0.02 ? <g opacity={night}><path d={arch(0, 30, 40)} fill="#ffe6b0" /><path d={win(-50)} fill="#fff1d0" /><path d={win(50)} fill="#fff1d0" /></g> : null;
  return (
    <g>
      <rect x={-hw} y={yt} width={2 * hw} height={TAL_SH} fill="url(#tw-stoneD)" />
      {[1, 2, 3, 4, 5].map((i) => <line key={i} x1={-hw} y1={yt + i * 8.6} x2={hw} y2={yt + i * 8.6} stroke="#8d897e" strokeWidth={1.2} />)}
      <path d={arch(0, 38, 46)} fill="#e9e6dc" />
      <path d={arch(0, 30, 40)} fill="#2a2e34" />
      <path d={`M-15 ${yb - 25} A15 15 0 0 1 15 ${yb - 25}Z`} fill="url(#tw-glass)" />
      <line x1={0} y1={yb - 25} x2={0} y2={yb} stroke="#6a6e74" strokeWidth={1.5} />
      <path d={win(-50)} fill="url(#tw-glass)" stroke="#e9e6dc" strokeWidth={3} />
      <path d={win(50)} fill="url(#tw-glass)" stroke="#e9e6dc" strokeWidth={3} />
      <rect x={-hw} y={yt} width={2 * hw} height={TAL_SH} fill="url(#tw-side)" />
      {/* the base cracking at the drop */}
      {crack > 0 && (
        <g stroke="#111" strokeWidth={2.4} fill="none" strokeLinejoin="round" opacity={clamp(crack * 3)}>
          <path d={`M${-hw} ${yb - 4} L${-hw + 30 * crack} ${yb - 10} L${-hw + 60 * crack} ${yb - 5} L${-hw + 100 * crack} ${yb - 12} L${-hw + 150 * crack} ${yb - 6}`} />
          <path d={`M${hw} ${yb - 7} L${hw - 26 * crack} ${yb - 15} L${hw - 46 * crack} ${yb - 9}`} />
        </g>
      )}
    </g>
  );
};
export const TalPlinth: React.FC = () => {
  const hw = talHW(0);
  return (
    <g>
      <rect x={-hw - 8} y={-TAL_PLINTH} width={2 * hw + 16} height={TAL_PLINTH} fill="#a19d92" />
      <rect x={-hw - 8} y={-TAL_PLINTH} width={2 * hw + 16} height={3} fill="#d9d5ca" />
      <rect x={-22} y={-6} width={44} height={6} fill="#cfcbc0" />
      <rect x={-hw - 8} y={-TAL_PLINTH} width={2 * hw + 16} height={TAL_PLINTH} fill="url(#tw-side)" />
    </g>
  );
};

/** the crown: terrace + balustrade, drum + columns, ribbed dome, lantern, spire; hammock posts and the flagpole */
export const TAL_POLE_X = 58, TAL_POST_X = -58;
export const TalCrown: React.FC<{ c: number; flag: number; t: number; glow: boolean; night: number; poleSway?: number }> = ({ c, flag, t, glow, night, poleSway = 0 }) => {
  const y0 = -TAL_TOP, hw = talHW(TAL_TOP) + 2;
  const drumH = 30 * clamp(c * 2), domeK = clamp(c * 2 - 0.6), spire = clamp(c * 2.5 - 1.5);
  const dy = y0 - 8 - drumH;
  if (glow) {
    if (night < 0.02) return null;
    return (
      <g opacity={night}>
        {domeK > 0.5 && Array.from({ length: 5 }, (_, i) => <rect key={i} x={-30 + i * 14} y={y0 - 8 - drumH + 8} width={6} height={drumH - 14} fill="#ffe9bd" />)}
        {spire > 0.9 && <circle cx={0} cy={dy - 50 - 22 - 96} r={4 + 2 * Math.abs(Math.sin(t * 0.15))} fill="#ffffff" />}
        <circle cx={TAL_POLE_X} cy={y0 - 6} r={30} fill="url(#tw-lamp)" />
      </g>
    );
  }
  const fy = y0 - 168; // flag top
  const wave = (u: number) => Math.sin(u * 5 - t * 0.35) * 3 * u;
  const fw = 40, fh = 24;
  const flagPts: V[] = [];
  for (let i = 0; i <= 8; i++) flagPts.push([TAL_POLE_X + poleSway + (fw * i) / 8, fy + wave(i / 8)]);
  for (let i = 8; i >= 0; i--) flagPts.push([TAL_POLE_X + poleSway + (fw * i) / 8, fy + fh + wave(i / 8)]);
  const fl = flag;
  return (
    <g>
      {/* roof terrace slab + cornice + balustrade */}
      <rect x={-hw - 6} y={y0 - 8} width={2 * hw + 12} height={9} fill="#f4f2ea" stroke="#8a877e" strokeWidth={1} />
      {c > 0 && (
        <g>
          {/* drum with columns */}
          <rect x={-36} y={y0 - 8 - drumH} width={72} height={drumH} fill="url(#tw-stone)" />
          {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-34 + i * 13.2} y={y0 - 8 - drumH} width={4} height={drumH} fill="#fbfaf6" />)}
          {Array.from({ length: 5 }, (_, i) => <rect key={`w${i}`} x={-30 + i * 14} y={y0 - 8 - drumH + 8} width={6} height={Math.max(0, drumH - 14)} fill="#4a5664" />)}
          <rect x={-40} y={y0 - 12 - drumH} width={80} height={5} fill="#f6f4ee" />
          {/* ribbed dome */}
          {domeK > 0 && (
            <g transform={`translate(0 ${dy}) scale(1 ${domeK})`}>
              <path d={`M-38 0 C-38 -34 -18 -50 0 -54 C18 -50 38 -34 38 0Z`} fill="url(#tw-dome)" stroke="#6d6a62" strokeWidth={1.2} />
              {[-24, -11, 3, 16, 28].map((x, i) => <path key={i} d={`M${x} 0 Q${x * 0.55} -36 0 -54`} stroke="#8b887f" strokeWidth={1.2} fill="none" />)}
              <path d={`M-30 -14 Q-26 -34 -8 -46`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.6} />
            </g>
          )}
          {/* lantern + spire */}
          {spire > 0 && (
            <g>
              <rect x={-7} y={dy - 54 - 22} width={14} height={22} fill="#e9e7e0" stroke="#7a776f" strokeWidth={1} />
              <rect x={-4} y={dy - 54 - 18} width={3} height={12} fill="#4a5664" /><rect x={1.5} y={dy - 54 - 18} width={3} height={12} fill="#4a5664" />
              <path d={`M-5 ${dy - 76} L0 ${dy - 76 - 96 * spire} L5 ${dy - 76}Z`} fill="#d9d6ce" stroke="#6d6a62" strokeWidth={1} />
              <circle cx={0} cy={dy - 76 - 96 * spire} r={2.5} fill="#f2f0ea" />
            </g>
          )}
        </g>
      )}
      {/* balustrade along the terrace edge */}
      <line x1={-hw - 4} y1={y0 - 20} x2={hw + 4} y2={y0 - 20} stroke="#ebe9e2" strokeWidth={2.4} />
      {Array.from({ length: Math.floor((2 * hw + 8) / 7) + 1 }, (_, i) => <rect key={i} x={-hw - 5 + i * 7} y={y0 - 19} width={2.6} height={11} rx={1.2} fill="#dcdad2" />)}
      {/* hammock post + flagpole (the hammock is drawn with TALENT) */}
      {c > 0.5 && (
        <g>
          <rect x={TAL_POST_X - 2} y={y0 - 50} width={4} height={42} fill="#8e8a80" />
          <path d={`M${TAL_POLE_X} ${y0 - 8} L${TAL_POLE_X + poleSway} ${fy - 6}`} stroke="#c9c6bd" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={TAL_POLE_X + poleSway} cy={fy - 7} r={3} fill="#efede6" />
          {/* a lamp on the terrace */}
          <rect x={TAL_POLE_X - 1} y={y0 - 26} width={2} height={18} fill="#6d6a62" />
        </g>
      )}
      {fl > 0 && (
        <g transform={`translate(0 ${(1 - fl) * 120})`} opacity={clamp(fl * 3)}>
          <path d={d(flagPts)} fill="#f2f1ec" stroke="#5a5a5e" strokeWidth={1.2} />
          <path d={`M${TAL_POLE_X + poleSway + 13} ${fy + 7 + wave(0.35)} l4 7 l-7 -4 h8 l-7 4z`} fill="#8a8a90" />
        </g>
      )}
    </g>
  );
};

/** the whole TALENT tower standing (flex = sideways bend at height h, in px) */
export const TalentTower: React.FC<{ t: number; n: number; crown: number; flag: number; night: number; glow: boolean; flex: (h: number) => number; crack?: number; from?: number; to?: number; noGround?: boolean; poleSway?: number }> = ({ t, n, crown, flag, night, glow, flex, crack = 0, from = 0, to = TAL_N, noGround, poleSway }) => {
  const kmax = Math.min(TAL_N - 1, Math.floor(n)), out: React.ReactNode[] = [];
  for (let k = Math.max(1, from); k <= Math.min(kmax, to - 1); k++) {
    const f = k < Math.floor(n) ? 1 : n - Math.floor(n);
    if (f <= 0.001) continue;
    out.push(<g key={k} transform={`translate(${flex(TAL_PLINTH + (k + 0.5) * TAL_SH).toFixed(2)} 0)`}><TalStorey k={k} f={f} glow={glow} night={night} /></g>);
  }
  return (
    <g>
      {from === 0 && !noGround && <g transform={`translate(${flex(TAL_PLINTH + TAL_SH / 2).toFixed(2)} 0)`}><TalGround glow={glow} night={night} crack={crack} /></g>}
      {out}
      {n >= TAL_N && to >= TAL_N && <g transform={`translate(${flex(TAL_TOP).toFixed(2)} 0)`}><TalCrown c={crown} flag={flag} t={t} glow={glow} night={night} poleSway={poleSway} /></g>}
    </g>
  );
};
/** the top surface TALENT stands on (local y) while building, with the hop up when a storey is done */
export const talDeckY = (n: number) => {
  const k = Math.floor(n), f = n - k;
  if (n >= TAL_N) return -TAL_TOP - 8;
  return storeyY(k) - TAL_SH * clamp((f - 0.88) / 0.12) - 3;
};

// ================================================================= MOTIVATION
export const MOT_W = [150, 136, 124];
export const MOT_OFF = [0, 13, -9]; // each burst's base sits off-centre on the last
export const MOT_TILT = [0, 1.6, -2.4]; // degrees: crooked
type Brick = { x: number; y: number; w: number; h: number; tone: number; poly?: V[] };
const SEC_H = 5 * MOT_SH;
const MOT_BRICKS: Brick[][] = [
  // cinder blocks, running bond
  (() => { const out: Brick[] = [], W = MOT_W[0], bw = 26, bh = 12.6; for (let r = 0; r * bh < SEC_H - 0.1; r++) { const off = r % 2 ? bw / 2 : 0; for (let x = -W / 2 - off; x < W / 2; x += bw) { const x0 = Math.max(-W / 2, x), x1 = Math.min(W / 2, x + bw); if (x1 - x0 > 3) out.push({ x: x0, y: -(r + 1) * bh, w: x1 - x0, h: bh, tone: hash(r * 7 + x) }); } } return out; })(),
  // small dark bricks, stack bond (no offset: looks different)
  (() => { const out: Brick[] = [], W = MOT_W[1], bw = 15, bh = 7.6; for (let r = 0; r * bh < SEC_H - 0.1; r++) for (let x = -W / 2; x < W / 2; x += bw) { const x1 = Math.min(W / 2, x + bw); if (x1 - x > 3) out.push({ x, y: -(r + 1) * bh, w: x1 - x, h: bh, tone: hash(r * 3.1 + x * 0.7) }); } return out; })(),
  // rough stones
  (() => { const out: Brick[] = [], W = MOT_W[2]; let y = 0, r = 0; while (y < SEC_H - 0.1) { const bh = 14 + 8 * hash(r * 3.3); let x = -W / 2; let q = 0; while (x < W / 2 - 2) { const bw = Math.min(W / 2 - x, 18 + 22 * hash(r * 7.7 + q * 1.3)); const j = (k: number) => (hash(r * 11 + q * 5 + k) - 0.5) * 4; out.push({ x, y: -y - bh, w: bw, h: bh, tone: hash(r + q * 2.2), poly: [[x + 1 + j(1), -y - 1], [x + bw - 1 + j(2), -y - 1 + j(3) * 0.5], [x + bw - 1 + j(4), -y - bh + 1], [x + 1 + j(5), -y - bh + 1 + j(6) * 0.5]] }); x += bw; q++; } y += bh; r++; } return out; })(),
];
const MOT_COL = [{ b: "#8f8f95", m: "#56565c" }, { b: "#606067", m: "#a4a4aa" }, { b: "#a7a59d", m: "#3c3b38" }];
const MOT_WIN = [[[-40, -60], [30, -120]], [[22, -70], [-30, -150]], [[-18, -60], [26, -140]]] as V[][];
/** one burst section in its own frame (origin = middle of its base); built = px of it laid */
export const MotSection: React.FC<{ j: number; built: number; cracked?: number }> = ({ j, built, cracked = 0 }) => {
  if (built <= 0.5) return null;
  const W = MOT_W[j], col = MOT_COL[j];
  const rows = MOT_BRICKS[j].filter((b) => -b.y - b.h * 0.5 <= built);
  return (
    <g>
      <rect x={-W / 2} y={-Math.min(built, SEC_H)} width={W} height={Math.min(built, SEC_H)} fill={col.m} />
      {rows.map((b, i) => b.poly
        ? <path key={i} d={d(b.poly)} fill={mix(col.b, b.tone > 0.5 ? "#c9c7bf" : "#77756e", Math.abs(b.tone - 0.5))} stroke="#2e2d2a" strokeWidth={1} />
        : <rect key={i} x={b.x + 0.9} y={b.y + 0.9} width={b.w - 1.8} height={b.h - 1.8} fill={mix(col.b, b.tone > 0.5 ? "#b0b0b6" : "#4a4a50", Math.abs(b.tone - 0.5) * 0.7)} />)}
      {/* a few sloppy window holes */}
      {MOT_WIN[j].map((w, i) => -w[1] + 10 < built ? <rect key={`w${i}`} x={w[0] - 9} y={w[1] - 10} width={18} height={20} fill="#18181b" stroke="#2c2c30" strokeWidth={2} /> : null)}
      <rect x={-W / 2} y={-Math.min(built, SEC_H)} width={W} height={Math.min(built, SEC_H)} fill="url(#tw-side)" />
      {cracked > 0 && <path d={`M${-W / 2 + 10} -20 L${-W / 2 + 40} -60 L${-W / 2 + 30} -100 L${-W / 2 + 70} -150`} stroke="#0d0d0f" strokeWidth={3} fill="none" opacity={cracked} />}
    </g>
  );
};
/** the joint between bursts: a ragged dark seam with squeezed-out mortar (drawn at the top of section j) */
export const MotJoint: React.FC<{ j: number }> = ({ j }) => {
  const W = Math.max(MOT_W[j], MOT_W[j + 1] ?? 0) + 6, pts: V[] = [];
  for (let i = 0; i <= 12; i++) pts.push([-W / 2 + (W * i) / 12, -SEC_H + (hash(j * 13 + i) - 0.5) * 5]);
  return (
    <g>
      <path d={d(pts, false)} stroke="#0e0e10" strokeWidth={5} fill="none" strokeLinejoin="round" />
      {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={-W / 2 + 10 + i * (W - 20) / 5} cy={-SEC_H + 3} rx={5 + 3 * hash(i + j)} ry={2.5} fill="#bdbbb3" />)}
    </g>
  );
};
/** the frame of section j relative to the tower base (translate + rotate about the joint) */
export const motSectionFrame = (j: number) => {
  let x = 0, y = 0, a = 0;
  for (let k = 1; k <= j; k++) {
    // move up the previous section (rotated) then offset
    const r = (a * Math.PI) / 180;
    x += Math.sin(r) * SEC_H + Math.cos(r) * MOT_OFF[k];
    y -= Math.cos(r) * SEC_H - Math.sin(r) * MOT_OFF[k];
    a += MOT_TILT[k];
  }
  return { x, y, a };
};
export const MOT_SEC_H = SEC_H;

// ================================================================= DISCIPLINE
const DH = 396, DW = 200, D_SH = 48;
const D_BRICKS: Brick[] = (() => { const out: Brick[] = [], bw = 16, bh = 6.6; for (let r = 0; r * bh < DH; r++) { const off = r % 2 ? bw / 2 : 0; for (let x = -DW / 2 - off; x < DW / 2; x += bw) { const x0 = Math.max(-DW / 2, x), x1 = Math.min(DW / 2, x + bw); if (x1 - x0 > 2) out.push({ x: x0, y: -(r + 1) * bh, w: x1 - x0, h: bh, tone: hash(r * 5.3 + x * 0.31) }); } } return out; })();
export const DisciplineTower: React.FC<{ h: number; t: number; gold?: number }> = ({ h, gold = 0 }) => {
  if (h <= 0.5) return null;
  const top = -h, nS = Math.floor((h - 24) / D_SH);
  const cols = [-DW / 2, -7, DW / 2 - 14];
  return (
    <g>
      {gold > 0.01 && <rect x={-DW / 2 - 12} y={top - 12} width={DW + 24} height={h + 12} fill={GOLD} opacity={0.35 * gold} filter="url(#yc-b16)" />}
      {/* brick infill (running bond), courses appear as he lays them */}
      <rect x={-DW / 2} y={top} width={DW} height={h} fill="#4f4d49" />
      {D_BRICKS.filter((b) => -b.y <= h + 0.1 && -b.y > 22).map((b, i) => <rect key={i} x={b.x + 0.8} y={b.y + 0.8} width={b.w - 1.6} height={b.h - 1.6} fill={mix("#aaa59b", b.tone > 0.5 ? "#c9c4b8" : "#837e75", Math.abs(b.tone - 0.5) * 1.1)} />)}
      {/* the ashlar plinth */}
      {[0, 1].map((r) => Array.from({ length: 5 }, (_, i) => <rect key={`${r}${i}`} x={-DW / 2 + i * 40 + (r ? 20 : 0) - (r && i === 4 ? 20 : 0)} y={-(r + 1) * 11.5} width={r && i === 4 ? 20 : 40} height={11.5} fill={mix("#c8c5bc", "#9e9b92", hash(r * 9 + i))} stroke="#5b5953" strokeWidth={1.4} />))}
      {/* deep-set windows with lintels and sills, steel cross-bracing in alternate bays */}
      {Array.from({ length: nS }, (_, s) => {
        const yb = -24 - s * D_SH, yt = yb - D_SH;
        if (-yt > h) return null;
        return (
          <g key={s}>
            {[-55, 48].map((cx, k) => (
              <g key={k}>
                {s >= 2 ? (
                  <g>
                    <rect x={cx - 15} y={yt + 14} width={30} height={22} fill="#1d2228" />
                    <rect x={cx - 15} y={yt + 14} width={30} height={5} fill="#000" opacity={0.5} />
                    <rect x={cx - 19} y={yt + 10} width={38} height={5} fill="#c9c7c0" />
                    <rect x={cx - 18} y={yt + 36} width={36} height={4} fill="#bdbbb4" />
                  </g>
                ) : (
                  <g stroke="#34363b" strokeWidth={5} strokeLinecap="round">
                    <line x1={cx - 30} y1={yt + 8} x2={cx + 30} y2={yb - 8} />
                    <line x1={cx + 30} y1={yt + 8} x2={cx - 30} y2={yb - 8} />
                    <circle cx={cx} cy={(yt + yb) / 2} r={4} fill="#55575c" stroke="none" />
                  </g>
                )}
              </g>
            ))}
          </g>
        );
      })}
      {/* concrete columns + floor slabs (the frame) */}
      {cols.map((x, i) => <rect key={i} x={x} y={top} width={14} height={h - 22} fill="url(#tw-concV)" />)}
      {Array.from({ length: nS + 1 }, (_, s) => { const y = -24 - s * D_SH; return -y <= h ? <rect key={s} x={-DW / 2 - 4} y={y - 4} width={DW + 8} height={8} fill="#c8c6be" stroke="#7b7a74" strokeWidth={1} /> : null; })}
      {/* parapet + coping when finished */}
      {h > 384 && <rect x={-DW / 2 - 5} y={top - 2} width={DW + 10} height={7} fill="#d8d6ce" stroke="#7b7a74" strokeWidth={1} />}
      {/* rebar sticking out of the column tops while building */}
      {h < 384 && cols.map((x, i) => [3, 7, 11].map((o) => <line key={`${i}${o}`} x1={x + o} y1={top} x2={x + o} y2={top - 14} stroke="#2e2e32" strokeWidth={1.8} />))}
      <rect x={-DW / 2} y={top} width={DW} height={h} fill="url(#tw-side)" />
      {gold > 0.01 && <rect x={-DW / 2} y={top} width={DW} height={h} fill="none" stroke={GOLD} strokeWidth={3} opacity={0.8 * gold} />}
    </g>
  );
};
export const DIS_TOP = (h: number) => -h;

// ================================================================= EXCUSES
const PILE: { x: number; y: number }[] = (() => { const o: { x: number; y: number }[] = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6 - (r > 3 ? 1 : 0); c++) o.push({ x: -66 + c * 22 + (r % 2 ? 11 : 0) + (r > 3 ? 6 : 0), y: -14 - (r + 1) * 11 }); return o; })();
export const BrickPile: React.FC<{ moss: number; t: number }> = ({ moss }) => (
  <g>
    {/* pallet */}
    <rect x={-74} y={-14} width={148} height={6} fill="#8b7b62" stroke="#3b3226" strokeWidth={1.2} />
    {[-70, -20, 30, 64].map((x) => <rect key={x} x={x} y={-8} width={10} height={8} fill="#6f604b" />)}
    <rect x={-74} y={-4} width={148} height={4} fill="#7d6e57" />
    {PILE.map((b, i) => (
      <g key={i}>
        <rect x={b.x} y={b.y} width={21} height={10} fill={mix("#8e8a84", "#a8a39b", hash(i * 3.3))} stroke="#3a3836" strokeWidth={1} />
        {moss > 0.02 && hash(i * 5.7) < moss * 1.15 && <ellipse cx={b.x + 6 + 9 * hash(i)} cy={b.y + 1} rx={5 + 9 * moss * hash(i * 2.2)} ry={2.6 + 2.5 * moss} fill={mix("#5f6e4c", "#7c8a5e", hash(i * 4.4))} opacity={0.95} />}
      </g>
    ))}
    {moss > 0.3 && Array.from({ length: 8 }, (_, i) => <path key={`g${i}`} d={`M${-60 + i * 16} -80 q 3 -8 6 -1`} stroke="#6e7c56" strokeWidth={2} fill="none" opacity={(moss - 0.3) * 1.4} />)}
  </g>
);
/** the cardboard sign on a stick (planted in the pile); flip = 0..1 (the card spins to its new word at 0.5) */
export const Sign: React.FC<{ words: [string, string]; flip: number }> = ({ words, flip }) => {
  const k = Math.cos(flip * Math.PI), word = flip < 0.5 ? words[0] : words[1];
  const fs = word.length > 7 ? 21 : 25;
  return (
    <g>
      <rect x={-2.5} y={-162} width={5} height={114} fill="#8a7a5c" />
      <g transform={`translate(0 -162) scale(${Math.max(0.04, Math.abs(k)).toFixed(3)} 1)`}>
        <path d="M-58 -34 L58 -36 L60 6 L-57 8Z" fill="#cdbf9f" stroke="#5e5240" strokeWidth={2} />
        <path d="M-50 -28 L48 -30" stroke="#b9ab8a" strokeWidth={2} />
        <text x={0} y={-6} textAnchor="middle" fontFamily={'"Segoe Print", "Comic Sans MS", ' + SANS} fontWeight={900} fontSize={fs} fill={RED}>{word}</text>
      </g>
    </g>
  );
};
/** a folding chair (side view) */
export const FoldChair: React.FC = () => (
  <g stroke="#3d3f44" strokeWidth={4} strokeLinecap="round" fill="none">
    <line x1={-22} y1={0} x2={18} y2={-34} />
    <line x1={22} y1={0} x2={-14} y2={-34} />
    <line x1={-20} y1={-34} x2={22} y2={-34} stroke="#55585e" strokeWidth={6} />
    <line x1={-16} y1={-34} x2={-24} y2={-80} />
    <path d="M-23 -78 L-19 -52" stroke="#6b6e74" strokeWidth={9} />
  </g>
);
/** a folding table with a glass of water (it rattles with the tremors) */
export const TableGlass: React.FC<{ rattle: number; t: number; tipped?: number }> = ({ rattle, t, tipped = 0 }) => {
  const jx = rattle * 2.2 * Math.sin(t * 3.7), jr = rattle * 4 * Math.sin(t * 2.9 + 1);
  return (
    <g>
      <g stroke="#4a4c52" strokeWidth={3.5} strokeLinecap="round">
        <line x1={-20} y1={0} x2={14} y2={-38} /><line x1={20} y1={0} x2={-14} y2={-38} />
      </g>
      <rect x={-28} y={-42} width={56} height={5} fill="#8d8f95" stroke="#3a3c40" strokeWidth={1} />
      <g transform={`translate(${6 + jx} -42) rotate(${jr + tipped * 95})`}>
        <path d="M-7 0 L-8.5 -22 L8.5 -22 L7 0Z" fill="#dfe8ee" opacity={0.45} stroke="#e8eef2" strokeWidth={1.4} />
        {tipped < 0.3 && <path d={`M-8 ${-13 + rattle * 1.5 * Math.sin(t * 4.1)} Q0 ${-13 - rattle * 3 * Math.sin(t * 5.3)} 8 ${-13 - rattle * 1.5 * Math.sin(t * 4.1)} L7 -1 L-7 -1Z`} fill="#9ec0d8" opacity={0.75} />}
      </g>
    </g>
  );
};
