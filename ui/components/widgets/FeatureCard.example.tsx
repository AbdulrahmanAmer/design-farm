import { CalendarIllustration } from "../illustrations/Illustrations";
import { FeatureCard } from "./Hero";

export const examples: Record<string, () => JSX.Element> = {
  "With an illustration": () => <FeatureCard illustration={<CalendarIllustration />} title="Stay organized" description="A clear structure for your notes" />,
};
