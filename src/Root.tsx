import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { AnalogShort, ANALOG_FRAMES } from "./videos/analog/Analog";
import { CharacterSheet, SHEET_W, SHEET_H } from "./series/CharacterSheet";
import { Ep001Short, EP001_FRAMES } from "./videos/ep001/Ep001";
import { MiloOptions, OPT_W, OPT_H } from "./series/MiloOptions";
import { Ep002Short, EP002_FRAMES } from "./videos/ep002/Ep002";
import { Ep003Short, EP003_FRAMES } from "./videos/ep003/Ep003";
import { FlatCharacterSheet, FLAT_SHEET_W, FLAT_SHEET_H } from "./flat/FlatCharacterSheet";
import { Ep005Short, EP005_FRAMES } from "./episodes/ep005-einstein-failed-math/Ep005";
import { Ep005Thumb } from "./episodes/ep005-einstein-failed-math/Thumb";
import { ArrowTest, ARROW_FRAMES } from "./tests/arrow/ArrowTest";
import { ThermoSheet, THERMO_SHEET_W, THERMO_SHEET_H } from "./flat/ThermoSheet";
import { ThermoScenes, THERMO_SCENES } from "./episodes/ep007-thermopylae/Scenes";
import { Ep007Short, EP007_FRAMES } from "./episodes/ep007-thermopylae/Ep007";
import { Ep007Thumb } from "./episodes/ep007-thermopylae/Thumb";
import { StickTest, STICK_FRAMES } from "./tests/stick/StickTest";
import { TruckTest, TRUCK_FRAMES } from "./tests/truck/TruckTest";
import { TwoLivesScenes, TWO_LIVES_SCENES } from "./series2/Scenes";
import { KitSheet, KIT_SHEET_PAGES } from "./kit/demo/KitSheet";
import { KitShowcase, SHOWCASE_FRAMES } from "./kit/demo/KitShowcase";
import { UpgradeBoard, UPGRADE_KEYS } from "./episodes/upgrade/Board";
import { UpgradeFilm, UPGRADE_FRAMES } from "./episodes/upgrade/Film";
import { ScrollerSheet } from "./episodes/hit100/ScrollerSheet";
import { NextStepFilm, NEXTSTEP_FRAMES } from "./episodes/nextstep/Film";
import { TruthsStyle, TRUTHS_STYLE_FRAMES } from "./episodes/truths/StyleFrames";
import { TruthsFilm, TRUTHS_FRAMES } from "./episodes/truths/Film";
import { TruthsThumb } from "./episodes/truths/Thumb";
import { SameHoursStyle, SAMEHOURS_STYLE_FRAMES } from "./episodes/samehours/StyleFrames";
import { SameHoursFilm, SAMEHOURS_FRAMES } from "./episodes/samehours/Film";
import { SameHoursThumb, SAMEHOURS_THUMBS } from "./episodes/samehours/Thumb";
import { BeatStyle, BEAT_STYLE_FRAMES } from "./episodes/beatyesterday/StyleFrames";
import { BeatHook, HOOK_OPTS } from "./episodes/beatyesterday/HookOptions";
import { TomorrowStyle, TOMORROW_STYLE_FRAMES } from "./episodes/tomorrow/StyleFrames";
import { TomorrowObjects, TOMORROW_OBJ_FRAMES } from "./episodes/tomorrow/ObjectFrames";
import { TomorrowMinimal, TOMORROW_MIN_FRAMES } from "./episodes/tomorrow/MinimalFrames";
import { TomorrowV7, TOMORROW_V7_FRAMES } from "./episodes/tomorrow/V7Frames";
import { LaughFrames, LAUGH_FRAMES } from "./episodes/laugh/Frames";
import { LaughFilm, LAUGH_FILM_FRAMES } from "./episodes/laugh/Film";
import { LaughThumb, LAUGH_THUMBS } from "./episodes/laugh/Thumb";
import { LookTestBW, LookTestMuted, LOOK_TEST_FRAMES } from "./episodes/look/BedroomTest";
import { ProveFrames, PROVE_FRAMES } from "./episodes/prove/Frames";
import { ProveV4Frames, PROVE4_FRAMES } from "./episodes/prove/V4Frames";
import { ProveV5Frames, PROVE5_FRAMES } from "./episodes/prove/V5Frames";
import { ProveV6Frames, PROVE6_FRAMES } from "./episodes/prove/V6Frames";
import { ProveFilm, PROVE_FILM_FRAMES } from "./episodes/prove/Film";
import { ProveThumb, PROVE_THUMBS } from "./episodes/prove/Thumb";
import { TrustFrames, TRUST_FRAMES } from "./episodes/trust/Frames";
import { TrustV4Frames, TRUST4_FRAMES } from "./episodes/trust/V4Frames";
import { TrustFilm, TRUST_FILM_FRAMES } from "./episodes/trust/Film";
import { TrustThumb, TRUST_THUMBS } from "./episodes/trust/Thumb";
import { QuietlyFrames, QUIETLY_FRAMES } from "./episodes/quietly/Frames";
import { ActingSheet } from "./kit/demo/ActingSheet";
import { DoneFrames, DONE_FRAMES } from "./episodes/done/Frames";
import { DoneFilm, DONE_FILM_FRAMES } from "./episodes/done/Film";
import { DoneThumb, DONE_THUMBS } from "./episodes/done/Thumb";
import { SmartFilm, SMART_FRAMES } from "./episodes/smart/Film";
import { SmartThumb, SMART_THUMBS } from "./episodes/smart/Thumb";
import { PressureFrames, PRESSURE_FRAMES } from "./episodes/pressure/Frames";
import { Pressure2Frames, PRESSURE2_FRAMES } from "./episodes/pressure/Frames2";
import { Pressure3Frames, PRESSURE3_FRAMES } from "./episodes/pressure/Frames3";
import { PressureFilm, PRESSURE_FILM_FRAMES } from "./episodes/pressure/Film";
import { IdeaTest, IDEA_TEST_FRAMES } from "./episodes/idea/Test";
import { IdeaFilm, IdeaThumb, IDEA_FILM_FRAMES } from "./episodes/idea/Film";
import { SoGoodFilm, SoGoodThumb, SOGOOD_FILM_FRAMES } from "./episodes/sogood/Film";
import { SoGoodRise, SOGOOD_RISE_FRAMES } from "./episodes/sogood/Film2";
import { SoGoodV3, SOGOOD_V3_FRAMES, SoGoodPart, partLen } from "./episodes/sogood/Film3";
import { SoGoodThumb1, SoGoodThumb2, SoGoodThumb3 } from "./episodes/sogood/thumbs";
import { Days2Film, DAYS2_FRAMES, Days2Part, days2PartLen } from "./episodes/days2/Film";
import { Days2Thumb } from "./episodes/days2/Thumb";
import { SilenceFilm, SilenceTest, SILENCE_FRAMES, SilencePart, silPartLen } from "./episodes/silence/Film";
import { SilenceThumb, SilenceThumbB, SilenceThumbC } from "./episodes/silence/Thumb";
import { DoubtersFilm, DoubtersTest, DoubtersPart, DOUBTERS_FRAMES, dbPartLen } from "./episodes/doubters/Film";
import { SCENES as DB_SC } from "./episodes/doubters/common";
import { DoubtersThumb } from "./episodes/doubters/Thumb";
import { ExpertFilm, ExpertTest, ExpertPart, EXPERT_FRAMES, exPartLen } from "./episodes/expert/Film";
import { SCENES as EX_SC } from "./episodes/expert/common";
import { ExpertThumb } from "./episodes/expert/Thumb";
import { GapFilm, GapPart, GAP_FRAMES, GAP_PARTS } from "./episodes/gap/Film";
import { GapThumb } from "./episodes/gap/Thumb";
import { LiftFilm, LIFT_FRAMES } from "./episodes/lift/Film";
import { LiftThumb } from "./episodes/lift/Thumb";
import { IceFilm, ICE_FRAMES } from "./episodes/ice/Film";
import { IceThumb } from "./episodes/ice/Thumb";
import { LeapFilm, LEAP_FRAMES } from "./episodes/leap/Film";
import { LeapThumb } from "./episodes/leap/Thumb";
import { HitsEngineTest } from "./episodes/hits/EngineTest";
import { CarryFilm, CARRY_FRAMES } from "./episodes/carry/Film";
import { CarryThumb } from "./episodes/carry/Thumb";
import { HitsFilm, HITS_FRAMES } from "./episodes/hits/Film";
import { HitsThumb } from "./episodes/hits/Thumb";
import { HitsSeaTest } from "./episodes/hits/sets/SeaTest";
import { HitsVillageTest } from "./episodes/hits/sets/VillageTest";
import { HitsCliffTest } from "./episodes/hits/sets/CliffTest";
import { EdgeSetTest } from "./episodes/edge/SetTest";
import { EdgeFigTest } from "./episodes/edge/FigTest";
import { EdgeFilm, EDGE_FRAMES } from "./episodes/edge/Film";
import { EdgeThumb } from "./episodes/edge/Thumb";
import { LatteTest } from "./episodes/cafe/LatteTest";
import { CafeFilm, CAFE_FRAMES } from "./episodes/cafe/Film";
import { CafeThumb } from "./episodes/cafe/Thumb";
import { SCENES as SIL_SC } from "./episodes/silence/common";
import { SceneTest } from "./episodes/days2/Test";
import { SCENES as D2_SCENES } from "./episodes/days2/common";
import { DaysFilm, DaysThumb, DAYS_FILM_FRAMES } from "./episodes/days/Film";
import { UsaFrames, USA_FRAMES } from "./episodes/usa/Frames";
import { PaydayBoard, PAYDAY_KEYS } from "./episodes/payday/Board";
import { PaydayFilm, PAYDAY_FRAMES } from "./episodes/payday/Film";
import { Ep003Thumb } from "./videos/ep003/Thumb";
import { Ep002Thumb, THUMB_W, THUMB_H } from "./videos/ep002/Thumb";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="CharacterSheet" component={CharacterSheet} durationInFrames={1} fps={30} width={SHEET_W} height={SHEET_H} />
      <Composition id="MiloOptions" component={MiloOptions} durationInFrames={1} fps={30} width={OPT_W} height={OPT_H} />
      <Composition id="FlatCharacterSheet" component={FlatCharacterSheet} durationInFrames={1} fps={30} width={FLAT_SHEET_W} height={FLAT_SHEET_H} />
      <Composition id="Ep005Einstein" component={Ep005Short} durationInFrames={EP005_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Ep005Thumb" component={Ep005Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="ArrowTest" component={ArrowTest} defaultProps={{ outcome: "glance" as const }} durationInFrames={ARROW_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ThermoSheet" component={ThermoSheet} durationInFrames={1} fps={30} width={THERMO_SHEET_W} height={THERMO_SHEET_H} />
      <Composition id="ThermoScenes" component={ThermoScenes} durationInFrames={THERMO_SCENES} fps={30} width={1080} height={1920} />
      <Composition id="Ep007Thermopylae" component={Ep007Short} durationInFrames={EP007_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Ep007Thumb" component={Ep007Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="KitSheet" component={KitSheet} durationInFrames={KIT_SHEET_PAGES} fps={30} width={1080} height={1920} />
      <Composition id="KitShowcase" component={KitShowcase} durationInFrames={SHOWCASE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="UpgradeBoard" component={UpgradeBoard} durationInFrames={UPGRADE_KEYS} fps={30} width={1080} height={1920} />
      <Composition id="UpgradeFilm" component={UpgradeFilm} durationInFrames={UPGRADE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ScrollerSheet" component={ScrollerSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="NextStepFilm" component={NextStepFilm} durationInFrames={NEXTSTEP_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TruthsStyle" component={TruthsStyle} durationInFrames={TRUTHS_STYLE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TruthsFilm" component={TruthsFilm} durationInFrames={TRUTHS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SameHoursStyle" component={SameHoursStyle} durationInFrames={SAMEHOURS_STYLE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SameHoursFilm" component={SameHoursFilm} durationInFrames={SAMEHOURS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SameHoursThumb" component={SameHoursThumb} durationInFrames={SAMEHOURS_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="UsaFrames" component={UsaFrames} durationInFrames={USA_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TrustV4Frames" component={TrustV4Frames} durationInFrames={TRUST4_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TrustFilm" component={TrustFilm} durationInFrames={TRUST_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TrustThumb" component={TrustThumb} durationInFrames={TRUST_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="QuietlyFrames" component={QuietlyFrames} durationInFrames={QUIETLY_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ActingSheet" component={ActingSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="DoneFrames" component={DoneFrames} durationInFrames={DONE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="DoneFilm" component={DoneFilm} durationInFrames={DONE_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="DoneThumb" component={DoneThumb} durationInFrames={DONE_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="SmartFilm" component={SmartFilm} durationInFrames={SMART_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SmartThumb" component={SmartThumb} durationInFrames={SMART_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="PressureFrames" component={PressureFrames} durationInFrames={PRESSURE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Pressure2Frames" component={Pressure2Frames} durationInFrames={PRESSURE2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Pressure3Frames" component={Pressure3Frames} durationInFrames={PRESSURE3_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="PressureFilm" component={PressureFilm} durationInFrames={PRESSURE_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="IdeaTest" component={IdeaTest} durationInFrames={IDEA_TEST_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="IdeaFilm" component={IdeaFilm} durationInFrames={IDEA_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="IdeaThumb" component={IdeaThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodFilm" component={SoGoodFilm} durationInFrames={SOGOOD_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodThumb" component={SoGoodThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodRise" component={SoGoodRise} durationInFrames={SOGOOD_RISE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodV3" component={SoGoodV3} durationInFrames={SOGOOD_V3_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodPart1" component={SoGoodPart} defaultProps={{ part: 0 }} durationInFrames={partLen(0)} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodPart2" component={SoGoodPart} defaultProps={{ part: 1 }} durationInFrames={partLen(1)} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodPart3" component={SoGoodPart} defaultProps={{ part: 2 }} durationInFrames={partLen(2)} fps={30} width={1080} height={1920} />
      <Composition id="Days2Part1" component={Days2Part} defaultProps={{ part: 0 }} durationInFrames={days2PartLen(0)} fps={30} width={1080} height={1920} />
      <Composition id="Days2Part2" component={Days2Part} defaultProps={{ part: 1 }} durationInFrames={days2PartLen(1)} fps={30} width={1080} height={1920} />
      <Composition id="Days2Part3" component={Days2Part} defaultProps={{ part: 2 }} durationInFrames={days2PartLen(2)} fps={30} width={1080} height={1920} />
      <Composition id="Days2Thumb" component={Days2Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SilencePart1" component={SilencePart} defaultProps={{ part: 0 }} durationInFrames={silPartLen(0)} fps={30} width={1080} height={1920} />
      <Composition id="SilencePart2" component={SilencePart} defaultProps={{ part: 1 }} durationInFrames={silPartLen(1)} fps={30} width={1080} height={1920} />
      <Composition id="SilencePart3" component={SilencePart} defaultProps={{ part: 2 }} durationInFrames={silPartLen(2)} fps={30} width={1080} height={1920} />
      <Composition id="SilenceThumb" component={SilenceThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SilenceThumbB" component={SilenceThumbB} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SilenceThumbC" component={SilenceThumbC} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="DoubtersThumb" component={DoubtersThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="GapThumb" component={GapThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="LiftThumb" component={LiftThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="CafeFilm" component={CafeFilm} durationInFrames={CAFE_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="CafeThumb" component={CafeThumb} durationInFrames={1} fps={30} width={1280} height={720} />
      <Composition id="LatteTest" component={LatteTest} durationInFrames={4} fps={30} width={1920} height={1080} />
      <Composition id="LiftFilm" component={LiftFilm} durationInFrames={LIFT_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="IceThumb" component={IceThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="IceFilm" component={IceFilm} durationInFrames={ICE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="HitsSeaTest" component={HitsSeaTest} durationInFrames={900} fps={30} width={1080} height={1920} />
      <Composition id="HitsVillageTest" component={HitsVillageTest} durationInFrames={900} fps={30} width={1080} height={1920} />
      <Composition id="HitsCliffTest" component={HitsCliffTest} durationInFrames={900} fps={30} width={1080} height={1920} />
      <Composition id="EdgeSetTest" component={EdgeSetTest} durationInFrames={900} fps={30} width={1080} height={1920} />
      <Composition id="EdgeFigTest" component={EdgeFigTest} durationInFrames={900} fps={30} width={1080} height={1920} />
      <Composition id="EdgeThumb" component={EdgeThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="EdgeFilm" component={EdgeFilm} durationInFrames={EDGE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="HitsThumb" component={HitsThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HitsFilm" component={HitsFilm} durationInFrames={HITS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="CarryThumb" component={CarryThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="CarryFilm" component={CarryFilm} durationInFrames={CARRY_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="HitsEngineTest" component={HitsEngineTest} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="LeapThumb" component={LeapThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="LeapFilm" component={LeapFilm} durationInFrames={LEAP_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="GapFilm" component={GapFilm} durationInFrames={GAP_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="GapPart1" component={GapPart} defaultProps={{ part: 0 }} durationInFrames={GAP_PARTS[0][1] - GAP_PARTS[0][0]} fps={30} width={1080} height={1920} />
      <Composition id="GapPart2" component={GapPart} defaultProps={{ part: 1 }} durationInFrames={GAP_PARTS[1][1] - GAP_PARTS[1][0]} fps={30} width={1080} height={1920} />
      <Composition id="GapPart3" component={GapPart} defaultProps={{ part: 2 }} durationInFrames={GAP_PARTS[2][1] - GAP_PARTS[2][0]} fps={30} width={1080} height={1920} />
      <Composition id="ExpertThumb" component={ExpertThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="ExpertFilm" component={ExpertFilm} durationInFrames={EXPERT_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="EX1" component={ExpertTest} defaultProps={{ k: 0 }} durationInFrames={EX_SC[0].len} fps={30} width={1080} height={1920} />
      <Composition id="EX2" component={ExpertTest} defaultProps={{ k: 1 }} durationInFrames={EX_SC[1].len} fps={30} width={1080} height={1920} />
      <Composition id="EX3" component={ExpertTest} defaultProps={{ k: 2 }} durationInFrames={EX_SC[2].len} fps={30} width={1080} height={1920} />
      <Composition id="ExpertPart1" component={ExpertPart} defaultProps={{ part: 0 }} durationInFrames={exPartLen(0)} fps={30} width={1080} height={1920} />
      <Composition id="ExpertPart2" component={ExpertPart} defaultProps={{ part: 1 }} durationInFrames={exPartLen(1)} fps={30} width={1080} height={1920} />
      <Composition id="ExpertPart3" component={ExpertPart} defaultProps={{ part: 2 }} durationInFrames={exPartLen(2)} fps={30} width={1080} height={1920} />
      <Composition id="DoubtersFilm" component={DoubtersFilm} durationInFrames={DOUBTERS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="DB1" component={DoubtersTest} defaultProps={{ k: 0 }} durationInFrames={DB_SC[0].len} fps={30} width={1080} height={1920} />
      <Composition id="DB2" component={DoubtersTest} defaultProps={{ k: 1 }} durationInFrames={DB_SC[1].len} fps={30} width={1080} height={1920} />
      <Composition id="DB3" component={DoubtersTest} defaultProps={{ k: 2 }} durationInFrames={DB_SC[2].len} fps={30} width={1080} height={1920} />
      <Composition id="DB4" component={DoubtersTest} defaultProps={{ k: 3 }} durationInFrames={DB_SC[3].len} fps={30} width={1080} height={1920} />
      <Composition id="DoubtersPart1" component={DoubtersPart} defaultProps={{ part: 0 }} durationInFrames={dbPartLen(0)} fps={30} width={1080} height={1920} />
      <Composition id="DoubtersPart2" component={DoubtersPart} defaultProps={{ part: 1 }} durationInFrames={dbPartLen(1)} fps={30} width={1080} height={1920} />
      <Composition id="DoubtersPart3" component={DoubtersPart} defaultProps={{ part: 2 }} durationInFrames={dbPartLen(2)} fps={30} width={1080} height={1920} />
      <Composition id="SilenceFilm" component={SilenceFilm} durationInFrames={SILENCE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="SIL1" component={SilenceTest} defaultProps={{ k: 0 }} durationInFrames={SIL_SC[0].len} fps={30} width={1080} height={1920} />
      <Composition id="SIL2" component={SilenceTest} defaultProps={{ k: 1 }} durationInFrames={SIL_SC[1].len} fps={30} width={1080} height={1920} />
      <Composition id="SIL3" component={SilenceTest} defaultProps={{ k: 2 }} durationInFrames={SIL_SC[2].len} fps={30} width={1080} height={1920} />
      <Composition id="SIL4" component={SilenceTest} defaultProps={{ k: 3 }} durationInFrames={SIL_SC[3].len} fps={30} width={1080} height={1920} />
      <Composition id="Days2Film" component={Days2Film} durationInFrames={DAYS2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="D2S1" component={SceneTest} defaultProps={{ k: 0 }} durationInFrames={D2_SCENES[0].len} fps={30} width={1080} height={1920} />
      <Composition id="D2S2" component={SceneTest} defaultProps={{ k: 1 }} durationInFrames={D2_SCENES[1].len} fps={30} width={1080} height={1920} />
      <Composition id="D2S3" component={SceneTest} defaultProps={{ k: 2 }} durationInFrames={D2_SCENES[2].len} fps={30} width={1080} height={1920} />
      <Composition id="D2S4" component={SceneTest} defaultProps={{ k: 3 }} durationInFrames={D2_SCENES[3].len} fps={30} width={1080} height={1920} />
      <Composition id="D2S5" component={SceneTest} defaultProps={{ k: 4 }} durationInFrames={D2_SCENES[4].len} fps={30} width={1080} height={1920} />
      <Composition id="D2S6" component={SceneTest} defaultProps={{ k: 5 }} durationInFrames={D2_SCENES[5].len} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodThumb1" component={SoGoodThumb1} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodThumb2" component={SoGoodThumb2} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="SoGoodThumb3" component={SoGoodThumb3} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="DaysFilm" component={DaysFilm} durationInFrames={DAYS_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="DaysThumb" component={DaysThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="TrustFrames" component={TrustFrames} durationInFrames={TRUST_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ProveThumb" component={ProveThumb} durationInFrames={PROVE_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="ProveFilm" component={ProveFilm} durationInFrames={PROVE_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ProveV6Frames" component={ProveV6Frames} durationInFrames={PROVE6_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ProveV5Frames" component={ProveV5Frames} durationInFrames={PROVE5_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ProveV4Frames" component={ProveV4Frames} durationInFrames={PROVE4_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="ProveFrames" component={ProveFrames} durationInFrames={PROVE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="LookTestBW" component={LookTestBW} durationInFrames={LOOK_TEST_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="LookTestMuted" component={LookTestMuted} durationInFrames={LOOK_TEST_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="LaughThumb" component={LaughThumb} durationInFrames={LAUGH_THUMBS} fps={30} width={1080} height={1920} />
      <Composition id="LaughFilm" component={LaughFilm} durationInFrames={LAUGH_FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="LaughFrames" component={LaughFrames} durationInFrames={LAUGH_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TomorrowV7" component={TomorrowV7} durationInFrames={TOMORROW_V7_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TomorrowMinimal" component={TomorrowMinimal} durationInFrames={TOMORROW_MIN_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TomorrowObjects" component={TomorrowObjects} durationInFrames={TOMORROW_OBJ_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TomorrowStyle" component={TomorrowStyle} durationInFrames={TOMORROW_STYLE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="BeatHook" component={BeatHook} durationInFrames={HOOK_OPTS} fps={30} width={1080} height={1920} />
      <Composition id="BeatStyle" component={BeatStyle} durationInFrames={BEAT_STYLE_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TruthsThumb" component={TruthsThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="PaydayBoard" component={PaydayBoard} durationInFrames={PAYDAY_KEYS} fps={30} width={1080} height={1920} />
      <Composition id="PaydayFilm" component={PaydayFilm} durationInFrames={PAYDAY_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="StickTest" component={StickTest} durationInFrames={STICK_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TruckTest" component={TruckTest} durationInFrames={TRUCK_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="TwoLivesScenes" component={TwoLivesScenes} durationInFrames={TWO_LIVES_SCENES} fps={30} width={1080} height={1920} />
      <Composition id="Ep003Thumb" component={Ep003Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="Ep003" component={Ep003Short} durationInFrames={EP003_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Ep002" component={Ep002Short} durationInFrames={EP002_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Ep002Thumb" component={Ep002Thumb} durationInFrames={1} fps={30} width={THUMB_W} height={THUMB_H} />
      <Composition id="Ep001" component={Ep001Short} durationInFrames={EP001_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="AnalogShort" component={AnalogShort} durationInFrames={ANALOG_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    </>
  );
};
