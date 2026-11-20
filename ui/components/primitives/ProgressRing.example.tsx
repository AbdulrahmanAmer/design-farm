import { ProgressRing } from "./Progress";

export const examples: Record<string, () => JSX.Element> = {
  "Tones and size": () => (
    <>
      <ProgressRing value={90} tone="success" label="Demo" />
      <ProgressRing value={65} tone="danger" label="Demo" />
      <ProgressRing value={40} tone="accent" size={44} label="Demo" />
    </>
  ),
};
