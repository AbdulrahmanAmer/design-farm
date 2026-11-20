import { useState } from "react";
import { CountdownCard } from "./Readouts";

export const examples: Record<string, () => JSX.Element> = {
  "Birthday left": () => {
    const [birthday] = useState(() => new Date(Date.now() + 98 * 86_400_000 + 2 * 3_600_000 + 15 * 60_000 + 30_000));
    return <div style={{ width: 320 }}><CountdownCard title="Birthday left" target={birthday} /></div>;
  },
};
