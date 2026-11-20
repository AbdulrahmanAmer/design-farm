import { Icon } from "./Icon";
import { Badge } from "./Badge";

export const examples: Record<string, () => JSX.Element> = {
  "Tones and variants": () => (
    <>
      <Badge tone="danger">High</Badge>
      <Badge tone="success" variant="solid" size="md">Package design</Badge>
      <Badge tone="accent">Motion design</Badge>
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="success" variant="solid" size="xs">NEW</Badge>
    </>
  ),
  "With an icon": () => <Badge tone="warn" size="md"><Icon name="alert" size={14} strokeWidth={2} />Wi-Fi will drop</Badge>,
};
