import { TextField } from "./Inputs";

export const examples: Record<string, () => JSX.Element> = {
  "Labelled": () => <div style={{ width: 260 }}><TextField label="Reply" placeholder="Hey team, just wanted to check in…" /></div>,
};
