// Remotion entry for the deck's stills. Screen is the film's own screen-only WebClip given a one-moment spec, so frame 0
// is the screen at (scene, beat). Fetch is the film's FastfetchStill. @video is the Video repo's src/ (render.mjs).
// Each stills/surfaces/<Name>.tsx is a surface the film never drew, redrawn from UmmItOS's own code: it exports `base`, the
// film moment it sits on, and a default component drawn over it. Its composition id is <Name>.
import React from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { FastfetchStill, WebClip } from "@video/film/Film";

type P = { scene: string; beat: number };
const Screen: React.FC<P> = ({ scene, beat }) => <WebClip spec={{ runs: [[scene, beat, beat, 0.1]], fade: 0, endHold: 0 }} />;

type Surface = { default: React.FC; base: [string, number] };
declare const require: { context: (dir: string, deep: boolean, re: RegExp) => { keys: () => string[]; (k: string): Surface } };
const ctx = require.context("./surfaces", false, /^\.\/[A-Z]\w*\.tsx$/);
const surfaces = ctx.keys().map((k) => ({ id: k.slice(2, -4), mod: ctx(k) }));

registerRoot(() => (
  <>
    <Composition id="Screen" component={Screen} defaultProps={{ scene: "fetch", beat: 7.9 }} fps={60} width={1680} height={1050} durationInFrames={1} />
    <Composition id="Fetch" component={FastfetchStill} fps={60} width={1680} height={1050} durationInFrames={1} />
    {surfaces.map(({ id, mod }) => {
      const Over = mod.default, [scene, beat] = mod.base;
      const C: React.FC = () => (<AbsoluteFill><Screen scene={scene} beat={beat} /><AbsoluteFill><Over /></AbsoluteFill></AbsoluteFill>);
      return <Composition key={id} id={id} component={C} fps={60} width={1680} height={1050} durationInFrames={1} />;
    })}
  </>
));
