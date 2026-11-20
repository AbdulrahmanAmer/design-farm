import { MeetingCard } from "./Cards";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => (
    <div style={{ width: 320 }}>
      <MeetingCard title="Board meeting" when="March 24 at 4:00 PM" description="Meeting with John Smith, 4th floor, room 159" />
    </div>
  ),
};
