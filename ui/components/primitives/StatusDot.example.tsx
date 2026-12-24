import { StatusDot } from "./Badge";

export const examples: Record<string, () => JSX.Element> = {
  "Tones": () => (
    <>
      <StatusDot tone="online" />
      <StatusDot tone="attention" />
      <StatusDot tone="accent" />
      <StatusDot tone="danger" />
    </>
  ),
  "Ring and label": () => <StatusDot tone="online" ring="halo" label="Online" />,
};
