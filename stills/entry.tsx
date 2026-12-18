// Remotion entry for the deck's stills. Screen is the film's own screen-only WebClip given a one-moment spec, so frame 0
// is the screen at (scene, beat). Fetch is the film's FastfetchStill. @video is the Video repo's src/ (render.mjs).
import React from "react";
import { Composition, registerRoot } from "remotion";
import { FastfetchStill, WebClip } from "@video/film/Film";

type P = { scene: string; beat: number };
const Screen: React.FC<P> = ({ scene, beat }) => <WebClip spec={{ runs: [[scene, beat, beat, 0.1]], fade: 0, endHold: 0 }} />;

registerRoot(() => (
  <>
    <Composition id="Screen" component={Screen} defaultProps={{ scene: "fetch", beat: 7.9 }} fps={60} width={1680} height={1050} durationInFrames={1} />
    <Composition id="Fetch" component={FastfetchStill} fps={60} width={1680} height={1050} durationInFrames={1} />
  </>
));
