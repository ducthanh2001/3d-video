// TIMEMONEY Death. OWNED BY THE DEATH/HUD/AUDIO agent.
// A 2D robed figure in the channel's clean graphic style: a long grey hooded robe (soft folds, ragged hem on the floor), a
// deep hood that is pure black inside (no face), long bell sleeves, bony grey-white hands. The far hand holds a tall scythe
// (wooden staff, pale curved blade above the hood, curving toward Dad); the near hand holds a small hourglass at chest
// height with RED sand (tl.sandAt): the top bulb drains, a thin stream falls, the last grain lands at B.LAST_GRAIN.
// Motion: almost still (a slow breath + robe sway). At B.NO the scythe hand lets go (the staff settles against the
// shoulder) and rises, palm out toward Dad: no; held to ~505, lowered slowly. The hourglass lifts a little at ~474-490 so the
// last grain is seen. A faint cold rim light from the top, a soft floor shadow.
// Drawn in a LOCAL frame facing +x (feet at 0,0, y up = negative), then flipped to face LEFT at tl.DEATH.
import React from "react";
import { clamp, ease, hash, lerp, noise1, V } from "../../kit/core";
import { B, DEATH, RED, sandAt } from "./tl";

const P = (p: V) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const L = (...pts: V[]) => pts.map((q, i) => `${i ? "L" : "M"}${P(q)}`).join(" ");
const lv = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const add2 = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];

const ROBE_M = "#7a7e86", ROBE_SH = "#3f4248", ROBE_FAR = "#61656c";
const BONE_C = "#dcd9d1", BONE_SH = "#8f8b84", WOOD = "#5b4b3d", WOOD_HI = "#8a7562", WOOD_DK = "#33291f";
const BLADE_SH = "#9ba1a9", RIM = "#d8e6f4";

export const DeathDefs: React.FC = () => (
  <defs>
    <linearGradient id="tmd-robe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9a9ea5" />
      <stop offset="0.45" stopColor={ROBE_M} />
      <stop offset="1" stopColor="#53575e" />
    </linearGradient>
    {/* local x: the back is darker, the front catches a little more light */}
    <linearGradient id="tmd-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity={0.38} />
      <stop offset="0.55" stopColor="#000" stopOpacity={0} />
      <stop offset="1" stopColor="#fff" stopOpacity={0.06} />
    </linearGradient>
    <linearGradient id="tmd-hood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#adb1b8" />
      <stop offset="1" stopColor="#6c7077" />
    </linearGradient>
    <linearGradient id="tmd-blade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#eef1f4" />
      <stop offset="1" stopColor={BLADE_SH} />
    </linearGradient>
    <radialGradient id="tmd-glow">
      <stop offset="0" stopColor={RED} stopOpacity={0.42} />
      <stop offset="0.5" stopColor={RED} stopOpacity={0.12} />
      <stop offset="1" stopColor={RED} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="tmd-cold" cx="0.5" cy="0" r="0.9">
      <stop offset="0" stopColor="#b8cce0" stopOpacity={0.16} />
      <stop offset="1" stopColor="#b8cce0" stopOpacity={0} />
    </radialGradient>
    <filter id="tmd-blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation={7} /></filter>
    <filter id="tmd-soft" filterUnits="userSpaceOnUse" x={-300} y={-600} width={600} height={700}><feGaussianBlur stdDeviation={2.2} /></filter>
  </defs>
);

/** the NO gesture: 0 (scythe hand on the staff) .. 1 (palm raised toward Dad) */
const noAt = (t: number) => (t >= 578 ? 0 : ease.inOut(clamp((t - B.NO) / 12)) * (1 - ease.inOut(clamp((t - 505) / 26))));
/** the hourglass lift: as Dad arrives with the bag, Death raises it up beside the hood (above Dad's head and the bag) so the
 *  last grain is seen; lowered after the slip */
const liftAt = (t: number) => (t >= 578 ? 0 : ease.inOut(clamp((t - 446) / 16)) * (1 - ease.inOut(clamp((t - 516) / 26))));

// ---------------------------------------------------------------- the hourglass (local, centre c)
const HG_W = 23, HG_H = 42;
const glassPath = (cx: number, cy: number) => {
  const w = HG_W - 2, h = HG_H, n = 3;
  return `M${cx - w} ${cy - h} C${cx - w} ${cy - 13} ${cx - n} ${cy - 7} ${cx - n} ${cy} C${cx - n} ${cy + 7} ${cx - w} ${cy + 13} ${cx - w} ${cy + h}` +
    ` L${cx + w} ${cy + h} C${cx + w} ${cy + 13} ${cx + n} ${cy + 7} ${cx + n} ${cy} C${cx + n} ${cy - 7} ${cx + w} ${cy - 13} ${cx + w} ${cy - h} Z`;
};
const Hourglass: React.FC<{ t: number; c: V }> = ({ t, c }) => {
  const [cx, cy] = c;
  const s = t >= 578 ? sandAt(0) : sandAt(t);
  const topH = Math.sqrt(Math.max(0, s)) * 0.9 * HG_H;           // sand height in the top bulb (sits on the neck)
  const pileH = HG_H * (0.35 + 0.5 * (1 - s));                    // the bottom mound grows
  const pileTop = cy + HG_H - pileH * 0.98;
  const flowing = s > 0 && t < B.LAST_GRAIN;
  const thinning = clamp((t - (B.LAST_GRAIN - 12)) / 12);        // the stream breaks into grains before it stops
  const grainU = clamp((t - B.LAST_GRAIN) / 5);                  // the last grain falls 486 -> 491
  const clipId = "tmd-glass";
  return (
    <g>
      <circle cx={cx} cy={cy} r={78} fill="url(#tmd-glow)" />
      <clipPath id={clipId}><path d={glassPath(cx, cy)} /></clipPath>
      {/* posts (behind the glass) */}
      <rect x={cx - HG_W - 4} y={cy - HG_H - 2} width={4} height={2 * HG_H + 4} fill={WOOD_DK} />
      <rect x={cx + HG_W} y={cy - HG_H - 2} width={4} height={2 * HG_H + 4} fill={WOOD} />
      <path d={glassPath(cx, cy)} fill="#c8d8e6" fillOpacity={0.1} />
      <g clipPath={`url(#${clipId})`}>
        {topH > 0.3 && <rect x={cx - HG_W} y={cy - topH} width={2 * HG_W} height={topH + 1} fill={RED} />}
        {topH > 0.3 && <rect x={cx - HG_W} y={cy - topH} width={2 * HG_W} height={2} fill="#ff6a5e" opacity={0.7} />}
        <path d={`M${cx - HG_W - 2} ${cy + HG_H + 1} L${cx - HG_W - 2} ${cy + HG_H - pileH * 0.55} Q${cx} ${cy + HG_H - pileH * 1.4} ${cx + HG_W + 2} ${cy + HG_H - pileH * 0.55} L${cx + HG_W + 2} ${cy + HG_H + 1} Z`} fill={RED} />
        {flowing && (
          <line x1={cx} y1={cy - 1} x2={cx} y2={pileTop} stroke={RED} strokeWidth={lerp(2, 1.5, thinning)} strokeLinecap="round"
            strokeDasharray={thinning > 0 ? `${lerp(30, 2.5, thinning).toFixed(1)} ${lerp(0, 7, thinning).toFixed(1)}` : undefined}
            strokeDashoffset={thinning > 0 ? -t * 3.2 : undefined} />
        )}
        {grainU > 0 && grainU < 1 && <circle cx={cx} cy={lerp(cy + 2, pileTop, grainU * grainU)} r={1.8} fill={RED} />}
      </g>
      <path d={glassPath(cx, cy)} fill="none" stroke="#d3dbe3" strokeWidth={2.2} strokeOpacity={0.85} />
      {/* highlights */}
      <path d={`M${cx - HG_W + 6} ${cy - HG_H + 6} C${cx - HG_W + 6} ${cy - 16} ${cx - 8} ${cy - 10} ${cx - 6} ${cy - 5}`} fill="none" stroke="#fff" strokeWidth={2.2} strokeOpacity={0.55} strokeLinecap="round" />
      <path d={`M${cx - HG_W + 6} ${cy + HG_H - 6} C${cx - HG_W + 6} ${cy + 20} ${cx - 9} ${cy + 12} ${cx - 7} ${cy + 8}`} fill="none" stroke="#fff" strokeWidth={1.6} strokeOpacity={0.3} strokeLinecap="round" />
      {/* wooden caps */}
      <rect x={cx - HG_W - 7} y={cy - HG_H - 9} width={2 * HG_W + 14} height={9} rx={3} fill={WOOD} />
      <rect x={cx - HG_W - 7} y={cy - HG_H - 9} width={2 * HG_W + 14} height={3} rx={1.5} fill={WOOD_HI} />
      <rect x={cx - HG_W - 7} y={cy + HG_H} width={2 * HG_W + 14} height={9} rx={3} fill={WOOD} />
      <rect x={cx - HG_W - 7} y={cy + HG_H} width={2 * HG_W + 14} height={2.5} rx={1.2} fill={WOOD_HI} />
    </g>
  );
};

// ---------------------------------------------------------------- hands
/** a bony hand gripping a vertical staff (fist seen from the side) */
const Fist: React.FC<{ p: V }> = ({ p }) => (
  <g>
    <rect x={p[0] - 9} y={p[1] - 11} width={18} height={22} rx={7} fill={BONE_C} stroke={BONE_SH} strokeWidth={1.6} />
    {[-5, 0, 5].map((d) => <line key={d} x1={p[0] + 2} y1={p[1] + d} x2={p[0] + 8} y2={p[1] + d} stroke={BONE_SH} strokeWidth={1.4} strokeLinecap="round" />)}
  </g>
);
/** an open bony palm, fingers up, facing +x (toward Dad), at p (palm centre), tilted by a degrees */
const Palm: React.FC<{ p: V; a: number; op: number }> = ({ p, a, op }) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${a})`} opacity={op}>
    {[[-7, -36, -8], [-1, -40, -2], [5, -38, 4], [10, -32, 10]].map(([x0, y1, x1], i) => (
      <line key={i} x1={x0} y1={-8} x2={x1} y2={y1} stroke={BONE_C} strokeWidth={5} strokeLinecap="round" />
    ))}
    <line x1={-11} y1={4} x2={-20} y2={-14} stroke={BONE_C} strokeWidth={5.5} strokeLinecap="round" />
    <ellipse cx={0} cy={0} rx={13} ry={12} fill={BONE_C} />
    {[[-7, -36, -8], [-1, -40, -2], [5, -38, 4], [10, -32, 10]].map(([x0, y1, x1], i) => (
      <line key={i} x1={lerp(x0, x1, 0.45)} y1={lerp(-8, y1, 0.45)} x2={lerp(x0, x1, 0.55)} y2={lerp(-8, y1, 0.55)} stroke={BONE_SH} strokeWidth={5.6} strokeOpacity={0.35} />
    ))}
  </g>
);

// ---------------------------------------------------------------- the figure
export const DeathFig: React.FC<{ t: number }> = ({ t }) => {
  const br = Math.sin((2 * Math.PI * t) / 96) * 1.6;              // a very slow breath
  const sw = noise1(t * 0.018, 7) * 3.2;                          // robe hem sway
  const no = noAt(t), lift = liftAt(t);

  // robe silhouette with a ragged hem
  const shB: V = [-40, -262 + br], shF: V = [34, -259 + br];
  const hem: V[] = [];
  const HN = 11;
  for (let i = 0; i <= HN; i++) {
    const u = i / HN, x = lerp(-68, 64, u) + sw * (0.6 + 0.4 * Math.sin(u * 3 + t * 0.03));
    hem.push([x, i % 2 === 0 ? 2 + hash(i * 7.3) * 3 : -9 - hash(i * 3.1) * 9]);
  }
  const robe = `M${P(shB)} C-54 -200 -62 -95 ${P([-68 + sw, -8])} ` + hem.map((q) => `L${P(q)}`).join(" ") +
    ` L${P([64 + sw, -6])} C54 -95 44 -190 ${P(shF)} Q0 ${-274 + br} ${P(shB)} Z`;

  // folds: soft dark creases + a lighter edge beside each
  const folds = [-30, -12, 8, 26].map((x0, i) => {
    const x1 = x0 * 1.55 + sw * 0.8, xm = lerp(x0, x1, 0.5) + (i % 2 ? 4 : -4);
    return { d: `M${x0} ${-228 + br} Q${xm} -120 ${x1} -12`, dh: `M${x0 + 5} ${-222 + br} Q${xm + 6} -120 ${x1 + 7} -14` };
  });

  // hood (round, a little forward), the opening pure black
  const hy = br * 0.8;
  const hood = `M-46 ${-248 + hy} C-56 ${-300 + hy} -36 ${-352 + hy} -2 ${-354 + hy} C32 ${-356 + hy} 52 ${-332 + hy} 50 ${-300 + hy} L46 ${-258 + hy} C28 ${-246 + hy} -20 ${-242 + hy} -46 ${-248 + hy} Z`;
  const brim = `M51 ${-322 + hy} C34 ${-328 + hy} 18 ${-310 + hy} 18 ${-290 + hy} C18 ${-272 + hy} 32 ${-260 + hy} 47 ${-258 + hy}`;
  const rimTop = `M-44 ${-292 + hy} C-38 ${-334 + hy} -20 ${-352 + hy} -2 ${-354 + hy} C30 ${-356 + hy} 50 ${-334 + hy} 50 ${-312 + hy}`;

  // scythe: the staff settles back against the shoulder while the hand is raised
  const tilt = -2.5 * no;
  const staffBot: V = [40, 2], staffTop: V = [50, -478];

  // far arm (the scythe hand): rest grips the staff; NO raises the palm toward Dad
  const fSh: V = [-6, -250 + br];
  const nx = ease.out(no), ny = no ** 1.5; // forward first (hidden behind Dad and the bag), then up beside the raised hourglass
  const fEl: V = [lerp(12, 50, nx), lerp(-196, -276, ny)], fHand: V = [lerp(45, 142, nx), lerp(-232, -366, ny)];
  const fCuff = lv(fEl, fHand, 0.82), fAng = (Math.atan2(fHand[1] - fEl[1], fHand[0] - fEl[0]) * 180) / Math.PI;
  // near arm (the hourglass)
  const nSh: V = [12, -250 + br], nEl: V = [lerp(18, 34, lift), lerp(-186, -206, lift) + br * 0.5];
  const hgC: V = [lerp(96, 78, lift), lerp(-248, -326, lift) + br * 0.4];
  const nWr: V = [hgC[0] - 20, hgC[1] + HG_H + 6];

  return (
    <g transform={`translate(${DEATH.x} ${DEATH.y}) scale(-1 1)`}>
      {/* floor shadow + the cold top light pooling around him */}
      <ellipse cx={4} cy={3} rx={100} ry={12} fill="#000" opacity={0.6} filter="url(#tmd-blur)" />

      {/* scythe (behind the body) */}
      <g transform={`rotate(${tilt} ${staffBot[0]} ${staffBot[1]})`}>
        <line x1={staffBot[0]} y1={staffBot[1]} x2={staffTop[0]} y2={staffTop[1]} stroke={WOOD} strokeWidth={8} strokeLinecap="round" />
        <line x1={staffBot[0] - 2} y1={staffBot[1]} x2={staffTop[0] - 2} y2={staffTop[1] + 4} stroke={WOOD_HI} strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        <path d={`M${staffTop[0] - 4} ${staffTop[1] + 4} C96 -512 146 -498 ${P([168, -448])} C134 -472 96 -476 ${staffTop[0] + 2} ${staffTop[1] + 22} Z`}
          fill="url(#tmd-blade)" stroke={BLADE_SH} strokeWidth={1.5} strokeLinejoin="round" />
        <path d={`M${staffTop[0] + 2} ${staffTop[1] + 1} C96 -506 144 -494 ${P([166, -450])}`} fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.75} />
        <rect x={staffTop[0] - 7} y={staffTop[1] + 8} width={14} height={9} rx={2} fill={WOOD_DK} />
      </g>

      {/* far arm + hand (behind the robe; only the part past its front edge shows) */}
      <path d={L(fSh, fEl, fHand)} fill="none" stroke={ROBE_FAR} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={fCuff[0]} cy={fCuff[1]} rx={6} ry={12} fill={ROBE_SH} transform={`rotate(${fAng} ${fCuff[0]} ${fCuff[1]})`} />
      {no < 0.25 && <g opacity={1 - no * 4}><Fist p={[staffBot[0] + (staffTop[0] - staffBot[0]) * (234 / 480), -232]} /></g>}
      {no > 0.08 && <Palm p={add2(fHand, [10, -6])} a={lerp(30, 8, no)} op={clamp((no - 0.08) * 4)} />}

      {/* robe */}
      <path d={robe} fill="url(#tmd-robe)" />
      <path d={robe} fill="url(#tmd-side)" />
      <g filter="url(#tmd-soft)">
        {folds.map((f, i) => <g key={i}>
          <path d={f.d} fill="none" stroke={ROBE_SH} strokeWidth={4} opacity={0.55} />
          <path d={f.dh} fill="none" stroke="#b9bdc4" strokeWidth={2.5} opacity={0.22} />
        </g>)}
        <path d={`M${-66 + sw} -26 L${62 + sw} -24`} stroke="#000" strokeWidth={16} opacity={0.18} />
      </g>
      <path d={`M${P(shF)} C44 -190 54 -95 ${P([64 + sw, -6])}`} fill="none" stroke={RIM} strokeWidth={1.6} opacity={0.22} />

      {/* hood */}
      <path d={hood} fill="url(#tmd-hood)" />
      <path d={hood} fill="url(#tmd-side)" />
      <path d={`${brim} Z`} fill="#000" />
      <path d={brim} fill="none" stroke="#c3c7cd" strokeWidth={3} opacity={0.5} strokeLinecap="round" />
      <path d={rimTop} fill="none" stroke={RIM} strokeWidth={2.6} opacity={0.6} strokeLinecap="round" />
      <path d={`M-40 ${-262 + br} Q-4 ${-276 + br} 34 ${-262 + br}`} fill="none" stroke={RIM} strokeWidth={1.8} opacity={0.3} />

      {/* near arm (bell sleeve) + hand + the hourglass */}
      <path d={L(nSh, nEl, nWr)} fill="none" stroke={ROBE_M} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      <Hourglass t={t} c={hgC} />
      <ellipse cx={nWr[0] + 4} cy={nWr[1] - 2} rx={13} ry={15} fill={ROBE_SH} />
      <ellipse cx={hgC[0] - 2} cy={hgC[1] + HG_H + 12} rx={17} ry={7} fill={BONE_C} stroke={BONE_SH} strokeWidth={1.4} />
      {[-10, -3, 4, 11].map((d, i) => (
        <path key={i} d={`M${hgC[0] + d} ${hgC[1] + HG_H + 9} q2 -5 ${i === 3 ? 6 : 1} -9`} fill="none" stroke={BONE_C} strokeWidth={4} strokeLinecap="round" />
      ))}
      <path d={`M${hgC[0] + 15} ${hgC[1] + HG_H + 12} q8 -6 6 -16`} fill="none" stroke={BONE_C} strokeWidth={4.5} strokeLinecap="round" />
      <path d={L(nEl, nWr)} fill="none" stroke={RIM} strokeWidth={1.6} opacity={0.3} transform="translate(0 -11)" />
    </g>
  );
};

/** hood centre in world px (speech-bubble avoidance, effects) */
export const headDeath = (t: number) => ({ x: DEATH.x - 6, y: DEATH.y - 300 + Math.sin((2 * Math.PI * t) / 96) * 1.3, r: 46 });
