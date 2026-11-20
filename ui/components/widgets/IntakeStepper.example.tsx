import { useState } from "react";
import { IntakeStepper } from "./Controls";

export const examples: Record<string, () => JSX.Element> = {
  "Water intake": () => {
    const [cups, setCups] = useState(3);
    return <div style={{ width: 320 }}><IntakeStepper title="Water intake" value={cups} max={8} onChange={setCups} /></div>;
  },
};
