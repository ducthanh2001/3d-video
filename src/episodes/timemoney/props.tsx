// TIMEMONEY props. OWNED BY THE WORLD agent.
// MoneyBag: a canvas sack (rounded body, gathered neck, tied cord, flared top, printed "$"), lit from above.
// Gradients live in WorldDefs (world.tsx): ids tm-bag-body, tm-bag-top, tm-bag-under. AllDefs mounts them once.
import React from "react";
import { GOLD } from "./tl";

const BODY = "M -11 -63 C -29 -58 -40 -44 -39 -27 C -38 -11 -31 -2 -17 0 L 17 0 C 31 -2 38 -11 39 -27 C 40 -44 29 -58 11 -63 Z";
const TOP = "M -9 -68 C -14 -72 -19 -78 -18 -84 C -14 -81 -11 -86 -6 -83 C -3 -87 3 -87 6 -83 C 11 -86 14 -81 18 -84 C 19 -78 14 -72 9 -68 Z";
const NECK = "M -11 -64 C -8 -67 8 -67 11 -64 L 9 -69 C 5 -70.5 -5 -70.5 -9 -69 Z";
/** the scale the world draws every bag at (pile slots + the supply bag); Dad's carried bag should match */
export const BAG_S = 0.9;
/** the right/upper rim the gold light runs over */
const RIM = "M 12 -62 C 29 -57 40 -44 39 -27 C 38.5 -18 36 -10 31 -5";
const RIM_TOP = "M 6 -83 C 11 -86 14 -81 18 -84 C 19 -78 14 -72 9 -68";

/** a money bag (canvas sack with a "$"), anchored at its BOTTOM-CENTRE (x, y) in world px; s = 1 -> ~78 px wide, ~86 px tall.
 *  tone: -1..1 small brightness variation; gold: 0..1 gold rim light; sx/sy: extra squash (landing) around the bottom. */
export const MoneyBag: React.FC<{ x: number; y: number; s?: number; rot?: number; op?: number; gold?: number; tone?: number; sx?: number; sy?: number }> = ({
  x, y, s = 1, rot = 0, op = 1, gold = 0, tone = 0, sx = 1, sy = 1,
}) => {
  const g = Math.max(0, Math.min(1, gold));
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)})`} opacity={op}>
      {/* body */}
      <path d={BODY} fill="url(#tm-bag-body)" stroke="#2e2c28" strokeWidth={1.6} />
      <path d={BODY} fill="url(#tm-bag-under)" />
      {tone !== 0 && <path d={BODY} fill={tone > 0 ? "#ffffff" : "#000000"} opacity={Math.min(0.14, Math.abs(tone) * 0.14)} />}
      {/* fold creases from the gathered neck */}
      <path d="M -7 -62 C -14 -52 -18 -42 -19 -33" stroke="#5a564f" strokeWidth={1.4} fill="none" opacity={0.55} strokeLinecap="round" />
      <path d="M 6 -62 C 12 -54 16 -47 18 -40" stroke="#5a564f" strokeWidth={1.3} fill="none" opacity={0.45} strokeLinecap="round" />
      <path d="M -1 -63 C -2 -58 -3 -54 -3 -50" stroke="#5a564f" strokeWidth={1.1} fill="none" opacity={0.4} strokeLinecap="round" />
      <path d="M -9 -60 C -16 -50 -20 -41 -21 -33" stroke="#f4f1ea" strokeWidth={1.1} fill="none" opacity={0.35} strokeLinecap="round" />
      {/* bottom fold where the sack sits */}
      <path d="M -26 -6 C -12 -2 12 -2 26 -6" stroke="#3e3b36" strokeWidth={1.3} fill="none" opacity={0.5} />
      {/* printed $ */}
      <text x={0} y={-17} textAnchor="middle" fontFamily="Arial Black, Arial, Helvetica, sans-serif" fontSize={31} fontWeight={900} fill="#4b4843" opacity={0.92}>$</text>
      {/* upper-left highlight */}
      <ellipse cx={-17} cy={-44} rx={9} ry={6} fill="#ffffff" opacity={0.22} transform="rotate(-35 -17 -44)" />
      {/* flared top + neck + tied cord */}
      <path d={TOP} fill="url(#tm-bag-top)" stroke="#2e2c28" strokeWidth={1.4} />
      <path d="M -6 -82 C -5 -77 -5 -73 -6 -69 M 6 -82 C 5 -77 5 -73 6 -69 M 0 -85 L 0 -70" stroke="#6c6861" strokeWidth={1} fill="none" opacity={0.6} />
      <path d={NECK} fill="#7d7870" stroke="#2e2c28" strokeWidth={1.2} />
      <path d="M -11 -66.5 C -6 -69 6 -69 11 -66.5" stroke="#2f2c28" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M 9 -66.5 C 13 -63 14 -59 12 -55 M 10 -66 C 15 -64 18 -61 18 -57" stroke="#2f2c28" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {/* gold rim light (meaning: the money "win") */}
      {g > 0 && (
        <g opacity={g}>
          <path d={BODY} fill={GOLD} opacity={0.16} />
          <path d={RIM} stroke={GOLD} strokeWidth={3.2} fill="none" strokeLinecap="round" />
          <path d={RIM_TOP} stroke={GOLD} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};
