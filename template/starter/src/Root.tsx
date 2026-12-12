import React from "react";
import { Composition } from "remotion";
import { HatTown } from "./hat/HatTown";
import reel from "../reel.json"; // the one place that sets id, fps, length and size (the scripts read it too)
export const Root: React.FC = () => (
  <Composition id={reel.id} component={HatTown} durationInFrames={reel.frames} fps={reel.fps} width={reel.width} height={reel.height} />
);
