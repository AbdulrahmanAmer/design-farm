import { useState } from "react";
import { KnobSwitch } from "./Controls";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => {
    const [on, setOn] = useState(true);
    return <div style={{ width: 280 }}><KnobSwitch checked={on} onChange={setOn}>luck...</KnobSwitch></div>;
  },
};
