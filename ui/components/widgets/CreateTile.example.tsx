import { CreateTile } from "./Hero";

export const examples: Record<string, () => JSX.Element> = {
  "Square": () => <div style={{ width: 140, height: 140 }}><CreateTile label="Create board" /></div>,
  "Row": () => <div style={{ width: 280 }}><CreateTile layout="row" label="Add new assignment" /></div>,
};
