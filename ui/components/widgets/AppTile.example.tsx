import { AppTile } from "./Controls";

export const examples: Record<string, () => JSX.Element> = {
  "Filled": () => (
    <>
      <div style={{ width: 76 }}><AppTile icon="camera" label="Camera" filled /></div>
      <div style={{ width: 76 }}><AppTile icon="fan" label="Fan" filled /></div>
    </>
  ),
};
