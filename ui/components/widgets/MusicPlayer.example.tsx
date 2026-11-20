import { useState } from "react";
import { MusicPlayer, sampleWaveform } from "./Media";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => {
    const [bars] = useState(() => sampleWaveform(30));
    const [playing, setPlaying] = useState(false);
    return <div style={{ width: 320 }}><MusicPlayer title="music" bars={bars} progress={0.55} playing={playing} onToggle={() => setPlaying((p) => !p)} /></div>;
  },
};
