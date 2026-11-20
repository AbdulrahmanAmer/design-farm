import { VerticalMeter } from "./Meters";

export const examples: Record<string, () => JSX.Element> = {
  "Tones": () => (
    <>
      <VerticalMeter label="Week" value={44} tone="highlight" />
      <VerticalMeter label="Month" value={20} />
    </>
  ),
};
