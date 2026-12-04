// Screen-space words: the persistent top label "YOU CAN'T." (its red 'T cracks on every twist, chips on every wall punch and
// flies off on the drop),
// the two-line sub-captions under it, speech bubbles (white box, black caps, one coloured keyword, tail to the speaker)
// thought clouds and the free-flying echo bubbles of the canyon. Markup in strings: {r:WORD} red, {g:WORD} gold, {w:WORD}
// grey, {u:WORD} white italic + underlined (captions only).
import React from "react";
import { V, clamp, ease, hash, lerp } from "../../kit/core";
import { springF } from "../../kit/motion";
import { DROP2, GOLD, INK, LBL, RED, SANS, SERIF, SIL2, WHITE, capsW, rot2, sm } from "./tl";
import { GRIND, heart3 } from "./wall_tl";

const KEY: Record<string, string> = { r: RED, g: GOLD, w: "#9a9aa0", u: "" };
export const parts = (s: string) => s.split(/(\{[rgwu]:[^}]+\})/).filter(Boolean).map((q) => (q.startsWith("{") ? { w: q.slice(3, -1), c: KEY[q[1]], u: q[1] === "u" } : { w: q, c: "", u: false }));
export const plain = (s: string) => parts(s).map((p) => p.w).join("");

// ---------------------------------------------------------------- the persistent label
const LY = 200, FS = 124;
/** approximate advance widths of Georgia bold caps (em) */
const GW: Record<string, number> = { Y: 0.68, O: 0.78, U: 0.77, " ": 0.25, C: 0.7, A: 0.73, N: 0.8, "'": 0.27, T: 0.67, ".": 0.27 };
const gw = (s: string) => [...s].reduce((a, c) => a + (GW[c] ?? 0.72) * FS, 0);
/** crack polylines on the 'T chunk (local coords, origin = chunk baseline left) */
const CRACKS: { at: number; d: string }[] = [
  { at: LBL.crack1, d: "M44 -78 L52 -60 L47 -46 L55 -30" },
  { at: LBL.crack2, d: "M55 -30 L50 -14 L58 0 M47 -46 L32 -52 L20 -66" },
  { at: LBL.loose, d: "M20 -66 L8 -70 M52 -60 L70 -66 L84 -60 M50 -14 L38 -6 L30 2 M58 -10 L72 -18" },
];
/** scene 3: every grind punch knocks a chip off the 'T (glyph-local coords: apostrophe x 10-25, crossbar x 35-117 y -86..-73,
 *  stem x 63-90, foot x 52-102 y -12..0). c = where it breaks off, s = size; a crack runs from it into the glyph. Chips come off
 *  the edges and corners only, so the T stays a T; they get bigger toward the end. */
const CHIPS: { c: V; s: number }[] = [
  { c: [118, -89], s: 8 }, { c: [104, 1], s: 8 }, { c: [20, -48], s: 6 }, { c: [39, -60], s: 8 }, { c: [60, -40], s: 7 },
  { c: [92, -90], s: 7 }, { c: [51, 1], s: 9 }, { c: [113, -58], s: 10 }, { c: [13, -94], s: 8 }, { c: [93, -28], s: 8 },
  { c: [33, -89], s: 9 }, { c: [122, -76], s: 11 }, { c: [98, -4], s: 9 }, { c: [55, -70], s: 6 }, { c: [60, -16], s: 9 },
];
const CHIP_AT = GRIND.map((h) => h.at);
/** an irregular chip outline around c (closed path) */
const chipPts = (k: number, c: V, s: number): V[] => Array.from({ length: 7 }, (_, q) => { const a = (q / 7) * Math.PI * 2 + hash(k * 3.1) * 2, r = s * (0.6 + 0.6 * hash(k * 11 + q * 1.7)); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.85] as V; });
const CHIP_P = CHIPS.map((ch, k) => chipPts(k, ch.c, ch.s));
const dPts = (pts: V[], close = true) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L") + (close ? "Z" : "");
/** the crack each chip leaves, running from the break toward the middle of the glyph */
const CHIP_CR = CHIPS.map((ch, k) => {
  const pts: V[] = [ch.c], aim: V = [76, -48];
  let p = ch.c;
  for (let q = 1; q <= 3; q++) {
    const dx = aim[0] - p[0], dy = aim[1] - p[1], d = Math.hypot(dx, dy) || 1, st = 7 + 5 * hash(k * 5 + q) + ch.s * 0.25;
    p = [p[0] + (dx / d) * st + (hash(k * 7 + q) - 0.5) * 9, p[1] + (dy / d) * st + (hash(k * 9 + q) - 0.5) * 9];
    pts.push(p);
  }
  return dPts(pts, false);
});
const chipsDone = (t: number) => CHIP_AT.reduce((s, a) => s + ease.out(clamp((t - a) / 5)), 0);
/** the 'T chunk's pose at t (before it is knocked off): angle (deg, about local (6, 0)), dx, dy */
const tPose = (t: number) => {
  let ang = 0, dx = 0, dy = 0;
  if (t >= LBL.crack2) ang = 8 * ease.back(clamp((t - LBL.crack2) / 8));
  if (t >= LBL.loose) {
    const k = t - LBL.loose, n = chipsDone(t);
    // each punch tips it further and lets it sag: battered and barely hanging by the freeze
    ang = 8 + 12 * ease.out(clamp(k / 6)) + 7 * Math.exp(-k / 26) * Math.sin(k * 0.55) + 2.5 * Math.sin(k * 0.21) * (1 - (0.5 * n) / 15) + 0.7 * n;
    dy = 6 * ease.out(clamp(k / 6)) + 0.55 * n;
    // every punch: a quick damped wobble + a sideways rattle
    for (const a of CHIP_AT) {
      const u = t - a;
      if (u < 0 || u > 16) continue;
      ang += 7 * Math.exp(-u / 3.2) * Math.sin(u * 1.5);
      dx += 4.5 * Math.exp(-u / 2.6) * Math.sin(u * 2.6);
      dy += 2.5 * Math.exp(-u / 2) * (u < 1 ? u : 1);
    }
    // the silence: it trembles with each heartbeat
    if (t >= SIL2[0] && t < LBL.off) { const hb = heart3(t); ang += 2.6 * hb * Math.sin(t * 2.7); dy += 1.6 * hb; dx += 1.2 * hb * Math.sin(t * 3.9); }
  }
  return { ang, dx, dy };
};
/** glyph-local -> screen for a 'T pose */
const tToScreen = (tx: number, q: { ang: number; dx: number; dy: number }, p: V): V => { const r = rot2([p[0] - 6, p[1]], q.ang); return [tx + q.dx + 6 + r[0], LY + q.dy + r[1]]; };
const TFONT = { fontFamily: SERIF, fontWeight: 700, fontSize: FS } as const;
export const TopLabel: React.FC<{ t: number }> = ({ t }) => {
  const w1 = gw("YOU CAN"), wT = gw("'T"), wD = gw("."), sp = 16;
  const total = w1 + sp + wT + wD;
  const off = t >= LBL.off;
  // after the 'T leaves, "YOU CAN." re-centres
  const close = sm(LBL.off + 6, LBL.off + 18, t);
  const x0 = 540 - lerp(total, w1 + wD + 4, close) / 2;
  const tx = x0 + w1 + sp;
  const gold = off ? sm(LBL.off, LBL.off + 6, t) : 0;
  // the 'T chunk: cracked -> tilted 8 deg -> hanging loose, wobbling -> chipped on every punch -> knocked off
  let { ang, dx, dy } = tPose(t), op = 1;
  const tick = (a: number) => (t >= a ? Math.exp(-(t - a) / 4) : 0);
  if (off) {
    const k = t - LBL.off, q0 = tPose(LBL.off - 0.01);
    ang = q0.ang + k * 26; dx = q0.dx + k * 17; dy = q0.dy - k * 22 + 0.5 * 1.9 * k * k; op = 1 - sm(24, 34, k);
  }
  const jolt = (tick(LBL.crack1) + tick(LBL.crack2) + tick(LBL.loose)) * 3;
  const stroke = { stroke: "#000", strokeWidth: 9, paintOrder: "stroke" as const };
  const dotX = off ? lerp(tx + wT, x0 + w1 + 4, close) : tx + wT;
  const nChip = CHIP_AT.filter((a) => t >= a).length;
  return (
    <g fontFamily={SERIF} fontWeight={700} fontSize={FS}>
      <text x={x0} y={LY} fill={gold > 0 ? GOLD : WHITE} opacity={0.4 * gold} filter="url(#yc-b16)">YOU CAN</text>
      <text x={x0} y={LY} fill={WHITE} {...stroke}>
        <tspan>YOU </tspan>
        <tspan fill={gold > 0.5 ? GOLD : WHITE}>CAN</tspan>
      </text>
      <text x={dotX} y={LY} fill={gold > 0.5 ? GOLD : WHITE} {...stroke}>.</text>
      {op > 0.01 && (
        <g transform={`translate(${(tx + dx + (jolt > 0.05 ? Math.sin(t * 9) * jolt : 0)).toFixed(1)} ${(LY + dy).toFixed(1)}) rotate(${ang.toFixed(2)} 6 0)`} opacity={op}>
          <defs>
            <clipPath id="yc-tglyph" clipPathUnits="userSpaceOnUse"><text x={0} y={0} {...TFONT}>'T</text></clipPath>
            {nChip > 0 && (
              <mask id="yc-tchips" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x={-60} y={-160} width={260} height={220}>
                <rect x={-60} y={-160} width={260} height={220} fill="#fff" />
                {CHIP_P.slice(0, nChip).map((p, k) => <path key={k} d={dPts(p)} fill="#000" />)}
              </mask>
            )}
          </defs>
          <g mask={nChip > 0 ? "url(#yc-tchips)" : undefined}>
            <text x={0} y={0} fill={RED} opacity={0.55} filter="url(#yc-b6)">'T</text>
            <text x={0} y={0} fill={RED} {...stroke}>'T</text>
            <g clipPath="url(#yc-tglyph)">
              <g transform="translate(26 0)">{CRACKS.map((c, i) => {
                if (t < c.at) return null;
                const grow = clamp((t - c.at) / 4);
                return (
                  <g key={i}>
                    <path d={c.d} stroke="#1a0503" strokeWidth={5.5} fill="none" strokeLinejoin="round" strokeDasharray={300} strokeDashoffset={300 * (1 - grow)} />
                    <path d={c.d} stroke="#ffd0c8" strokeWidth={1.6} fill="none" opacity={0.85 * Math.exp(-(t - c.at) / 10)} />
                  </g>
                );
              })}</g>
              {/* the punch cracks + the dark broken faces of the chips */}
              {CHIP_AT.map((a, k) => {
                if (t < a) return null;
                const u = t - a, grow = clamp(u / 3);
                return (
                  <g key={`k${k}`}>
                    <path d={CHIP_CR[k]} stroke="#1a0503" strokeWidth={2.4} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={200} strokeDashoffset={200 * (1 - grow)} />
                    <path d={CHIP_CR[k]} stroke="#ffe0d8" strokeWidth={1.4} fill="none" opacity={0.9 * Math.exp(-u / 6)} />
                    <path d={dPts(CHIP_P[k])} stroke="#1a0503" strokeWidth={3} fill="none" strokeLinejoin="round" />
                  </g>
                );
              })}
            </g>
          </g>
        </g>
      )}
      {/* chips that fall when it cracks */}
      {[LBL.crack1, LBL.crack2, LBL.loose].map((a, i) => {
        const k = t - a;
        if (k < 0 || k > 22) return null;
        return Array.from({ length: 3 + i }, (_, q) => {
          const vx = (hash(i * 7 + q) - 0.5) * 6, x = tx + 40 + vx * k, y = LY - 40 + q * 8 + 0.5 * 1.4 * k * k;
          return <rect key={`${i}${q}`} x={x} y={y} width={5 + 3 * hash(q + i)} height={4 + 3 * hash(q * 3 + i)} fill={RED} opacity={1 - k / 22} transform={`rotate(${k * 30} ${x} ${y})`} />;
        });
      })}
      {/* the piece each punch knocks off: one chunk (the chip's shape) + a few crumbs, falling and spinning under the label */}
      {CHIP_AT.map((a, k) => {
        const u = t - a;
        if (u < 0 || u > 30) return null;
        const q = tPose(a), c = tToScreen(tx, q, CHIPS[k].c), s = CHIPS[k].s;
        const vx = (CHIPS[k].c[0] > 76 ? 1 : -1) * (1.5 + 2.5 * hash(k * 2.3)), vy = -3 - 3 * hash(k * 4.1), g = 1.25;
        const x = c[0] + vx * u, y = c[1] + vy * u + 0.5 * g * u * u, fade = 1 - sm(16, 30, u);
        const loc = CHIP_P[k].map((p) => rot2([(p[0] - CHIPS[k].c[0]) * 0.7, (p[1] - CHIPS[k].c[1]) * 0.7], q.ang));
        return (
          <g key={`f${k}`} opacity={fade}>
            <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(u * (hash(k) > 0.5 ? 17 : -17)).toFixed(1)})`}>
              <path d={dPts(loc)} fill={RED} stroke="#1a0503" strokeWidth={2.5} strokeLinejoin="round" />
            </g>
            {[0, 1, 2].map((m) => {
              const mx = c[0] + (vx + (hash(k * 5 + m) - 0.5) * 6) * u, my = c[1] + (vy - 1 - 2 * hash(k * 3 + m)) * u + 0.5 * g * u * u, r = 1.6 + 1.4 * hash(k + m * 7) + s * 0.05;
              return <rect key={m} x={mx - r} y={my - r} width={2 * r} height={2 * r} fill={RED} transform={`rotate(${(u * 31 + m * 40).toFixed(0)} ${mx.toFixed(1)} ${my.toFixed(1)})`} />;
            })}
          </g>
        );
      })}
    </g>
  );
};
export const labelTip = (t: number): V => [540 + gw("YOU CAN") / 2 + 40, LY - 40 + (t > DROP2 ? 0 : 0)];

// ---------------------------------------------------------------- two-line sub-captions (under the label)
/** l1 / l2 = the two lines (either may be ""), a1 / a2 = when each pops, end = when both go; fs1 / fs2 = max font sizes */
export type Cap = { l1: string; a1: number; l2: string; a2: number; end: number; fs1?: number; fs2?: number };
const CapLine: React.FC<{ s: string; y: number; a: number; t: number; end: number; big?: boolean; fsMax?: number }> = ({ s, y, a, t, end, big, fsMax }) => {
  if (!s || t < a || t > end) return null;
  const pl = plain(s), fs0 = fsMax ?? (big ? 90 : 76), fs = Math.min(fs0, 1000 / capsW(pl, 1));
  const op = (a <= 0 ? 1 : sm(a, a + 4, t)) * (1 - sm(end - 6, end, t));
  const pop = lerp(0.6, 1, springF(t, a, 0.55, 3.2));
  return (
    <g transform={`translate(540 ${y}) scale(${pop.toFixed(3)}) translate(-540 ${-y})`} opacity={op}>
      <text x={540} y={y} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={1} stroke="#000" strokeWidth={10} paintOrder="stroke">
        {parts(s).map((p, i) => <tspan key={i} fill={p.c || WHITE} fontStyle={p.u ? "italic" : undefined} textDecoration={p.u ? "underline" : undefined}>{p.w}</tspan>)}
      </text>
    </g>
  );
};
export const SubCaption: React.FC<{ c: Cap; t: number }> = ({ c, t }) => (
  <g>
    <CapLine s={c.l1} y={328} a={c.a1} t={t} end={c.end} fsMax={c.fs1} />
    <CapLine s={c.l2} y={c.l1 ? 428 : 340} a={c.a2} t={t} end={c.end} big fsMax={c.fs2} />
  </g>
);

// ---------------------------------------------------------------- speech bubbles + thought clouds
export type Line = { a: number; b: number; s: string; big?: boolean };
/** inside a white bubble gold text gets a deeper gold so it reads on white */
const words = (s: string) => parts(s).map((q, i) => <tspan key={i} fill={q.c === GOLD ? "#c98a00" : q.c || INK}>{q.w}</tspan>);
/** a line that starts at frame <= 0 is already fully up on frame 0 (the hook frame) */
const opPop = (l: Line, t: number) => ({ op: (l.a <= 0 ? 1 : sm(l.a, l.a + 3, t)) * (1 - sm(l.b - 5, l.b, t)), pop: l.a <= 0 ? 1 : ease.back(clamp((t - l.a) / 8)) });
/** head = speaker head on screen (the tail tip). The box sits above the head (or below it, tail up, when the head is high/off
 *  the top). fs = max font size; box = an explicit box centre (echo bubbles on the canyon walls); echo = a ringing double outline. */
/** where a Bubble's box sits (screen): centre + font size (the flying insults leave from here) */
export const bubbleBox = (s: string, head: V, minY = 520, fsMax = 60): { c: V; fs: number } => {
  const pl = plain(s), fs = Math.min(fsMax, 960 / capsW(pl, 1)), w = capsW(pl, fs) + 64, h = fs * 1.6;
  const hx = clamp(head[0], 60, 1020), below = head[1] - 170 < minY;
  const x0 = clamp(hx - w * 0.5, 24, 1056 - w);
  const yc = below ? clamp(head[1] + 150, minY + h / 2, 1700) : clamp(head[1] - 160, minY + h / 2, 1760);
  return { c: [x0 + w / 2, yc], fs };
};
export const Bubble: React.FC<{ l: Line; t: number; head: V; minY?: number; dx?: number; fs?: number; box?: V; echo?: number; gold?: boolean }> = ({ l, t, head, minY = 520, dx = 0, fs: fsMax, box, echo = 0, gold }) => {
  const pl = plain(l.s), fs = Math.min(fsMax ?? (l.big ? 74 : 60), 960 / capsW(pl, 1)), w = capsW(pl, fs) + 64, h = fs * 1.6;
  const { op, pop } = opPop(l, t);
  const hx = clamp(head[0], 60, 1020), below = !box && head[1] - 170 < minY;
  const x0 = box ? clamp(box[0] - w / 2, 24, 1056 - w) : clamp(hx - w * 0.5 + dx, 24, 1056 - w);
  const yc = box ? box[1] : below ? clamp(head[1] + 150, minY + h / 2, 1700) : clamp(head[1] - 160, minY + h / 2, 1760);
  const tip: V = box ? [hx, head[1]] : below ? [hx, Math.max(head[1] + 46, minY - 30)] : [hx, head[1] - 52];
  const tipBelow = box ? tip[1] < yc : below;
  const ty = tipBelow ? yc - h / 2 + 2 : yc + h / 2 - 2, tx = clamp(tip[0], x0 + 30, x0 + w - 30);
  const ring = echo > 0 ? (t - l.a) / 12 : 0;
  return (
    <g opacity={op} transform={`translate(${tip[0]} ${tip[1]}) scale(${pop.toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`}>
      {echo > 0 && [0, 1].map((k) => { const e = clamp(ring - k * 0.35); if (e <= 0 || e >= 1) return null; const g = 8 + 40 * e * echo; return <rect key={k} x={x0 - g} y={yc - h / 2 - g} width={w + 2 * g} height={h + 2 * g} rx={24 + g} fill="none" stroke={gold ? GOLD : "#ffffff"} strokeWidth={5 * (1 - e)} opacity={0.8 * (1 - e)} />; })}
      {gold && <rect x={x0 - 10} y={yc - h / 2 - 10} width={w + 20} height={h + 20} rx={30} fill={GOLD} opacity={0.35} filter="url(#yc-b16)" />}
      <path d={`M${tx - 16} ${ty} L${tip[0]} ${tip[1]} L${tx + 16} ${ty} Z`} fill="#fff" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={x0} y={yc - h / 2} width={w} height={h} rx={24} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={gold ? 6 : 3} />
      <path d={`M${tx - 14} ${ty + (tipBelow ? 2 : -2)} L${tip[0]} ${tip[1]} L${tx + 14} ${ty + (tipBelow ? 2 : -2)} Z`} fill="#fff" />
      <text x={x0 + w / 2} y={yc + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l.s)}</text>
    </g>
  );
};
export const Thought: React.FC<{ l: Line; t: number; head: V; at: V; gold?: boolean }> = ({ l, t, head, at, gold }) => {
  const pl = plain(l.s), fs = Math.min(62, 820 / capsW(pl, 1)), w = capsW(pl, fs) + 40, h = 92;
  const { op, pop } = opPop(l, t);
  const cx = clamp(at[0], w / 2 + 50, 1030 - w / 2), cy = at[1];
  const puffs: [number, number, number][] = [];
  const nx = Math.max(3, Math.round(w / 70));
  for (let i = 0; i <= nx; i++) { const x = cx - w / 2 + (w * i) / nx; puffs.push([x, cy - h / 2, 30 + 8 * hash(i * 3.3)], [x, cy + h / 2, 28 + 8 * hash(i * 5.1)]); }
  puffs.push([cx - w / 2 - 6, cy, 40], [cx + w / 2 + 6, cy, 40]);
  const d0: V = [lerp(cx, head[0], 0.55), lerp(cy + h / 2 + 30, head[1] - 40, 0.45)], d1: V = [lerp(cx, head[0], 0.8), lerp(cy + h / 2 + 30, head[1] - 40, 0.78)];
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${pop.toFixed(3)}) translate(${-cx} ${-cy})`}>
      {gold && <g filter="url(#yc-b16)" opacity={0.7}>{puffs.map(([x, y, r], i) => <circle key={`gg${i}`} cx={x} cy={y} r={r + 10} fill={GOLD} />)}</g>}
      <circle cx={d1[0]} cy={d1[1]} r={10} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={gold ? 4 : 3} />
      <circle cx={d0[0]} cy={d0[1]} r={17} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={gold ? 4 : 3} />
      {puffs.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r} fill="#fff" stroke={gold ? GOLD : INK} strokeWidth={6} />)}
      <rect x={cx - w / 2 - 6} y={cy - h / 2} width={w + 12} height={h} fill="#fff" />
      {puffs.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r - 3} fill="#fff" />)}
      <text x={cx} y={cy + fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(l.s)}</text>
    </g>
  );
};
/** a free bubble (screen space): the echo that flies off his lips, hits a wall and bounces back. c = box centre, k = scale,
 *  tail = the tip of the tail (the speaker: his mouth, or the wall it came back from), ring = 0..1 a sound ring off the box */
export const FlyBubble: React.FC<{ s: string; c: V; fs: number; k?: number; op?: number; tail?: V | null; gold?: boolean; red?: boolean; ring?: number; rot?: number }> = ({ s, c, fs, k = 1, op = 1, tail, gold, red, ring = -1, rot = 0 }) => {
  if (op < 0.01 || k < 0.02) return null;
  const pl = plain(s), w = capsW(pl, fs) + 64, h = fs * 1.6, x0 = -w / 2, y0 = -h / 2;
  // the tail in local (unscaled) units
  let tl: React.ReactNode = null;
  if (tail) {
    const lx = (tail[0] - c[0]) / k, ly = (tail[1] - c[1]) / k, d = Math.hypot(lx, ly) || 1;
    const tipD = Math.min(d, h / 2 + 90 / Math.max(0.6, k)), ux = lx / d, uy = ly / d;
    // where the ray leaves the box
    const sx = Math.abs(ux) < 1e-3 ? 1e9 : (w / 2 - 6) / Math.abs(ux), sy = Math.abs(uy) < 1e-3 ? 1e9 : (h / 2 - 4) / Math.abs(uy), e = Math.min(sx, sy);
    const bx = ux * e, by = uy * e, px = -uy, py = ux, bw = Math.min(22, fs * 0.3);
    const tip: V = [ux * Math.max(tipD, e + 30), uy * Math.max(tipD, e + 30)];
    tl = (
      <g>
        <path d={`M${bx - px * bw - ux * 8} ${by - py * bw - uy * 8} L${tip[0]} ${tip[1]} L${bx + px * bw - ux * 8} ${by + py * bw - uy * 8} Z`} fill="#fff" stroke={gold ? GOLD : red ? RED : INK} strokeWidth={gold || red ? 5 : 3} strokeLinejoin="round" />
        <path d={`M${bx - px * (bw - 3) - ux * 14} ${by - py * (bw - 3) - uy * 14} L${tip[0] - ux * 6} ${tip[1] - uy * 6} L${bx + px * (bw - 3) - ux * 14} ${by + py * (bw - 3) - uy * 14} Z`} fill="#fff" />
      </g>
    );
  }
  return (
    <g opacity={op} transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) scale(${k.toFixed(3)})${rot ? ` rotate(${rot.toFixed(1)})` : ""}`}>
      {ring >= 0 && ring < 1 && [0, 0.4].map((d, i) => { const e = clamp(ring - d) ; if (e <= 0 || e >= 1) return null; const g = 10 + 70 * e; return <rect key={i} x={x0 - g} y={y0 - g} width={w + 2 * g} height={h + 2 * g} rx={24 + g} fill="none" stroke={gold ? GOLD : "#ffffff"} strokeWidth={7 * (1 - e)} opacity={0.9 * (1 - e)} />; })}
      {gold && <rect x={x0 - 14} y={y0 - 14} width={w + 28} height={h + 28} rx={32} fill={GOLD} opacity={0.45} filter="url(#yc-b16)" />}
      {red && <rect x={x0 - 16} y={y0 - 16} width={w + 32} height={h + 32} rx={34} fill={RED} opacity={0.55} filter="url(#yc-b16)" />}
      <rect x={x0} y={y0} width={w} height={h} rx={24} fill="#fff" stroke={gold ? GOLD : red ? RED : INK} strokeWidth={gold || red ? 7 : 3.5} />
      {tl}
      <rect x={x0 + 4} y={y0 + 4} width={w - 8} height={h - 8} rx={20} fill="#fff" />
      <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={fs} letterSpacing={0.5}>{words(s)}</text>
    </g>
  );
};
/** a short YOU tag (screen space) */
export const YouTag: React.FC<{ at: V; a: number; fs?: number }> = ({ at, a, fs = 40 }) =>
  a > 0.02 ? <text x={at[0]} y={at[1]} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={fs} letterSpacing={3} fill="#ffffff" stroke="#000" strokeWidth={7} paintOrder="stroke" opacity={a}>YOU</text> : null;
