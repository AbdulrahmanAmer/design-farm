import { Card } from "../primitives/Card";
import { AnalogClock } from "./Clocks";

export const examples: Record<string, () => JSX.Element> = {
  "In a card": () => <Card padding="md" style={{ display: "grid", placeItems: "center" }}><AnalogClock size={200} /></Card>,
};
