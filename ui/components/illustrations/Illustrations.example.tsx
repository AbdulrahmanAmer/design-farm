import { Card } from "../primitives/Card";
import { CalendarIllustration, CollaborateIllustration, GiftIllustration, NotesIllustration } from "./Illustrations";

export const examples: Record<string, () => JSX.Element> = {
  "All four": () => (
    <>
      {[CalendarIllustration, NotesIllustration, CollaborateIllustration, GiftIllustration].map((Illustration, i) => (
        <div key={i} style={{ width: 200 }}><Card padding="md" radius="lg"><Illustration /></Card></div>
      ))}
    </>
  ),
};
