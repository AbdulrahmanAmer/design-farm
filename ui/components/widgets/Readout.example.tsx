import { Readout } from "./Status";

export const examples: Record<string, () => JSX.Element> = {
  "Down and up": () => (
    <>
      <Readout label="Down" icon="arrowDown" value="5.8" unit="MB/s" />
      <Readout label="Up" icon="arrowUp" value="0.6" unit="MB/s" />
    </>
  ),
};
