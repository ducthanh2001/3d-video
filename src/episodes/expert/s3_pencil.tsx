// Scene 3 (pencil) of "Every expert was once a beginner." — object-only quick metaphor, 150 f (5 s), flip at 55.
// Quote: "Look at a master's pencil." (0) / "The eraser is gone." (55).
// One world, drawn at macro scale (1 unit = 1 px at the close-up): a wooden desk under a warm light, two real pencils:
//   back row  BEGINNER: long, new, sharp, muted-yellow hex pencil, full pink eraser in a shiny ferrule.
//   front row MASTER:   a worn stub, chewed, eraser rubbed away down to the crimped ferrule (open, empty end); where the rest of
//                       the pencil "used to be" lies a MOUNTAIN of rubbery eraser crumbs + shavings; red counter MISTAKES 9,999.
// The desk is an exhibit in a gallery: on the flip the camera pulls back ~9x (log zoom, ease-out, 14 f) and reveals the giant
// framed charcoal landscape (its mountain rhymes with the crumb mountain) under gold spotlights, grey visitors looking up.
// Then the camera drifts, eases back in on the desk, the BEGINNER pencil rolls two facets: its eraser shows its first rub mark,
// three first crumbs drop, and a red counter MISTAKES 1 appears. Clean hold to the hard cut. No shake.
//
// Timeline (local frames):
//   0-55    close-up, warm light; camera slides from the new pencil toward the stub + crumb mountain (slow push).
//   17      MISTAKES counter pops and starts rolling; a crumb tumbles down the mountain.
//   36      a second crumb tumbles; counter racing.
//   48      counter lands on 9,999.
//   55-69   FLIP: fast pull-back (zoom 1.3 -> 0.125, ease-out) into the gallery; light warms to gold 56-66, spotlights 58-64.
//   69-108  wide hold, slow drift up toward the painting; 72-80 a visitor raises an arm and points; 93 another hand to chin.
//   108-130 camera eases back in on the desk (both pencils + mountain readable).
//   124-132 BEGINNER pencil rolls two facets toward us; its eraser's first rub mark comes into view; 132 three crumbs drop.
//   135     red counter "MISTAKES 1" pops beside the new pencil + a small red ring on its eraser.  138-150 clean hold (hard cut out).
// Sound cues (local frames): 17 counter tick-roll start + crumb skitter; 36 crumb skitter; 48 counter "ding" lands;
//   55 whoosh / pull-back (big reverse swell); 58 gallery spotlight clunk + soft gold shimmer; 74 soft crowd "ooh";
//   108 soft whoosh in; 124-132 pencil roll (two wood clacks 128 + 132) + tiny crumb ticks 132-136; 135 single counter tick.
import React from "react";
import { V, clamp, ease, lerp } from "../../kit/core";
import { Hero, HeroLook, Pose, mixPose } from "../../kit/hero";
import { Glow, Motes } from "../../kit/fx";
import { inertia } from "../../kit/motion";
import { Count, EMOTE, GOLD, GREY_LOOK, RED, Rings, SANS, fmt, rnd } from "./common";

const FLIP = 55;
const C: V = [540, 1290]; // screen point the camera centres on

// ------------------------------------------------------------------ helpers
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, u: number) => {
  const A = hex(a), B = hex(b), k = clamp(u);
  return "#" + A.map((x, i) => Math.round(lerp(x, B[i], k)).toString(16).padStart(2, "0")).join("");
};
const r1 = (n: number) => Math.round(n * 10) / 10;

// ------------------------------------------------------------------ camera
const Z0 = 1.0, F0: V = [-20, 10]; // t = 0: whole new pencil, stub at the right
const Z1 = 1.3, F1: V = [110, 110]; // t = 55: on the stub + mountain
const ZW = 0.125, FW: V = [0, -1920]; // gallery wide
const ZW2 = 0.13, FW2: V = [0, -2050]; // drift up toward the painting
const ZE = 0.95, FE: V = [40, 40]; // back on the desk
const scr = (p: V, z: number, f: V): V => [(p[0] - f[0]) * z + C[0], (p[1] - f[1]) * z + C[1]];
/** move a camera from (z0,f0) to (z1,f1): zoom in log space, the anchor's screen position linear -> no sideways swim */
const anchorMove = (A: V, z0: number, f0: V, z1: number, f1: V, u: number) => {
  const S0 = scr(A, z0, f0), S1 = scr(A, z1, f1);
  const z = Math.exp(lerp(Math.log(z0), Math.log(z1), u));
  const S: V = [lerp(S0[0], S1[0], u), lerp(S0[1], S1[1], u)];
  return { z, f: [A[0] - (S[0] - C[0]) / z, A[1] - (S[1] - C[1]) / z] as V };
};
const PB = 14; // pull-back length
const IN0 = 108, IN1 = 130;
const camAt = (t: number) => {
  if (t < FLIP) return anchorMove(F1, Z0, F0, Z1, F1, inertia(t / FLIP));
  if (t < FLIP + PB) return anchorMove(F1, Z1, F1, ZW, FW, ease.out((t - FLIP) / PB));
  if (t < IN0) {
    const u = ease.inOut((t - FLIP - PB) / (IN0 - FLIP - PB));
    return { z: lerp(ZW, ZW2, u), f: [lerp(FW[0], FW2[0], u), lerp(FW[1], FW2[1], u)] as V };
  }
  return anchorMove(FE, ZW2, FW2, ZE, FE, ease.inOut((t - IN0) / (IN1 - IN0)));
};

// ------------------------------------------------------------------ pencils (side view of a hex prism, camera 40° above)
const R = 36; // hex circumradius (pencil ~ 66 px thick at the close-up)
const EL = (40 * Math.PI) / 180, SE = Math.sin(EL), CE = Math.cos(EL);
const LX = 0.42, LYv = 0.91; // light direction (towards camera, up)
type Band = { y0: number; y1: number; b: number; k: number };
/** visible facets of a hex prism rolled by `rot` (rad): screen y offsets from the axis + brightness */
const facets = (rot: number): Band[] => {
  const out: Band[] = [];
  for (let k = 0; k < 6; k++) {
    const a0 = rot + (k * Math.PI) / 3, a1 = a0 + Math.PI / 3, an = a0 + Math.PI / 6;
    const nh = Math.cos(an), nv = Math.sin(an);
    if (nh * CE + nv * SE < 0.03) continue;
    const ya = R * (Math.cos(a0) * SE - Math.sin(a0) * CE), yb = R * (Math.cos(a1) * SE - Math.sin(a1) * CE);
    out.push({ y0: Math.min(ya, yb), y1: Math.max(ya, yb), b: nh * LX + nv * LYv, k });
  }
  return out.sort((p, q) => p.y0 - q.y0);
};

type PSpec = { tip: number; body0: number; body1: number; fer1: number; eras1: number | null; y: number; rot: number; stub: boolean; rub: number };

const Pencil: React.FC<{ p: PSpec; gold: number }> = ({ p, gold }) => {
  const bands = facets(p.rot);
  const top = bands[0].y0, bot = bands[bands.length - 1].y1, cy = p.y, mid = (top + bot) / 2, half = (bot - top) / 2;
  const paintL = p.stub ? "#cdbd8c" : "#e6d394", paintD = p.stub ? "#3b3322" : "#4a3f22";
  const sc = 15; // scallop depth at the sharpened end
  const xg = lerp(p.body0, p.tip, 0.62); // where the wood ends and the graphite starts
  const rg = half * 0.34;
  const ferR = half * 1.04, erR = half * 0.96;
  const id = p.stub ? "ex3s" : "ex3b";
  const lit = mixHex("#fff1d6", "#ffe3a0", gold);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecd2a8" /><stop offset="0.45" stopColor="#c99e6c" /><stop offset="1" stopColor="#6e4c2e" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a8a92" /><stop offset="0.35" stopColor="#3a3a40" /><stop offset="1" stopColor="#141417" /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          {(p.stub
            ? [["0", "#4e4e50"], ["0.2", "#bdbdbd"], ["0.34", "#8a8a8c"], ["0.62", "#565658"], ["1", "#1e1e20"]]
            : [["0", "#707076"], ["0.18", "#fbfbfd"], ["0.3", "#c4c4ca"], ["0.6", "#7c7c82"], ["0.85", "#3a3a3e"], ["1", "#9a9aa0"]]
          ).map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e7b6b1" /><stop offset="0.3" stopColor="#cf9590" /><stop offset="0.75" stopColor="#9c6764" /><stop offset="1" stopColor="#5e3c3b" /></linearGradient>
      </defs>
      {/* contact shadow on the desk (light from the front-left, above) */}
      <rect x={p.tip + 30} y={cy + mid + half * 0.25} width={(p.eras1 ?? p.fer1) - p.tip - 20} height={half * 1.25} rx={half * 0.6} fill="#000" opacity={0.5} filter="url(#ex3blur)" />
      {/* wood cone */}
      <path d={`M${p.body0 + 4} ${cy + top} L${xg} ${cy + mid - rg} L${xg} ${cy + mid + rg} L${p.body0 + 4} ${cy + bot} Z`} fill={`url(#${id}w)`} stroke="#1a120a" strokeWidth={2.5} strokeLinejoin="round" />
      {[0.3, 0.55, 0.78].map((q, i) => (
        <line key={i} x1={p.body0 - 4} y1={cy + lerp(top, bot, q)} x2={xg + 6} y2={cy + mid + (q - 0.5) * rg * 1.6} stroke="#7a5532" strokeWidth={1.6} opacity={0.5} />
      ))}
      {/* graphite */}
      <path d={p.stub
        ? `M${xg} ${cy + mid - rg} L${p.tip + 10} ${cy + mid - rg * 0.32} Q${p.tip - 2} ${cy + mid} ${p.tip + 10} ${cy + mid + rg * 0.32} L${xg} ${cy + mid + rg} Z`
        : `M${xg} ${cy + mid - rg} L${p.tip + 2} ${cy + mid - 1.2} Q${p.tip - 3} ${cy + mid} ${p.tip + 2} ${cy + mid + 1.2} L${xg} ${cy + mid + rg} Z`}
        fill={`url(#${id}g)`} stroke="#0b0b0d" strokeWidth={2} strokeLinejoin="round" />
      <line x1={xg - 4} y1={cy + mid - rg * 0.55} x2={p.tip + 14} y2={cy + mid - 2} stroke="#c8c8d0" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
      {/* painted hex body: one band per visible facet, scalloped where the sharpener cut it */}
      {bands.map((bd) => {
        const c = mixHex(paintD, paintL, clamp(bd.b * 1.15));
        const ym = (bd.y0 + bd.y1) / 2;
        return <path key={bd.k} d={`M${p.body1} ${cy + bd.y0} L${p.body0 - sc} ${cy + bd.y0} Q${p.body0 + sc * 1.3} ${cy + ym} ${p.body0 - sc} ${cy + bd.y1} L${p.body1} ${cy + bd.y1} Z`} fill={c} />;
      })}
      {/* facet ridges + specular */}
      {bands.slice(1).map((bd) => <line key={`r${bd.k}`} x1={p.body0 - sc} y1={cy + bd.y0} x2={p.body1} y2={cy + bd.y0} stroke="#1e180c" strokeWidth={1.6} opacity={0.55} />)}
      {bands.length > 1 && <line x1={p.body0 + 10} y1={cy + bands[0].y1 - 2.5} x2={p.body1 - 6} y2={cy + bands[0].y1 - 2.5} stroke={lit} strokeWidth={2.4} opacity={0.75} />}
      <path d={`M${p.body1} ${cy + top} L${p.body0 - sc} ${cy + top} M${p.body1} ${cy + bot} L${p.body0 - sc} ${cy + bot}`} stroke="#0b0b0d" strokeWidth={2.6} />
      {/* brand stamp on the biggest front facet */}
      {(() => {
        const bd = bands.reduce((a, q) => (q.y1 - q.y0 > a.y1 - a.y0 ? q : a), bands[0]);
        const h = bd.y1 - bd.y0;
        if (h < 10) return null;
        const x = p.stub ? p.body0 + 30 : p.body0 + 230, ym = cy + (bd.y0 + bd.y1) / 2;
        return (
          <g transform={`translate(${x} ${ym}) scale(1 ${r1(h / 26)})`} opacity={p.stub ? 0.4 : 0.8}>
            <text x={0} y={6} fontFamily={SANS} fontWeight={800} fontSize={17} letterSpacing={3} fill="#2a2416">{p.stub ? "H" : "No.2   HB   MASTERGRAPH"}</text>
          </g>
        );
      })()}
      {/* the stub's wear: chipped paint (bare wood), teeth marks near the ferrule, graphite grime */}
      {p.stub && (
        <g>
          {[[p.body0 + 52, 0.18, 16, 7], [p.body0 + 80, 0.62, 11, 6], [p.body1 - 60, 0.35, 13, 5], [p.body0 + 20, 0.8, 9, 5]].map(([x, q, w, h], i) => (
            <path key={i} d={`M${x - w} ${cy + lerp(top, bot, q)} q${w * 0.4} ${-h} ${w} ${-h * 0.6} q${w * 0.8} ${h * 0.2} ${w} ${h * 0.9} q${-w * 0.7} ${h * 0.8} ${-w * 1.4} ${h * 0.5} Z`} fill="#c9a777" stroke="#5c4120" strokeWidth={1.2} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => {
            const x = p.body1 - 14 - i * 11 - (i % 2) * 3, y = cy + top + 3 + (i % 3) * 2;
            return <path key={`t${i}`} d={`M${x - 6} ${y} Q${x} ${y + 9} ${x + 6} ${y}`} fill="none" stroke="#2a2010" strokeWidth={2.4} strokeLinecap="round" />;
          })}
          {[0, 1, 2, 3].map((i) => {
            const x = p.body1 - 20 - i * 13, y = cy + bot - 3 - (i % 2) * 2;
            return <path key={`u${i}`} d={`M${x - 5} ${y} Q${x} ${y - 8} ${x + 5} ${y}`} fill="none" stroke="#1c160a" strokeWidth={2.2} strokeLinecap="round" />;
          })}
          <rect x={p.body0 + 5} y={cy + top} width={p.body1 - p.body0 - 5} height={bot - top} fill="#3a3a3a" opacity={0.18} />
        </g>
      )}
      {/* metal ferrule */}
      <rect x={p.body1} y={cy + mid - ferR} width={p.fer1 - p.body1} height={ferR * 2} fill={`url(#${id}f)`} stroke="#0b0b0d" strokeWidth={2.6} />
      {[5, 10, 15].map((dx) => (
        <g key={dx}>
          <line x1={p.body1 + dx} y1={cy + mid - ferR + 1} x2={p.body1 + dx} y2={cy + mid + ferR - 1} stroke="#1a1a1e" strokeWidth={1.8} opacity={0.75} />
          <line x1={p.body1 + dx + 1.8} y1={cy + mid - ferR + 1} x2={p.body1 + dx + 1.8} y2={cy + mid + ferR - 1} stroke="#fff" strokeWidth={1} opacity={p.stub ? 0.25 : 0.55} />
          <line x1={p.fer1 - dx} y1={cy + mid - ferR + 1} x2={p.fer1 - dx} y2={cy + mid + ferR - 1} stroke="#1a1a1e" strokeWidth={1.8} opacity={0.75} />
          <line x1={p.fer1 - dx + 1.8} y1={cy + mid - ferR + 1} x2={p.fer1 - dx + 1.8} y2={cy + mid + ferR - 1} stroke="#fff" strokeWidth={1} opacity={p.stub ? 0.25 : 0.55} />
        </g>
      ))}
      {[-0.45, 0, 0.45].map((q) => <ellipse key={q} cx={(p.body1 + p.fer1) / 2} cy={cy + mid + q * ferR} rx={3.5} ry={4.5} fill="#2a2a2e" opacity={0.6} />)}
      {p.stub ? (
        <g>
          {/* squeezed, scraped ferrule end: dents + bright scratches from rubbing on paper */}
          <path d={`M${p.fer1 - 22} ${cy + mid - ferR} q8 7 18 1 M${p.fer1 - 30} ${cy + mid + ferR} q9 -6 20 -1`} fill="none" stroke="#0b0b0d" strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={p.fer1 - 2} y1={cy + mid - ferR * 0.8 + i * ferR * 0.3} x2={p.fer1 - 9 - (i % 3) * 3} y2={cy + mid - ferR * 0.78 + i * ferR * 0.3 + 2} stroke="#f2f2f2" strokeWidth={1.4} opacity={0.75} />)}
          {/* the open, empty end: no eraser left */}
          <ellipse cx={p.fer1} cy={cy + mid} rx={ferR * 0.3} ry={ferR * 0.98} fill="#cfcfd2" stroke="#0b0b0d" strokeWidth={2.4} />
          <ellipse cx={p.fer1 + 1} cy={cy + mid} rx={ferR * 0.2} ry={ferR * 0.8} fill="#120d0d" />
          <path d={`M${p.fer1 - 2} ${cy + mid + ferR * 0.5} Q${p.fer1 + 4} ${cy + mid + ferR * 0.72} ${p.fer1 + 1} ${cy + mid + ferR * 0.8}`} fill="none" stroke="#a87672" strokeWidth={3} strokeLinecap="round" />
        </g>
      ) : p.eras1 !== null && (
        <g>
          {/* the full, untouched eraser */}
          <path d={`M${p.fer1} ${cy + mid - erR} L${p.eras1 - 12} ${cy + mid - erR} Q${p.eras1} ${cy + mid - erR} ${p.eras1} ${cy + mid - erR + 12} L${p.eras1} ${cy + mid + erR - 12} Q${p.eras1} ${cy + mid + erR} ${p.eras1 - 12} ${cy + mid + erR} L${p.fer1} ${cy + mid + erR} Z`}
            fill={`url(#${id}e)`} stroke="#0b0b0d" strokeWidth={2.6} strokeLinejoin="round" />
          <path d={`M${p.fer1 + 3} ${cy + mid - erR + 7} L${p.eras1 - 12} ${cy + mid - erR + 7}`} stroke="#f6d6d2" strokeWidth={3} opacity={0.7} strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} cx={p.fer1 + 5 + rnd(i * 3.3) * (p.eras1! - p.fer1 - 10)} cy={cy + mid + (rnd(i * 5.1) - 0.5) * erR * 1.5} r={1.1} fill="#6e4442" opacity={0.5} />)}
          {/* the very first rub: the corner flattened and greyed with graphite */}
          {p.rub > 0 && (
            <g opacity={p.rub}>
              <path d={`M${p.eras1 - 26} ${cy + mid - erR} L${p.eras1 + 1} ${cy + mid - erR + 24} L${p.eras1 + 1} ${cy + mid - erR + 48} Q${p.eras1 - 14} ${cy + mid - erR + 22} ${p.eras1 - 36} ${cy + mid - erR + 1} Z`} fill="#5f5759" stroke="#0b0b0d" strokeWidth={2} strokeLinejoin="round" />
              <path d={`M${p.eras1 - 24} ${cy + mid - erR + 3} L${p.eras1 - 2} ${cy + mid - erR + 23}`} stroke="#9a9093" strokeWidth={2.5} strokeLinecap="round" />
              <path d={`M${p.eras1 - 30} ${cy + mid - erR + 6} Q${p.eras1 - 16} ${cy + mid - erR + 20} ${p.eras1 - 4} ${cy + mid - erR + 40}`} fill="none" stroke="#2c2628" strokeWidth={4} opacity={0.45} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};

// pencil layout (desk units)
const B_Y = -170, S_Y = 190;
const BEG = { tip: -470, body0: -330, body1: 381, fer1: 436, eras1: 470 };
const STUB = { tip: 172, body0: 270, body1: 385, fer1: 440, eras1: null };
const ROLL0 = 124, ROLL1 = 132;
const begRoll = (t: number) => {
  const u = clamp((t - ROLL0) / (ROLL1 - ROLL0));
  const e = ease.inOut(u);
  const settle = t > ROLL1 ? Math.sin((t - ROLL1) * 0.9) * Math.exp(-(t - ROLL1) / 3) * 0.05 : 0;
  const rot = -0.12 - ((2 * Math.PI) / 3) * e + settle;
  // two facets: the axis moves two side lengths toward the camera and lifts over an edge twice
  const dy = 2 * R * e * SE - R * (1 - 0.866) * Math.abs(Math.sin(e * 2 * Math.PI)) * CE;
  return { rot, dy };
};

// ------------------------------------------------------------------ crumb mountain
const MX = -60, MY = 236, MW = 235, MH = 285;
const mh = (u: number) => { const a = Math.min(1, Math.abs(u)); return MH * Math.pow(1 - a, 1.15) * (1 - 0.18 * Math.exp(-u * u * 40)); };
const CRUMB_COLS = ["#e0b8b2", "#cfa29d", "#bf9a96", "#aa9c9a", "#ecc9c3"];
type Crumb = { x: number; y: number; a: number; l: number; w: number; c: string; sh: number; hl: boolean };
const CRUMBS: Crumb[] = (() => {
  const out: Crumb[] = [];
  for (let i = 0; i < 420; i++) {
    const u = rnd(i * 3.17 + 1) * 2 - 1, h = mh(u), d = Math.sqrt(rnd(i * 7.71 + 2));
    out.push({ x: MX + u * MW, y: MY - h * (0.06 + 0.94 * d) + 4, a: rnd(i * 1.9) * Math.PI, l: 10 + rnd(i * 4.4) * 16, w: 5 + rnd(i * 2.3) * 4, c: CRUMB_COLS[Math.floor(rnd(i * 9.1) * 5)], sh: clamp(0.72 + 0.45 * (-u * 0.6 + d * 0.3) + rnd(i * 6.6) * 0.15, 0.35, 1.05), hl: i % 2 === 0 });
  }
  for (let i = 0; i < 70; i++) { // spill on the desk around the base
    const s = rnd(i * 5.3 + 9) < 0.5 ? -1 : 1, u = 0.85 + rnd(i * 2.7 + 3) * 0.55;
    out.push({ x: MX + s * u * MW, y: MY - 6 + rnd(i * 8.8) * 34, a: rnd(i * 4.1) * Math.PI, l: 9 + rnd(i * 3.9) * 13, w: 4.5 + rnd(i * 1.3) * 3.5, c: CRUMB_COLS[Math.floor(rnd(i * 2.2 + 5) * 5)], sh: 0.75 + rnd(i) * 0.25, hl: i % 3 === 0 });
  }
  return out.sort((p, q) => p.y - q.y);
})();
const crumbPath = (x: number, y: number, a: number, l: number) => {
  const dx = Math.cos(a) * l * 0.5, dy = Math.sin(a) * l * 0.5 * 0.7;
  return `M${r1(x - dx)} ${r1(y - dy)} Q${r1(x + dy * 0.9)} ${r1(y - dx * 0.5)} ${r1(x + dx)} ${r1(y + dy)}`;
};
const shade = (c: string, k: number) => (k < 1 ? mixHex("#1c1414", c, k) : mixHex(c, "#ffffff", (k - 1) * 2));
const CrumbG: React.FC<{ c: Crumb; x?: number; y?: number; a?: number }> = ({ c, x = c.x, y = c.y, a = c.a }) => {
  const d = crumbPath(x, y, a, c.l);
  return (
    <g>
      <path d={d} fill="none" stroke="#1d1515" strokeWidth={c.w + 3} strokeLinecap="round" />
      <path d={d} fill="none" stroke={shade(c.c, c.sh)} strokeWidth={c.w} strokeLinecap="round" />
      {c.hl && <path d={crumbPath(x - 1.5, y - c.w * 0.25, a, c.l * 0.6)} fill="none" stroke="#f3dcd8" strokeWidth={c.w * 0.32} strokeLinecap="round" opacity={0.55 * c.sh} />}
    </g>
  );
};
const MOUND = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) { const u = -1 + (i / 40) * 2; pts.push(`${r1(MX + u * MW)} ${r1(MY - mh(u) * 0.97)}`); }
  return `M${pts.join(" L")} Z`;
})();
/** crumbs that tumble down the flanks on the beats */
const TUMBLE: { t0: number; u0: number; u1: number; c: Crumb }[] = [
  { t0: 17, u0: 0.05, u1: 1.18, c: { x: 0, y: 0, a: 0, l: 22, w: 8, c: "#c39a95", sh: 0.95, hl: true } },
  { t0: 36, u0: -0.08, u1: -1.12, c: { x: 0, y: 0, a: 0, l: 18, w: 7, c: "#b48f8b", sh: 0.9, hl: true } },
];

/** a curly pencil shaving: wood fan with the painted, scalloped rim */
const Shaving: React.FC<{ x: number; y: number; s: number; a: number }> = ({ x, y, s, a }) => {
  const o: string[] = [], n = 18;
  for (let i = 0; i <= n; i++) { const q = (i / n) * Math.PI * 1.15, r = 34 * (1 + 0.1 * Math.sin(i * 2.6)); o.push(`${r1(Math.cos(q) * r)} ${r1(-Math.sin(q) * r * 0.55)}`); }
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <ellipse cx={4} cy={8} rx={36} ry={9} fill="#000" opacity={0.35} />
      <path d={`M${o.join(" L")} L-6 2 Z`} fill="#d7b88a" stroke="#3a2812" strokeWidth={1.8} strokeLinejoin="round" />
      {[0.2, 0.45, 0.7, 0.95].map((q) => <line key={q} x1={-4} y1={1} x2={Math.cos(q * Math.PI) * 30} y2={-Math.sin(q * Math.PI) * 16} stroke="#9a7246" strokeWidth={1.4} />)}
      <path d={`M${o.join(" L")}`} fill="none" stroke="#c4ae6c" strokeWidth={6} strokeLinejoin="round" opacity={0.95} />
      <path d={`M${o.join(" L")}`} fill="none" stroke="#2a2010" strokeWidth={1.4} />
      <circle cx={-4} cy={1} r={4} fill="#2c2c30" />
    </g>
  );
};

/** a paper exhibit tag on a thread */
const Tag: React.FC<{ x: number; y: number; s: string; to: V; rot?: number }> = ({ x, y, s, to, rot = 0 }) => {
  const w = s.length * 30 + 44, h = 66;
  return (
    <g>
      <path d={`M${x - w / 2 + 16} ${y} Q${(x + to[0]) / 2 - 30} ${(y + to[1]) / 2 + 30} ${to[0]} ${to[1]}`} fill="none" stroke="#e8e2d2" strokeWidth={2.4} opacity={0.85} />
      <g transform={`rotate(${rot} ${x} ${y})`}>
        <rect x={x - w / 2 + 6} y={y - h / 2 + 8} width={w} height={h} rx={4} fill="#000" opacity={0.4} filter="url(#ex3blur)" />
        <path d={`M${x - w / 2 + 18} ${y - h / 2} L${x + w / 2} ${y - h / 2} L${x + w / 2} ${y + h / 2} L${x - w / 2 + 18} ${y + h / 2} L${x - w / 2} ${y + h / 2 - 18} L${x - w / 2} ${y - h / 2 + 18} Z`} fill="#efe9db" stroke="#0b0b0d" strokeWidth={3} strokeLinejoin="round" />
        <circle cx={x - w / 2 + 16} cy={y} r={6} fill="#5a4630" stroke="#0b0b0d" strokeWidth={2} />
        <text x={x + 12} y={y + 15} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={42} letterSpacing={3} fill="#111">{s}</text>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ the desk
const DESK_X = 2100, DESK_BACK = -950, DESK_FRONT = 640, APRON = 1120, FLOOR_Y = 4100;
const GRAIN = (() => {
  const out: { d: string; w: number; o: number }[] = [];
  for (let i = 0; i < 70; i++) {
    const y0 = lerp(DESK_BACK + 20, DESK_FRONT - 10, rnd(i * 2.91 + 4)), a = 3 + rnd(i * 1.7) * 9, f = 0.002 + rnd(i * 3.3) * 0.004, ph = rnd(i * 5.5) * 6;
    const x0 = -DESK_X + rnd(i * 7.2) * 900, x1 = DESK_X - rnd(i * 1.1) * 900;
    const pts: string[] = [];
    for (let x = x0; x <= x1; x += 60) pts.push(`${Math.round(x)} ${r1(y0 + a * Math.sin(x * f + ph) + 2.5 * Math.sin(x * 0.013 + i))}`);
    out.push({ d: `M${pts.join(" L")}`, w: 1.5 + rnd(i * 9.9) * 3, o: 0.18 + rnd(i * 4.4) * 0.25 });
  }
  return out;
})();
const KNOTS: V[] = [[-860, -560], [980, 470], [-300, 560]];
const SEAMS = [-560, -20, 420];

// ------------------------------------------------------------------ the painting (charcoal landscape on paper, gilt frame)
const FR = { x0: -3300, x1: 3300, y0: -6640, y1: -2240, w: 230 };
const PX = (u: number) => FR.x0 + FR.w + u * (FR.x1 - FR.x0 - 2 * FR.w);
const PY = (v: number) => FR.y0 + FR.w + v * (FR.y1 - FR.y0 - 2 * FR.w);
/** a jagged ridge through control points (u,v), displaced deterministically */
const ridge = (ctrl: V[], n: number, jit: number, seed: number): V[] => {
  const out: V[] = [];
  for (let s = 0; s < ctrl.length - 1; s++) {
    const [a, b] = [ctrl[s], ctrl[s + 1]];
    for (let i = 0; i < n; i++) {
      const q = i / n, edge = Math.sin(q * Math.PI);
      out.push([lerp(a[0], b[0], q), lerp(a[1], b[1], q) + (rnd(seed + s * 31 + i * 1.7) - 0.5) * jit * (0.3 + edge)]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
};
const P = (u: number, v: number) => `${Math.round(PX(u))} ${Math.round(PY(v))}`;
const pathOf = (pts: V[], close?: [number, number]) => {
  let d = `M${pts.map(([u, v]) => P(u, v)).join(" L")}`;
  if (close) d += ` L${P(1.02, close[1])} L${P(-0.02, close[0])} Z`;
  return d;
};
const P_FAR = ridge([[-0.02, 0.5], [0.12, 0.42], [0.22, 0.47], [0.33, 0.38], [0.42, 0.46], [0.7, 0.44], [0.8, 0.36], [0.9, 0.43], [1.02, 0.4]], 6, 0.03, 11);
const PEAK: V = [0.6, 0.13];
const P_MAIN_L = ridge([[0.2, 0.74], [0.33, 0.5], [0.45, 0.33], [0.52, 0.2], PEAK], 7, 0.035, 23);
const P_MAIN_R = ridge([PEAK, [0.67, 0.24], [0.74, 0.3], [0.8, 0.41], [0.9, 0.55], [1.02, 0.66]], 7, 0.035, 37);
const P_SPINE = ridge([PEAK, [0.61, 0.3], [0.58, 0.45], [0.62, 0.6], [0.6, 0.74]], 5, 0.03, 41);
const P_SNOW = ridge([[0.47, 0.29], [0.52, 0.33], [0.55, 0.3], [0.59, 0.36], [0.63, 0.31], [0.67, 0.35], [0.71, 0.3]], 3, 0.04, 53);
const P_HILLS = ridge([[-0.02, 0.66], [0.15, 0.62], [0.3, 0.68], [0.5, 0.7], [0.72, 0.66], [0.88, 0.7], [1.02, 0.67]], 6, 0.02, 61);
const P_FORE = ridge([[-0.02, 0.56], [0.08, 0.58], [0.2, 0.66], [0.3, 0.8], [0.45, 0.86], [0.7, 0.88], [1.02, 0.84]], 6, 0.025, 71);
const MAIN_D = `M${P(0.2, 0.76)} ` + [...P_MAIN_L, ...P_MAIN_R].map(([u, v]) => `L${P(u, v)}`).join(" ") + ` L${P(1.02, 0.8)} Z`;
const SHADE_D = `M${P_MAIN_R.map(([u, v]) => P(u, v)).join(" L")} L${P(1.02, 0.8)} L${P(0.6, 0.8)} ${P_SPINE.slice().reverse().map(([u, v]) => `L${P(u, v)}`).join(" ")} Z`;
const SNOW_D = (() => {
  const top = [...P_MAIN_L.filter(([, v]) => v < 0.32), ...P_MAIN_R.filter(([, v]) => v < 0.34)];
  return `M${top.map(([u, v]) => P(u, v)).join(" L")} ${P_SNOW.slice().reverse().map(([u, v]) => `L${P(u, v)}`).join(" ")} Z`;
})();
const SKY = (() => {
  const out: { d: string; w: number; o: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const v = 0.015 + i * 0.0105, segs = 3 + Math.floor(rnd(i * 2.2) * 4);
    let u = -0.02 + rnd(i * 3.1) * 0.06, d = "";
    for (let s = 0; s < segs && u < 1; s++) {
      const len = 0.08 + rnd(i * 7 + s) * 0.3, u1 = Math.min(1.02, u + len), wob = (rnd(i * 5 + s * 3) - 0.5) * 0.006;
      d += `M${P(u, v)} L${P(u1, v + wob)} `;
      u = u1 + 0.02 + rnd(i * 11 + s) * 0.08;
    }
    out.push({ d, w: 9 + rnd(i * 1.3) * 6, o: clamp(0.95 - v * 1.9, 0.12, 0.9) });
  }
  return out;
})();
const LAKE = Array.from({ length: 16 }, (_, i) => {
  const v = 0.765 + i * 0.0058, u0 = 0.28 + rnd(i * 2.9) * 0.1, u1 = 0.95 - rnd(i * 3.7) * 0.15, um = lerp(0.48, 0.64, rnd(i * 4.3));
  return { d: `M${P(u0, v)} L${P(um - 0.03, v)} M${P(um + 0.02, v)} L${P(u1, v)}`, w: 7 + (i % 3) * 3, o: 0.3 + 0.5 * (1 - Math.abs(i - 8) / 8) };
});
const PINES: [number, number, number][] = [[0.04, 0.6, 0.22], [0.1, 0.62, 0.3], [0.16, 0.65, 0.2], [0.22, 0.7, 0.26], [0.27, 0.76, 0.15], [0.86, 0.86, 0.14], [0.92, 0.855, 0.2], [0.97, 0.86, 0.11]];
const pine = (u: number, v: number, h: number) => {
  const x = PX(u), y = PY(v), H = h * 3940, Wd = H * 0.42, n = 5;
  const right: V[] = [];
  for (let k = 1; k <= n; k++) {
    const yy = y - H + (H * 0.9 * k) / n, ww = (Wd * k) / n;
    right.push([x + ww, yy], [x + ww * 0.45, yy - H * 0.05]);
  }
  right.pop();
  const left = right.map(([px, py]) => [2 * x - px, py] as V).reverse();
  const pt = ([a, b]: V) => `${Math.round(a)} ${Math.round(b)}`;
  return `M${Math.round(x)} ${Math.round(y - H)} L${right.map(pt).join(" L")} L${Math.round(x + 18)} ${Math.round(y)} L${Math.round(x - 18)} ${Math.round(y)} L${left.map(pt).join(" L")} Z`;
};
const WANDERER: HeroLook = { body: "#262626", far: "#262626", ink: "#1a1a1a", glow: 0, width: 1.3, head: 1.1 };

const Painting: React.FC<{ g: number }> = ({ g }) => {
  const px0 = PX(0), py0 = PY(0), pw = PX(1) - px0, ph = PY(1) - py0;
  const ink = "#232323";
  const HATCH: [string, number, number, number][] = [["h1", 40, 46, 8], ["h2", -50, 36, 9], ["h3", 35, 26, 10], ["h4", -18, 60, 6], ["h5", 70, 30, 9]];
  return (
    <g>
      <defs>
        {HATCH.map(([id, a, s, w]) => (
          <pattern key={id} id={`ex3${id}`} patternUnits="userSpaceOnUse" width={s} height={s} patternTransform={`rotate(${a})`}>
            <line x1={0} y1={0} x2={0} y2={s} stroke={ink} strokeWidth={w} />
          </pattern>
        ))}
        <radialGradient id="ex3paper" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stopColor="#efe8d6" /><stop offset="0.7" stopColor="#ddd4bf" /><stop offset="1" stopColor="#b9af98" /></radialGradient>
        <linearGradient id="ex3gilt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6b4a12" /><stop offset="0.22" stopColor="#ffd36a" /><stop offset="0.45" stopColor="#b57a10" /><stop offset="0.7" stopColor="#f3c04a" /><stop offset="1" stopColor="#5c3d0c" />
        </linearGradient>
        <clipPath id="ex3pc"><rect x={px0} y={py0} width={pw} height={ph} /></clipPath>
      </defs>
      {/* wall shadow + gilt frame */}
      <rect x={FR.x0 + 70} y={FR.y0 + 110} width={FR.x1 - FR.x0} height={FR.y1 - FR.y0} fill="#000" opacity={0.6} filter="url(#ex3blurW)" />
      <rect x={FR.x0} y={FR.y0} width={FR.x1 - FR.x0} height={FR.y1 - FR.y0} fill="url(#ex3gilt)" stroke="#2a1a04" strokeWidth={22} />
      <rect x={FR.x0 + 60} y={FR.y0 + 60} width={FR.x1 - FR.x0 - 120} height={FR.y1 - FR.y0 - 120} fill="none" stroke="#6b4a12" strokeWidth={26} />
      <rect x={FR.x0 + 95} y={FR.y0 + 95} width={FR.x1 - FR.x0 - 190} height={FR.y1 - FR.y0 - 190} fill="none" stroke="#ffe39a" strokeWidth={14} opacity={0.8} />
      {Array.from({ length: 30 }, (_, i) => {
        const x = lerp(FR.x0 + 160, FR.x1 - 160, (i + 0.5) / 30);
        return (
          <g key={i} fill="#ffdf8a" stroke="#6b4a12" strokeWidth={8}>
            <circle cx={x} cy={FR.y0 + 30} r={20} />
            <circle cx={x} cy={FR.y1 - 30} r={20} />
          </g>
        );
      })}
      {[[FR.x0, FR.y0], [FR.x1, FR.y0], [FR.x0, FR.y1], [FR.x1, FR.y1]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={130} fill="url(#ex3gilt)" stroke="#2a1a04" strokeWidth={16} />
          <circle cx={x} cy={y} r={70} fill="#ffd36a" stroke="#6b4a12" strokeWidth={12} />
        </g>
      ))}
      <rect x={px0 - 24} y={py0 - 24} width={pw + 48} height={ph + 48} fill="#3a2706" />
      {/* the drawing */}
      <rect x={px0} y={py0} width={pw} height={ph} fill="url(#ex3paper)" />
      <g clipPath="url(#ex3pc)">
        {SKY.map((s, i) => <path key={i} d={s.d} stroke={ink} strokeWidth={s.w} opacity={s.o} strokeLinecap="round" />)}
        {/* low sun + clouds (paper left blank, outlined) */}
        <circle cx={PX(0.27)} cy={PY(0.27)} r={300} fill="#f3eddc" />
        <circle cx={PX(0.27)} cy={PY(0.27)} r={300} fill="none" stroke={ink} strokeWidth={10} opacity={0.55} />
        {[[0.12, 0.15, 520], [0.8, 0.08, 640]].map(([u, v, w], i) => (
          <path key={i} d={`M${PX(u) - w / 2} ${PY(v) + 70} q${w * 0.1} -150 ${w * 0.3} -90 q${w * 0.12} -170 ${w * 0.34} -40 q${w * 0.2} -90 ${w * 0.36} 130 Z`} fill="#ece5d2" stroke={ink} strokeWidth={11} opacity={0.9} />
        ))}
        {/* far range: light hatch */}
        <path d={pathOf(P_FAR, [0.8, 0.8])} fill="#d3cab4" />
        <path d={pathOf(P_FAR, [0.8, 0.8])} fill="url(#ex3h4)" opacity={0.55} />
        <path d={pathOf(P_FAR)} fill="none" stroke={ink} strokeWidth={9} opacity={0.6} />
        {/* the great peak: lit face (light hatch), shaded face (cross-hatch), snow left as paper */}
        <path d={MAIN_D} fill="#d9d0bb" />
        <path d={MAIN_D} fill="url(#ex3h1)" opacity={0.45} />
        <path d={SHADE_D} fill="#a69c88" />
        <path d={SHADE_D} fill="url(#ex3h3)" opacity={0.8} />
        <path d={SHADE_D} fill="url(#ex3h2)" opacity={0.7} />
        <path d={SNOW_D} fill="#f1ebd9" />
        <path d={pathOf(P_SNOW)} fill="none" stroke={ink} strokeWidth={8} opacity={0.6} />
        {[[0.52, 0.26, 0.47, 0.5], [0.56, 0.24, 0.53, 0.55], [0.66, 0.26, 0.7, 0.5], [0.72, 0.31, 0.78, 0.55], [0.43, 0.36, 0.38, 0.6]].map(([a, b, c, d], i) => (
          <path key={i} d={`M${PX(a)} ${PY(b)} Q${PX((a + c) / 2 + 0.015)} ${PY((b + d) / 2)} ${PX(c)} ${PY(d)}`} fill="none" stroke={ink} strokeWidth={10} opacity={0.65} strokeLinecap="round" />
        ))}
        <path d={pathOf(P_SPINE)} fill="none" stroke={ink} strokeWidth={14} opacity={0.8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={pathOf([...P_MAIN_L, ...P_MAIN_R])} fill="none" stroke={ink} strokeWidth={18} strokeLinejoin="round" />
        {/* middle hills */}
        <path d={pathOf(P_HILLS, [0.8, 0.8])} fill="#b8af9b" />
        <path d={pathOf(P_HILLS, [0.8, 0.8])} fill="url(#ex3h2)" opacity={0.75} />
        <path d={pathOf(P_HILLS)} fill="none" stroke={ink} strokeWidth={12} />
        {/* lake: broken horizontal strokes, the peak's dark reflection in the middle */}
        <rect x={px0} y={PY(0.755)} width={pw} height={PY(0.86) - PY(0.755)} fill="#e2dac6" />
        {LAKE.map((s, i) => <path key={i} d={s.d} stroke={ink} strokeWidth={s.w} opacity={s.o} strokeLinecap="round" />)}
        <path d={`M${P(0.5, 0.765)} L${P(0.6, 0.855)} L${P(0.7, 0.765)} Z`} fill="url(#ex3h5)" opacity={0.6} />
        {/* dark foreground cliff + pines + a tiny wanderer looking at the mountain */}
        <path d={pathOf(P_FORE, [1.02, 1.02])} fill="#3a3834" />
        <path d={pathOf(P_FORE, [1.02, 1.02])} fill="url(#ex3h3)" opacity={0.6} />
        <path d={pathOf(P_FORE)} fill="none" stroke="#111" strokeWidth={16} />
        {PINES.map(([u, v, h], i) => <path key={i} d={pine(u, v, h)} fill="#1b1b1b" stroke="#0e0e0e" strokeWidth={6} strokeLinejoin="round" />)}
        <Hero x={PX(0.33)} y={PY(0.825)} s={0.95} pose={EMOTE.lookUp()} look={WANDERER} shadow={0} />
        {/* charcoal smudge around the edges + signature */}
        <rect x={px0} y={py0} width={pw} height={ph} fill="none" stroke="#5a5242" strokeWidth={180} opacity={0.25} filter="url(#ex3blurW)" />
        <text x={PX(0.95)} y={PY(0.965)} textAnchor="end" fontFamily="Georgia, serif" fontStyle="italic" fontSize={150} fill="#e9e2cf" opacity={0.85}>M.</text>
      </g>
      {/* gold light washing the canvas */}
      <rect x={px0} y={py0} width={pw} height={ph} fill="#ffcf6a" opacity={0.1 + 0.12 * g} style={{ mixBlendMode: "multiply" }} />
    </g>
  );
};

// ------------------------------------------------------------------ visitors
type Visitor = { x: number; y: number; s: number; flip: boolean; pose: (t: number) => Pose };
const LOOK_UP = EMOTE.lookUp();
const POINT: Pose = { ...LOOK_UP, lean: -8, head: -38, hN: [64, -158], elbow: 1 };
const CHIN: Pose = { ...LOOK_UP, head: -26, hN: [36, -46], hF: [-6, 30], elbow: 1 };
const sway = (p: Pose, t: number, ph: number): Pose => ({ ...p, lean: p.lean + Math.sin(t * 0.07 + ph) * 1.5, head: p.head + Math.sin(t * 0.05 + ph * 2) * 2 });
const VISITORS: Visitor[] = [
  { x: -1850, y: -1260, s: 4.2, flip: false, pose: (t) => sway(mixPose(LOOK_UP, CHIN, ease.inOut(clamp((t - 93) / 10))), t, 1) },
  { x: 1900, y: -1240, s: 4.3, flip: true, pose: (t) => sway(mixPose(LOOK_UP, POINT, ease.out(clamp((t - 72) / 8))), t, 2) },
  { x: -3050, y: -1130, s: 4.8, flip: false, pose: (t) => sway(LOOK_UP, t, 3) },
  { x: 3100, y: -1150, s: 4.7, flip: true, pose: (t) => sway({ ...LOOK_UP, hN: [-10, 54], hF: [-18, 56] }, t, 4) },
];

// ------------------------------------------------------------------ scene
export const ScenePencil: React.FC<{ t: number }> = ({ t }) => {
  const { z, f } = camAt(t);
  const g = ease.inOut(clamp((t - 56) / 10)); // warm desk light -> gold gallery light
  const spot = ease.out(clamp((t - 58) / 6)); // gallery spotlights clunk on
  const gallery = t >= FLIP; // the room is off-frame during the close-up (skip its big blurs)
  const warm = mixHex("#ffd9a8", GOLD, g * 0.6);
  const cU = clamp((t - 17) / 31), cVal = Math.round(9999 * (1 - Math.pow(1 - cU, 2.4)));
  const cPop = t < 17 ? 0 : 1 + 0.25 * Math.exp(-(t - 17) / 3) * Math.sin((t - 17) * 0.9) + (t >= 48 && t < 56 ? 0.12 * Math.sin(((t - 48) / 8) * Math.PI) : 0);
  const roll = begRoll(t);
  const rubU = clamp((t - ROLL0 - 2) / 4);
  const onePop = t < 135 ? 0 : Math.min(1, (t - 135) / 3) * (1 + 0.3 * Math.exp(-(t - 135) / 3) * Math.sin((t - 135) * 1.1));
  const begY = B_Y + roll.dy;

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#0b0b0d" />
      <g transform={`translate(${C[0]} ${C[1]}) scale(${z}) translate(${-f[0]} ${-f[1]})`}>
        <defs>
          <filter id="ex3blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={9} /></filter>
          <filter id="ex3blurW" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={90} /></filter>
          <linearGradient id="ex3wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d0d10" /><stop offset="0.7" stopColor="#202024" /><stop offset="1" stopColor="#18181b" /></linearGradient>
          <radialGradient id="ex3wpool" cx={0} cy={-4300} r={5600} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={GOLD} stopOpacity={0.42} /><stop offset="0.55" stopColor={GOLD} stopOpacity={0.14} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
          <linearGradient id="ex3floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d1c1f" /><stop offset="1" stopColor="#09090a" /></linearGradient>
          <linearGradient id="ex3top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3e2d1f" /><stop offset="0.5" stopColor="#5c4330" /><stop offset="1" stopColor="#6b4f38" /></linearGradient>
          <linearGradient id="ex3front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a1c" /><stop offset="1" stopColor="#1a120b" /></linearGradient>
          <radialGradient id="ex3pool" cx={-60} cy={20} r={1500} gradientUnits="userSpaceOnUse" gradientTransform="translate(-60 20) scale(1 0.62) translate(60 -20)">
            <stop offset="0" stopColor={warm} stopOpacity={0.5} /><stop offset="0.5" stopColor={warm} stopOpacity={0.2} /><stop offset="1" stopColor={warm} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="ex3dark" cx={-60} cy={20} r={2600} gradientUnits="userSpaceOnUse"><stop offset="0.35" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.65} /></radialGradient>
          <linearGradient id="ex3beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity={0.32} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></linearGradient>
          <linearGradient id="ex3mound" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stopColor="#c9a6a2" /><stop offset="0.55" stopColor="#97736f" /><stop offset="1" stopColor="#5a4141" /></linearGradient>
        </defs>

        {/* ---------------- the gallery (only in frame after the pull-back) */}
        {gallery && (
          <g>
            <rect x={-9000} y={-16000} width={18000} height={16000 - 1360} fill="url(#ex3wall)" />
            <rect x={-9000} y={-16000} width={18000} height={16000 - 1360} fill="url(#ex3wpool)" opacity={0.35 + 0.65 * spot} />
            <rect x={-9000} y={-1400} width={18000} height={50} fill="#2a2a2e" />
            <Painting g={g} />
            {/* ceiling spotlights: two gold cones onto the painting, one onto the desk */}
            <g style={{ mixBlendMode: "screen" }} opacity={0.35 + 0.65 * spot}>
              <path d="M-1700 -11600 L-1250 -11600 L1500 -1500 L-3600 -1500 Z" fill="url(#ex3beam)" />
              <path d="M1250 -11600 L1700 -11600 L3600 -1500 L-1500 -1500 Z" fill="url(#ex3beam)" />
              <path d="M-260 -11600 L260 -11600 L2300 600 L-2300 600 Z" fill="url(#ex3beam)" opacity={0.6} />
            </g>
            <Motes f={t} x={-3200} y={-9000} w={6400} h={7000} n={46} seed={5} a={0.5 * spot} />
            <rect x={-9000} y={-1360} width={18000} height={7000} fill="url(#ex3floor)" />
            <ellipse cx={0} cy={-700} rx={3600} ry={360} fill={GOLD} opacity={0.1 * spot} filter="url(#ex3blurW)" />
            {VISITORS.map((v, i) => (
              <g key={i}>
                <ellipse cx={v.x} cy={v.y + 10} rx={70 * v.s} ry={11 * v.s} fill="#000" opacity={0.55} />
                <Hero x={v.x} y={v.y} s={v.s} flip={v.flip} pose={v.pose(t)} look={GREY_LOOK} shadow={0} />
              </g>
            ))}
          </g>
        )}

        {/* ---------------- the desk */}
        {[-1, 1].map((s) => (
          <path key={s} d={`M${s * (DESK_X - 120)} ${APRON} L${s * (DESK_X - 260)} ${APRON} L${s * (DESK_X - 230)} ${FLOOR_Y} L${s * (DESK_X - 150)} ${FLOOR_Y} Z`} fill="#24180f" stroke="#0b0b0d" strokeWidth={14} />
        ))}
        <ellipse cx={0} cy={FLOOR_Y + 30} rx={DESK_X + 300} ry={140} fill="#000" opacity={0.6} />
        <rect x={-DESK_X} y={DESK_FRONT} width={DESK_X * 2} height={APRON - DESK_FRONT} fill="url(#ex3front)" stroke="#0b0b0d" strokeWidth={10} />
        <rect x={-700} y={DESK_FRONT + 90} width={1400} height={300} rx={14} fill="none" stroke="#0e0905" strokeWidth={12} opacity={0.8} />
        <rect x={-694} y={DESK_FRONT + 96} width={1400} height={300} rx={14} fill="none" stroke="#6a4c33" strokeWidth={4} opacity={0.5} />
        <circle cx={0} cy={DESK_FRONT + 240} r={34} fill="#b8912e" stroke="#0b0b0d" strokeWidth={8} />
        <rect x={-DESK_X} y={DESK_BACK} width={DESK_X * 2} height={DESK_FRONT - DESK_BACK} fill="url(#ex3top)" />
        {SEAMS.map((y) => <g key={y}><line x1={-DESK_X} y1={y} x2={DESK_X} y2={y} stroke="#160e07" strokeWidth={5} opacity={0.7} /><line x1={-DESK_X} y1={y + 4} x2={DESK_X} y2={y + 4} stroke="#8a6a4c" strokeWidth={2} opacity={0.35} /></g>)}
        {GRAIN.map((gr, i) => <path key={i} d={gr.d} fill="none" stroke="#1e130a" strokeWidth={gr.w} opacity={gr.o} />)}
        {KNOTS.map(([x, y], i) => (
          <g key={i} fill="none" stroke="#24170c" opacity={0.45}>
            {[1, 2, 3, 4].map((k) => <ellipse key={k} cx={x} cy={y} rx={14 * k + 6} ry={4.5 * k + 2} strokeWidth={2.5} />)}
          </g>
        ))}
        <rect x={-DESK_X} y={DESK_BACK} width={DESK_X * 2} height={DESK_FRONT - DESK_BACK} fill="url(#ex3pool)" style={{ mixBlendMode: "screen" }} />
        <rect x={-DESK_X} y={DESK_BACK} width={DESK_X * 2} height={DESK_FRONT - DESK_BACK} fill="url(#ex3dark)" />
        <rect x={-DESK_X} y={DESK_FRONT - 26} width={DESK_X * 2} height={30} fill="#7c5c40" opacity={0.75} />
        <line x1={-DESK_X} y1={DESK_FRONT - 24} x2={DESK_X} y2={DESK_FRONT - 24} stroke="#b08a62" strokeWidth={4} opacity={0.6} />

        {/* graphite dust + shavings */}
        <ellipse cx={STUB.tip - 40} cy={S_Y + 30} rx={70} ry={14} fill="#2a2a2e" opacity={0.35} filter="url(#ex3blur)" />
        <Shaving x={-400} y={272} s={1.15} a={-12} />
        <Shaving x={215} y={292} s={0.9} a={20} />
        <Shaving x={-330} y={305} s={0.8} a={160} />

        {/* ---------------- BEGINNER (back row) */}
        <Pencil p={{ ...BEG, y: begY, rot: roll.rot, stub: false, rub: rubU }} gold={g} />
        <Tag x={-250} y={-292} s="BEGINNER" to={[-150, begY - 22]} rot={-3} />
        {[0, 1, 2].map((i) => { // its first crumbs
          const u = clamp((t - ROLL1 - i * 1.5) / 6);
          if (u <= 0) return null;
          const x = BEG.eras1 + 10 + i * 13 + u * (6 + i * 8), y = lerp(begY - 10, begY + 24 + i * 4, ease.in(u)) - Math.sin(u * Math.PI) * 6;
          return <CrumbG key={i} c={{ x, y, a: 0.4 + i * 0.9 + u * 2, l: 15 + i * 3, w: 7, c: "#cf9a95", sh: 0.95, hl: true }} />;
        })}

        {/* ---------------- the crumb mountain + MASTER stub (front row) */}
        <ellipse cx={MX + 60} cy={MY + 4} rx={MW * 1.12} ry={34} fill="#000" opacity={0.55} filter="url(#ex3blur)" />
        <path d={MOUND} fill="url(#ex3mound)" stroke="#1d1515" strokeWidth={3} />
        {CRUMBS.map((c, i) => <CrumbG key={i} c={c} />)}
        {TUMBLE.map(({ t0, u0, u1, c }, i) => {
          const u = clamp((t - t0) / 12), uu = lerp(u0, u1, ease.in(u) * 0.6 + u * 0.4);
          const y = MY - mh(uu) - 4 - Math.abs(Math.sin(u * Math.PI * 3)) * 8 * (1 - u) + (Math.abs(uu) > 1 ? 4 : 0);
          return <CrumbG key={`tb${i}`} c={c} x={MX + uu * MW} y={y} a={u * 9 * Math.sign(u1)} />;
        })}
        <Pencil p={{ ...STUB, y: S_Y, rot: 0.22, stub: true, rub: 0 }} gold={g} />
        <Tag x={330} y={68} s="MASTER" to={[330, S_Y - 26]} rot={2} />

        {/* the counters */}
        <Count x={MX + 30} y={MY + 112} label="MISTAKES" value={fmt(cVal)} c={RED} size={70} k={cPop} />
        <Rings t={t} t0={135} at={[BEG.eras1 - 14, begY]} n={2} r1={95} dur={9} w={5} />
        {onePop > 0 && <Count x={300} y={-290} label="MISTAKES" value="1" c={RED} size={70} k={onePop} />}

        {/* gold: the master's light on the stub after the reveal */}
        {g > 0 && <Glow at={[260, S_Y - 40]} r={700} color={GOLD} a={0.22 * g} />}
      </g>
    </g>
  );
};
