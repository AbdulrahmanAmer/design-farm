import { MetaItem } from "./Inputs";

export const examples: Record<string, () => JSX.Element> = {
  "Icon and text": () => (
    <>
      <MetaItem icon="calendarDays">Sat, 10 May</MetaItem>
      <MetaItem icon="clock">11 AM - 11:45 AM</MetaItem>
    </>
  ),
};
