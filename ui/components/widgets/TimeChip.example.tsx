import { TimeChip } from "./Readouts";

export const examples: Record<string, () => JSX.Element> = {
  "Days and hours": () => (
    <>
      <TimeChip value={98} unit="d" digits={3} />
      <TimeChip value={2} unit="h" />
    </>
  ),
};
