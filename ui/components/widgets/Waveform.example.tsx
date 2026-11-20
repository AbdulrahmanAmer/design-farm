import { useState } from "react";
import { sampleWaveform, Waveform } from "./Media";

export const examples: Record<string, () => JSX.Element> = {
  "Partly played": () => {
    const [bars] = useState(() => sampleWaveform(30));
    return <div style={{ width: 150 }}><Waveform bars={bars} progress={0.55} /></div>;
  },
};
