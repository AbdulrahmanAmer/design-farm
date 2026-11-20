import { ProgressBar } from "./Progress";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => <div style={{ width: 160 }}><ProgressBar value={90} label="Demo" /></div>,
};
