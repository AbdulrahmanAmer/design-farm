import { StatCard } from "./Cards";

export const examples: Record<string, () => JSX.Element> = {
  "With a ring and an action": () => (
    <div style={{ width: 320 }}>
      <StatCard value={65} tone="danger" eyebrow="UX/UI design" title="Typography" caption="You marked 3/5" detail="2 assignments left" action={{ label: "Check" }} />
    </div>
  ),
};
