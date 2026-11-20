import { useState } from "react";
import { agendaSlots, week } from "../../../studio/rebuilds/data";
import { CalendarCard } from "./Calendar";

export const examples: Record<string, () => JSX.Element> = {
  "Week and agenda": () => {
    const [day, setDay] = useState("2021-05-18");
    return <div style={{ width: 360 }}><CalendarCard monthLabel="May 2021" days={week} selected={day} onSelect={setDay} slots={agendaSlots} /></div>;
  },
};
