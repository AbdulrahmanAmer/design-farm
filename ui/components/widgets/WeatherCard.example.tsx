import { useState } from "react";
import { WeatherCard } from "./Readouts";

export const examples: Record<string, () => JSX.Element> = {
  "Fine, with a day strip": () => {
    const [day, setDay] = useState(24);
    return <div style={{ width: 320 }}><WeatherCard condition="fine" temperature={0} days={[21, 22, 23, 24, 25]} selectedDay={day} onSelectDay={setDay} /></div>;
  },
};
