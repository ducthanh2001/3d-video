// Objects of the café film, drawn big and real (they get close-ups): cup (top view), espresso machine, menu board, the CAFÉ jar,
// the napkin sketch, phone screen, delivery bike, couch, coffee cart, keys, croissant box, coffee can of cash, price tag.
import React from "react";
import { clamp, lerp } from "../../kit";
import { FONT, HAND, GOLD, INK, RED } from "./draw";

export const COFFEE = "#4a3426", CREMA = "#8a6446", FOAM = "#f3ece2";

export const heartPath = (r: number) =>
  `M0 ${r * 0.95} C${-r * 0.2} ${r * 0.75} ${-r * 1.05} ${r * 0.25} ${-r * 1.0} ${-r * 0.3} C${-r * 0.95} ${-r * 0.85} ${-r * 0.25} ${-r * 1.0} 0 ${-r * 0.45} C${r * 0.25} ${-r * 1.0} ${r * 0.95} ${-r * 0.85} ${r * 1.0} ${-r * 0.3} C${r * 1.05} ${r * 0.25} ${r * 0.2} ${r * 0.75} 0 ${r * 0.95} Z`;
export const potatoPath = (r: number, lump = 0) =>
  `M${-r * 0.9} ${-r * 0.1} C${-r * 0.95} ${-r * (0.55 + lump)} ${-r * 0.35} ${-r * 0.7} ${r * 0.05} ${-r * (0.55 - lump)} C${r * 0.45} ${-r * 0.75} ${r * 0.95} ${-r * (0.45 + lump)} ${r * 0.85} ${r * 0.05} C${r * 0.8} ${r * (0.5 + lump)} ${r * 0.3} ${r * 0.62} ${-r * 0.15} ${r * (0.5 - lump)} C${-r * 0.55} ${r * 0.62} ${-r * 0.85} ${r * 0.35} ${-r * 0.9} ${-r * 0.1} Z`;

/** top-down cup on a saucer; `fill` 0..1 grows the foam shape from the pour point; art: potato / sad potato / heart */
export const CupTop: React.FC<{ r: number; art: "potato" | "sad" | "heart"; fill?: number; target?: boolean; glow?: number }> = ({ r, art, fill = 1, target, glow = 0 }) => {
  const k = Math.max(0.001, fill);
  return (
    <g>
      <ellipse cx={r * 0.1} cy={r * 0.18} rx={r * 1.75} ry={r * 1.7} fill="#000" opacity={0.45} filter="url(#k-blur30)" />
      <circle r={r * 1.62} fill="#dcdcd8" stroke={INK} strokeWidth={6} />
      <circle r={r * 1.32} fill="none" stroke="#b8b8b2" strokeWidth={4} />
      <rect x={r * 1.12} y={-r * 0.16} width={r * 0.55} height={r * 0.32} rx={r * 0.16} fill="#f2f2ee" stroke={INK} strokeWidth={6} />
      <circle r={r * 1.14} fill="#f6f6f2" stroke={INK} strokeWidth={6} />
      <circle r={r} fill={COFFEE} />
      <circle r={r} fill="url(#cf-crema)" />
      {glow > 0 && <path d={heartPath(r * 0.62)} transform={`translate(0 ${r * 0.02})`} fill={GOLD} opacity={0.55 * glow} filter="url(#k-blur30)" />}
      <g transform={`translate(0 ${-r * 0.3 * (1 - k)}) scale(${k})`}>
        {art === "heart" ? (
          <g transform={`translate(0 ${r * 0.02})`}>
            <path d={heartPath(r * 0.6)} fill={FOAM} />
            <path d={`M0 ${-r * 0.27} L0 ${r * 0.57}`} stroke={CREMA} strokeWidth={r * 0.035} opacity={0.6} />
          </g>
        ) : (
          <g transform={`translate(${r * 0.04} ${r * 0.06}) rotate(${art === "sad" ? 18 : -12}) scale(${art === "sad" ? 0.82 : 1} ${art === "sad" ? 0.7 : 1})`}>
            <path d={potatoPath(r * 0.62, art === "sad" ? 0.12 : 0)} fill={FOAM} />
            {[[-0.25, -0.12], [0.18, 0.08], [0.32, -0.22], [-0.05, 0.25]].map(([a, b], i) => <circle key={i} cx={a * r} cy={b * r} r={r * 0.035} fill={CREMA} opacity={0.75} />)}
          </g>
        )}
      </g>
      {target && <path d={heartPath(r * 0.6)} transform={`translate(0 ${r * 0.02})`} fill="none" stroke={GOLD} strokeWidth={7} strokeDasharray="22 16" opacity={0.95} />}
      <circle r={r} fill="none" stroke="#000" strokeWidth={r * 0.06} opacity={0.18} />
    </g>
  );
};

/** espresso machine, side view, base centre at (0,0) */
export const Machine: React.FC<{ s?: number; steam?: number; f?: number }> = ({ s = 1, steam = 0, f = 0 }) => (
  <g transform={`scale(${s})`}>
    <rect x={-150} y={-250} width={300} height={250} rx={18} fill="#2a2b31" stroke={INK} strokeWidth={6} />
    <rect x={-150} y={-250} width={300} height={56} rx={18} fill="#3c3e46" stroke={INK} strokeWidth={6} />
    <rect x={-140} y={-244} width={280} height={10} rx={5} fill="#fff" opacity={0.14} />
    <rect x={-120} y={-150} width={70} height={46} rx={8} fill="#55575f" stroke={INK} strokeWidth={5} />
    <rect x={40} y={-150} width={70} height={46} rx={8} fill="#55575f" stroke={INK} strokeWidth={5} />
    <rect x={-100} y={-104} width={30} height={26} fill="#1a1a1e" />
    <rect x={60} y={-104} width={30} height={26} fill="#1a1a1e" />
    <path d="M150 -180 L200 -180 L215 -90" stroke="#9a9ca4" strokeWidth={10} fill="none" strokeLinecap="round" />
    <circle cx={-30} cy={-222} r={13} fill={GOLD} opacity={0.85} />
    <circle cx={10} cy={-222} r={13} fill="#7a7c84" />
    <rect x={-160} y={-12} width={320} height={16} rx={6} fill="#444650" />
    {steam > 0 && [0, 1, 2].map((i) => {
      const p = ((f * 0.03 + i / 3) % 1);
      return <circle key={i} cx={215 + Math.sin(p * 6 + i) * 10} cy={-90 - p * 120} r={10 + p * 26} fill="#fff" opacity={(1 - p) * 0.22 * steam} filter="url(#k-blur30)" />;
    })}
  </g>
);

export const MenuBoard: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-210} y={-150} width={420} height={300} rx={10} fill="#141518" stroke="#5a5a5a" strokeWidth={8} />
    {[0, 1, 2].map((i) => <rect key={i} x={-180} y={-110 + i * 44} width={140 - i * 20} height={12} rx={6} fill="#6a6a6a" />)}
    <g transform="translate(95 10)">
      <circle r={86} fill="#efefea" />
      <circle r={70} fill={COFFEE} />
      <path d={heartPath(42)} fill={FOAM} />
    </g>
    <text x={-180} y={110} fill="#bdbdbd" fontFamily='"Arial Narrow", sans-serif' fontSize={34} fontWeight={700} letterSpacing={2}>LATTE</text>
  </g>
);

/** a paper cup / mug, side view, base at (0,0) */
export const Mug: React.FC<{ s?: number; paper?: boolean }> = ({ s = 1, paper }) => (
  <g transform={`scale(${s})`}>
    {paper ? (
      <g><path d="M-26 -70 L26 -70 L20 0 L-20 0 Z" fill="#e9e4da" stroke={INK} strokeWidth={4} /><rect x={-24} y={-48} width={48} height={20} fill="#6b5240" /><rect x={-30} y={-80} width={60} height={12} rx={4} fill="#d8d2c6" stroke={INK} strokeWidth={4} /></g>
    ) : (
      <g><path d="M-30 -48 L30 -48 L24 0 L-24 0 Z" fill="#f2f2ee" stroke={INK} strokeWidth={4} /><path d="M28 -38 q22 4 0 26" stroke={INK} strokeWidth={4} fill="none" /></g>
    )}
  </g>
);

/** the CAFÉ jar (close-up size ~ 300 x 400 at s=1, base at 0,0). amount in dollars, fill 0..1 */
export const Jar: React.FC<{ amount: number; fill: number; s?: number; red?: boolean; label?: boolean }> = ({ amount, fill, s = 1, red, label = true }) => {
  const h = 330, top = -h, lvl = -24 - clamp(fill) * (h - 70);
  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={6} rx={170} ry={22} fill="#000" opacity={0.35} />
      <defs><clipPath id="cf-jarclip"><path d={`M-130 -20 Q-140 ${top + 70} -110 ${top + 40} L110 ${top + 40} Q140 ${top + 70} 130 -20 Q130 0 100 0 L-100 0 Q-130 0 -130 -20 Z`} /></clipPath></defs>
      <g clipPath="url(#cf-jarclip)">
        <rect x={-150} y={lvl} width={300} height={-lvl + 10} fill="#7c9a6a" />
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={-130 + ((i * 53) % 240)} y={lvl + 6 + ((i * 29) % 60)} width={70} height={30} rx={4} fill={i % 3 ? "#93ad7d" : "#6f8b5e"} stroke="#4c6340" strokeWidth={2} transform={`rotate(${(i * 37) % 30 - 15} ${-95 + ((i * 53) % 240)} ${lvl + 20})`} opacity={lvl < -40 ? 1 : 0} />
        ))}
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={-110 + i * 24} cy={-14 - (i % 3) * 8} r={13} fill="#c9a35a" stroke="#8a6b2e" strokeWidth={2} opacity={fill > 0.01 ? 1 : 0} />)}
      </g>
      <path d={`M-130 -20 Q-140 ${top + 70} -110 ${top + 40} L110 ${top + 40} Q140 ${top + 70} 130 -20 Q130 0 100 0 L-100 0 Q-130 0 -130 -20 Z`} fill="#bfe0ff" fillOpacity={0.12} stroke="#dfe8f0" strokeWidth={6} />
      <path d={`M-100 ${top + 70} Q-112 ${top + 160} -104 -40`} stroke="#fff" strokeWidth={10} opacity={0.35} fill="none" strokeLinecap="round" />
      <rect x={-118} y={top + 8} width={236} height={38} rx={8} fill="#6d6f77" stroke={INK} strokeWidth={5} />
      {label && (
        <g>
          <rect x={-100} y={-215} width={200} height={110} rx={6} fill="#f1ede4" stroke={INK} strokeWidth={4} transform="rotate(-3)" />
          <text x={0} y={-165} textAnchor="middle" fontFamily={HAND} fontSize={50} fontWeight={700} fill={INK} transform="rotate(-3)">CAFÉ</text>
          <text x={0} y={-118} textAnchor="middle" fontFamily={FONT} fontSize={40} fill={red ? RED : "#2f6b2a"} transform="rotate(-3)">${Math.round(amount).toLocaleString("en-US")}</text>
        </g>
      )}
    </g>
  );
};

/** the café sketch (line art, 600 x 400 box, origin top-left); p 0..1 draws it stroke by stroke */
export const CafeSketch: React.FC<{ p?: number; c?: string; w?: number }> = ({ p = 1, c = "#2b2b33", w = 5 }) => {
  const parts = [
    "M40 380 L560 380", "M80 380 L80 120 L520 120 L520 380", "M60 120 L300 40 L540 120",
    "M110 170 L330 170 L330 330 L110 330 Z", "M220 170 L220 330", "M380 200 L470 200 L470 380 L380 380",
    "M140 300 m-24 0 a24 10 0 1 0 48 0 a24 10 0 1 0 -48 0", "M140 310 L140 330", "M270 300 m-24 0 a24 10 0 1 0 48 0 a24 10 0 1 0 -48 0", "M270 310 L270 330",
    "M200 70 L400 70 L400 105 L200 105 Z",
  ];
  const n = parts.length, k = p * n;
  return (
    <g fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      {parts.map((d, i) => {
        const q = clamp(k - i);
        return q > 0 ? <path key={i} d={d} pathLength={1} strokeDasharray={`${q} 1`} /> : null;
      })}
      {k > n - 0.3 && <text x={300} y={98} textAnchor="middle" fontFamily={HAND} fontSize={30} fontWeight={700} fill={c} stroke="none">YOUR NAME</text>}
    </g>
  );
};

/** paper napkin, top view, centred, with the sketch on it */
export const Napkin: React.FC<{ p: number; s?: number; wet?: boolean }> = ({ p, s = 1, wet }) => (
  <g transform={`scale(${s})`}>
    <rect x={-360} y={-300} width={720} height={600} rx={8} fill="#000" opacity={0.35} transform="translate(14 18)" filter="url(#k-blur30)" />
    <rect x={-360} y={-300} width={720} height={600} rx={8} fill={wet ? "#d9d6cf" : "#f7f5ef"} stroke="#cfcac0" strokeWidth={4} />
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-340 + i * 56} -290 l0 580`} stroke="#ebe7de" strokeWidth={3} />)}
    <rect x={-330} y={-270} width={660} height={540} fill="none" stroke="#e2ddd3" strokeWidth={8} strokeDasharray="4 10" />
    <g transform="translate(-300 -200)"><CafeSketch p={p} c={wet ? "#565a66" : "#2b2b33"} /></g>
  </g>
);

/** phone (screen centred at 0,0, ~ 520 x 1000 at s=1) with chat bubbles */
export const PhoneChat: React.FC<{ msgs: { me?: boolean; text: string; show: number }[]; s?: number; glow?: boolean }> = ({ msgs, s = 1, glow }) => (
  <g transform={`scale(${s})`}>
    {glow && <rect x={-300} y={-540} width={600} height={1080} rx={70} fill="#8fc0ff" opacity={0.18} filter="url(#k-blur30)" />}
    <rect x={-270} y={-520} width={540} height={1040} rx={66} fill="#111216" stroke="#3a3b42" strokeWidth={10} />
    <rect x={-240} y={-470} width={480} height={940} rx={30} fill="#1d2230" />
    <rect x={-60} y={-500} width={120} height={18} rx={9} fill="#000" />
    {msgs.map((m, i) => {
      const a = clamp(m.show);
      const y = -360 + i * 150;
      return (
        <g key={i} opacity={a} transform={`translate(0 ${(1 - a) * 30})`}>
          <rect x={m.me ? -10 : -220} y={y} width={230} height={96} rx={30} fill={m.me ? "#4a8cff" : "#3a3f4c"} />
          <text x={m.me ? 105 : -105} y={y + 60} textAnchor="middle" fontFamily='"Arial", sans-serif' fontWeight={700} fontSize={32} fill="#fff">{m.text}</text>
        </g>
      );
    })}
  </g>
);

/** delivery bike, side view, ground contact at y=0, crank at (0,-70). wheel angle a (deg) */
export const Bike: React.FC<{ a: number; box?: boolean }> = ({ a, box = true }) => {
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} -62)`}>
      <circle r={62} fill="none" stroke="#d9d9d9" strokeWidth={8} />
      <circle r={56} fill="none" stroke="#555" strokeWidth={2} />
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={0} x2={0} y2={-56} stroke="#8a8a8a" strokeWidth={2} transform={`rotate(${a + i * 45})`} />)}
      <circle r={7} fill="#ddd" />
    </g>
  );
  return (
    <g>
      {wheel(-120)}{wheel(120)}
      <path d="M-120 -62 L-30 -70 L60 -160 L-50 -160 L-30 -70 M60 -160 L120 -62 M60 -160 L70 -200 L100 -205 M-50 -160 L-58 -182" stroke="#e8e8e8" strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <rect x={-88} y={-196} width={50} height={12} rx={6} fill="#222" />
      {box && <g><rect x={-200} y={-300} width={130} height={110} rx={8} fill="#3d3f47" stroke={INK} strokeWidth={5} /><rect x={-185} y={-262} width={100} height={18} fill={GOLD} opacity={0.8} /></g>}
      <g transform={`translate(-30 -70) rotate(${a * 0.5})`}><line x1={0} y1={-30} x2={0} y2={30} stroke="#bbb" strokeWidth={7} /></g>
    </g>
  );
};

export const Couch: React.FC<{ w?: number }> = ({ w = 360 }) => (
  <g>
    <rect x={-w / 2} y={-110} width={w} height={70} rx={20} fill="#6b6e78" stroke={INK} strokeWidth={6} />
    <rect x={-w / 2} y={-60} width={w} height={60} rx={14} fill="#5a5d66" stroke={INK} strokeWidth={6} />
    <rect x={-w / 2 - 30} y={-90} width={46} height={92} rx={16} fill="#6b6e78" stroke={INK} strokeWidth={6} />
    <rect x={w / 2 - 16} y={-90} width={46} height={92} rx={16} fill="#6b6e78" stroke={INK} strokeWidth={6} />
    <line x1={0} y1={-56} x2={0} y2={-4} stroke={INK} strokeWidth={4} />
  </g>
);

/** coffee cart, side view, ground at 0, centred. wob = wheel wobble angle */
export const CoffeeCart: React.FC<{ wob?: number; open?: boolean; f?: number; sign?: string }> = ({ wob = 0, open = true, f = 0, sign = "COFFEE" }) => (
  <g>
    <ellipse cx={0} cy={4} rx={220} ry={18} fill="#000" opacity={0.35} />
    <g transform={`translate(-130 -46) rotate(${wob})`}><circle r={46} fill="#2a2a2e" stroke="#ccc" strokeWidth={6} />{[0, 60, 120].map((d) => <line key={d} x1={-40} y1={0} x2={40} y2={0} stroke="#888" strokeWidth={3} transform={`rotate(${d + wob * 4})`} />)}</g>
    <g transform="translate(130 -46)"><circle r={46} fill="#2a2a2e" stroke="#ccc" strokeWidth={6} />{[0, 60, 120].map((d) => <line key={d} x1={-40} y1={0} x2={40} y2={0} stroke="#888" strokeWidth={3} transform={`rotate(${d})`} />)}</g>
    <rect x={-200} y={-260} width={400} height={190} rx={12} fill="#3b3d45" stroke={INK} strokeWidth={6} />
    <rect x={-200} y={-200} width={400} height={16} fill="#2a2b31" />
    <rect x={-180} y={-170} width={360} height={80} rx={6} fill="#2d2e35" />
    <text x={0} y={-112} textAnchor="middle" fontFamily={FONT} fontSize={48} letterSpacing={6} fill="#e8e1d2">{sign}</text>
    <rect x={-220} y={-276} width={440} height={20} rx={6} fill="#55575f" stroke={INK} strokeWidth={5} />
    <g transform="translate(-60 -276)"><Machine s={0.42} steam={open ? 1 : 0} f={f} /></g>
    {[60, 110, 160].map((x, i) => <g key={i} transform={`translate(${x} -276)`}><Mug s={0.6} paper /></g>)}
    {open && (
      <g>
        <line x1={0} y1={-276} x2={0} y2={-520} stroke="#9a9a9a" strokeWidth={8} />
        <path d="M-230 -470 Q0 -580 230 -470 Z" fill="#e9e6df" stroke={INK} strokeWidth={6} />
        {[-1, 0, 1].map((k) => <path key={k} d={`M${k * 120 - 40} -500 Q${k * 120} -560 ${k * 120 + 40} -500`} fill="#cfcbc2" />)}
      </g>
    )}
    <path d="M200 -200 L270 -230" stroke="#9a9a9a" strokeWidth={10} strokeLinecap="round" />
  </g>
);

export const Keys: React.FC<{ s?: number; rot?: number; glow?: number }> = ({ s = 1, rot = 0, glow = 0 }) => (
  <g transform={`scale(${s}) rotate(${rot})`}>
    {glow > 0 && <circle r={120} fill={GOLD} opacity={0.45 * glow} filter="url(#k-blur30)" />}
    <circle r={34} fill="none" stroke="#d8d8d8" strokeWidth={8} />
    {[[-20, 30, -20], [24, 26, 25]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
        <circle cx={0} cy={20} r={22} fill={i ? "#c9a35a" : "#cfd3d8"} stroke={INK} strokeWidth={4} />
        <circle cx={0} cy={20} r={7} fill="#222" />
        <path d="M-7 40 L-7 130 L4 130 L4 120 L14 120 L14 110 L4 110 L4 100 L12 100 L12 90 L4 90 L4 40 Z" fill={i ? "#c9a35a" : "#cfd3d8"} stroke={INK} strokeWidth={4} />
      </g>
    ))}
  </g>
);

export const CroissantBox: React.FC<{ s?: number; open?: number }> = ({ s = 1, open = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d={`M-170 -90 L-150 ${-90 - 60 * open} L190 ${-90 - 60 * open} L170 -90 Z`} fill="#c9bc9f" stroke={INK} strokeWidth={5} />
    <rect x={-170} y={-90} width={340} height={90} rx={6} fill="#e7dcc6" stroke={INK} strokeWidth={5} />
    {[-110, -30, 50, 120].map((x, i) => (
      <g key={i} transform={`translate(${x} -78) rotate(${i % 2 ? 8 : -6})`} opacity={open}>
        <path d="M-46 10 Q-30 -34 0 -36 Q30 -34 46 10 Q24 0 0 2 Q-24 0 -46 10 Z" fill="#d79a4a" stroke="#8a5a20" strokeWidth={4} />
        {[-20, 0, 20].map((d) => <path key={d} d={`M${d} -32 Q${d + 6} -14 ${d} 2`} stroke="#a8702e" strokeWidth={3} fill="none" />)}
      </g>
    ))}

  </g>
);

export const CoffeeCan: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <ellipse cx={0} cy={-200} rx={90} ry={24} fill="#5d7a4e" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-80 + (i % 3) * 50} y={-250 - Math.floor(i / 3) * 18} width={60} height={34} rx={3} fill={i % 2 ? "#93ad7d" : "#7c9a6a"} stroke="#4c6340" strokeWidth={2} transform={`rotate(${(i * 23) % 40 - 20} ${-50 + (i % 3) * 50} -240)`} />)}
    <path d="M-90 -200 L-90 0 Q0 24 90 0 L90 -200" fill="#b23b2e" stroke={INK} strokeWidth={5} />
    <rect x={-90} y={-150} width={180} height={70} fill="#e9e1cf" />
    <text x={0} y={-104} textAnchor="middle" fontFamily={FONT} fontSize={34} fill={INK}>COFFEE</text>
  </g>
);

export const PriceTag: React.FC<{ text: string; s?: number; rot?: number }> = ({ text, s = 1, rot = 0 }) => (
  <g transform={`scale(${s}) rotate(${rot})`}>
    <path d="M-220 -80 L170 -80 L240 0 L170 80 L-220 80 Z" fill="#f4efe2" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <circle cx={175} cy={0} r={16} fill="#1b1b1f" />
    <text x={-30} y={26} textAnchor="middle" fontFamily={FONT} fontSize={86} fill={RED}>{text}</text>
  </g>
);

/** wall clock without kit dependency on 1080 frames (h:m) */
export const Clock: React.FC<{ x: number; y: number; r?: number; h: number; m: number }> = ({ x, y, r = 70, h, m }) => {
  const ha = (h % 12) * 30 + m * 0.5, ma = m * 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#16161a" stroke="#e8e8e8" strokeWidth={r * 0.08} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-r * 0.8} x2={0} y2={-r * (i % 3 ? 0.88 : 0.7)} stroke="#e8e8e8" strokeWidth={i % 3 ? 3 : 6} transform={`rotate(${i * 30})`} />)}
      <line x1={0} y1={0} x2={0} y2={-r * 0.5} stroke="#fff" strokeWidth={r * 0.08} strokeLinecap="round" transform={`rotate(${ha})`} />
      <line x1={0} y1={0} x2={0} y2={-r * 0.76} stroke={GOLD} strokeWidth={r * 0.05} strokeLinecap="round" transform={`rotate(${ma})`} />
      <circle r={r * 0.07} fill="#fff" />
    </g>
  );
};

export const lerpN = lerp;
