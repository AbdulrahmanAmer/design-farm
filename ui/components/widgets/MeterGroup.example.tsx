import { MeterGroup } from "./Meters";

export const examples: Record<string, () => JSX.Element> = {
  "Count down": () => (
    <div style={{ width: 320 }}>
      <MeterGroup title="Count down" meters={[{ label: "Today", value: 9 }, { label: "Week", value: 44, tone: "highlight" }, { label: "Month", value: 20 }, { label: "Year", value: 26, tone: "highlight" }]} />
    </div>
  ),
};
