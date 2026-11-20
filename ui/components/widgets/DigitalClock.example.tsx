import { DigitalClock } from "./Clocks";

export const examples: Record<string, () => JSX.Element> = {
  "With a battery meter": () => <div style={{ width: 320 }}><DigitalClock meter={{ value: 40, label: "Battery" }} /></div>,
};
