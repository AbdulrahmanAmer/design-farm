import { useState } from "react";
import { TransportControls } from "./Media";

export const examples: Record<string, () => JSX.Element> = {
  "Play and pause": () => {
    const [playing, setPlaying] = useState(false);
    return <div style={{ width: 220 }}><TransportControls playing={playing} onToggle={() => setPlaying((p) => !p)} /></div>;
  },
};
