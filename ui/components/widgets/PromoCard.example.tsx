import { GiftIllustration } from "../illustrations/Illustrations";
import { PromoCard } from "./Cards";

export const examples: Record<string, () => JSX.Element> = {
  "With an illustration and a call to action": () => (
    <div style={{ width: 320 }}>
      <PromoCard illustration={<GiftIllustration />} title="Go premium!" description="Gain access to a range of benefits designed to enhance your user experience" ctaLabel="Find out more" />
    </div>
  ),
};
