import { useState } from "react";
import { week } from "../../../studio/rebuilds/data";
import { WeekStrip } from "./Calendar";

export const examples: Record<string, () => JSX.Element> = {
  "Selectable days": () => {
    const [day, setDay] = useState("2021-05-18");
    return <div style={{ width: 300 }}><WeekStrip days={week} selected={day} onSelect={setDay} /></div>;
  },
};
