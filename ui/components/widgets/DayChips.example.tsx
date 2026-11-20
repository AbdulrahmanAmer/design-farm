import { useState } from "react";
import { DayChips } from "./Readouts";

export const examples: Record<string, () => JSX.Element> = {
  "Selectable days": () => {
    const [chip, setChip] = useState(24);
    return <DayChips days={[21, 22, 23, 24, 25]} selected={chip} onSelect={setChip} />;
  },
};
