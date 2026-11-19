// V7 "When you're not practicing, / someone somewhere is.": slumped on a sofa at 11:52 PM, scrolling (blue), a ball under the
// coffee table. Behind him the window shows the street under the lamp where someone is juggling. The camera pushes into the
// window; on the flip the window frame passes the lens and we are in the street, settling exactly on vignette 1's frame 0.
import React from "react";
import { V, clamp, ease, lerp, lerpV } from "../../kit/core";
import { Hero, POSES, Pose, mixPose } from "../../kit/hero";
import { Glow } from "../../kit/fx";
import { BOLD, BOLD_GREY } from "../samehours/StyleFrames";
import { FLIP } from "./events";
import { BLUE, Football, INK, JJ, PhoneInHand, camT } from "./common";
import { StreetScene } from "./s1";

const GF = 1480, WC: V = [540, 790], WW = 360, WH = 560, F0: V = [540, 1150], ZC = 1920 / WH, PUSH0 = 63;
export const S7_END = 134; // local length of V7; StreetScene runs at t - S7_END

const camAt = (t: number) => {
  if (t < PUSH0) return { z: 1, f: F0 };
  const u = clamp((t - PUSH0) / (FLIP - PUSH0));
  return { z: Math.exp(Math.log(ZC) * ease.in(u) * 0.6 + Math.log(ZC) * u * 0.4), f: lerpV(F0, WC, ease.out(u)) };
};
const contentScale = (z: number) => (WW / 1080) * Math.pow(z, -0.4);

export const SofaScene: React.FC<{ t: number; Out?: React.FC<{ t: number }>; grey?: boolean }> = ({ t, Out = StreetScene, grey }) => {
  const st = t - S7_END;
  if (t >= FLIP) {
    const e76 = ZC * contentScale(ZC), E = lerp(e76, 1, ease.out(clamp((t - FLIP) / (118 - FLIP))));
    return <g transform={`translate(540 960) scale(${E}) translate(-540 -960)`}><Out t={st} /></g>;
  }
  const { z, f } = camAt(t), c = contentScale(z);
  // ---- the man on the sofa: scrolls, stretches, lets his head fall back
  const sitBase: Pose = { ...POSES.sit(106), hip: [14, -110], lean: -26, head: 30, hN: [40, 26], hF: [34, 34], elbow: 1 };
  const thumb = Math.max(0, Math.sin(t * 0.55)) * 4;
  let pose: Pose = { ...sitBase, hN: [40, 26 - thumb] };
  const stretch: Pose = { ...sitBase, lean: -20, head: -26, hN: [96, -96], hF: [-36, -112], elbow: 1 };
  const headBack: Pose = { ...sitBase, lean: -34, head: -40, hN: [46, 70], hF: [30, 60], elbow: 1 };
  if (t >= 30 && t < 40) pose = mixPose(pose, stretch, ease.inOut((t - 30) / 10));
  else if (t >= 40 && t < 46) pose = stretch;
  else if (t >= 46) pose = mixPose(stretch, headBack, ease.inOut((t - 46) / 10));
  const hx = 420, j = JJ(hx, GF, pose, false, 1);
  const phoneOn = t < 34 || t > 56;
  const pp: V = t < 34 ? [j.wN[0] + 4, j.wN[1] - 12] : t > 56 ? [j.wN[0] + 6, j.wN[1] - 4] : [j.wN[0], j.wN[1] - 10];
  const sec = (t / 30) * 6 + 18;
  return (
    <g transform={camT(z, f)}>
      {/* back wall + floor */}
      <rect x={-200} y={420} width={1480} height={GF - 420} fill="#0d0d11" />
      <rect x={-200} y={GF} width={1480} height={500} fill="#141418" /><rect x={-200} y={GF - 2} width={1480} height={4} fill="#2a2a30" />
      {/* the window: the street outside at its own (far) scale */}
      <clipPath id="sg-win"><rect x={WC[0] - WW / 2} y={WC[1] - WH / 2} width={WW} height={WH} /></clipPath>
      <g clipPath="url(#sg-win)">
        <rect x={WC[0] - WW / 2} y={WC[1] - WH / 2} width={WW} height={WH} fill="#000" />
        <g transform={`translate(${WC[0]} ${WC[1]}) scale(${c}) translate(-540 -960)`}><Out t={st} /></g>
        <rect x={WC[0] - WW / 2} y={WC[1] - WH / 2} width={WW} height={WH} fill="#9ab" opacity={0.06} />
        <path d={`M${WC[0] - WW / 2 + 30} ${WC[1] - WH / 2} L${WC[0] - WW / 2 + 90} ${WC[1] - WH / 2} L${WC[0] - WW / 2} ${WC[1] - WH / 2 + 120} L${WC[0] - WW / 2} ${WC[1] - WH / 2 + 60} Z`} fill="#fff" opacity={0.05} />
      </g>
      <path fillRule="evenodd" d={`M${WC[0] - WW / 2 - 26} ${WC[1] - WH / 2 - 26} h${WW + 52} v${WH + 52} h${-(WW + 52)} Z M${WC[0] - WW / 2} ${WC[1] - WH / 2} v${WH} h${WW} v${-WH} Z`} fill="#3a3a42" stroke={INK} strokeWidth={3} />
      <rect x={WC[0] - WW / 2 - 40} y={WC[1] + WH / 2 + 22} width={WW + 80} height={18} fill="#4a4a52" stroke={INK} strokeWidth={3} />
      {/* wall clock 11:52 */}
      <g transform="translate(905 760)">
        <circle r={62} fill="#16161a" stroke="#d8d8dc" strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-50} x2={0} y2={i % 3 ? -44 : -38} stroke="#d8d8dc" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30})`} />)}
        <line x1={0} y1={0} x2={0} y2={-30} stroke="#fff" strokeWidth={5} strokeLinecap="round" transform={`rotate(${11 * 30 + 52 * 0.5})`} />
        <line x1={0} y1={0} x2={0} y2={-46} stroke="#fff" strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${52 * 6})`} />
        <line x1={0} y1={8} x2={0} y2={-50} stroke="#ff4a3a" strokeWidth={1.8} transform={`rotate(${sec * 6})`} />
        <circle r={4} fill="#fff" />
      </g>
      {/* the sofa (front), the man, the coffee table with the ball under it */}
      <rect x={236} y={1222} width={604} height={84} rx={24} fill="#3e3e46" stroke={INK} strokeWidth={3} />
      <rect x={300} y={1250} width={236} height={130} rx={18} fill="#4a4a52" stroke={INK} strokeWidth={3} />
      <rect x={540} y={1250} width={236} height={130} rx={18} fill="#4a4a52" stroke={INK} strokeWidth={3} />
      <rect x={290} y={1374} width={496} height={46} rx={14} fill="#55555e" stroke={INK} strokeWidth={3} />
      <line x1={538} y1={1378} x2={538} y2={1418} stroke={INK} strokeWidth={3} />
      <rect x={290} y={1418} width={496} height={38} fill="#34343a" stroke={INK} strokeWidth={3} />
      {[250, 806].map((x) => <rect key={x} x={x - 14} y={1290} width={62} height={166} rx={22} fill="#44444c" stroke={INK} strokeWidth={3} />)}
      {[260, 820].map((x) => <rect key={x} x={x} y={1456} width={14} height={24} fill="#2a2a30" />)}
      <Hero x={hx} y={GF} s={1} look={grey ? BOLD_GREY : BOLD} pose={pose} shadow={0} />
      {phoneOn && <g><Glow at={[lerp(pp[0], j.head[0], 0.45), lerp(pp[1], j.head[1], 0.5)]} r={150} color={BLUE} a={0.5} /><PhoneInHand p={pp} s={1.3} rot={-40} /></g>}
      {!phoneOn && <PhoneInHand p={[470, 1366]} s={1.3} rot={80} />}
      <Football p={[760, GF - 24]} r={24} spin={18} />
      <rect x={600} y={1376} width={300} height={18} rx={4} fill="#3a3a42" stroke={INK} strokeWidth={3} />
      {[618, 870].map((x) => <rect key={x} x={x} y={1394} width={12} height={GF - 1394} fill="#2a2a30" stroke={INK} strokeWidth={2} />)}
      <rect x={-200} y={420} width={1480} height={1100} fill="#000" opacity={0.12} />
    </g>
  );
};
