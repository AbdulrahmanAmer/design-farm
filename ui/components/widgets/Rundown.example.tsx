import { Card } from "../primitives/Card";
import { Rundown, type RundownEntry } from "./Rundown";

const day: RundownEntry[] = [
  { id: "standup", when: "08:30", title: "Stand-up", detail: "Three people, fifteen minutes", trailing: "15 min" },
  { id: "firmware", when: "09:00", title: "Read the router firmware notes", detail: "V100R019C105B629, released on Monday", trailing: "40 min" },
  { id: "review", when: "10:30", title: "Design review: the farm home", detail: "The ledger direction at 1280 and 390 wide", trailing: "45 min" },
  { id: "lunch", when: "12:00", title: "Lunch", trailing: "45 min" },
  { id: "harvest", when: "13:30", title: "Harvest reference 017, measure its palette and write the notes", trailing: "1 h 30" },
  { id: "handover", when: "16:00", title: "Write the hand-over", detail: "What is done, what is not, what is unproven", trailing: "30 min" },
];

const night: RundownEntry[] = [
  { id: "backup", when: "23:10", title: "Back up the photo library", detail: "214 GB to the second disk", trailing: "42 min" },
  { id: "router", when: "23:52", title: "Update the router", detail: "It restarts once; Wi-Fi drops for about 2 minutes", trailing: "6 min" },
  { id: "sheets", when: "23:58", title: "Render the proof sheets", detail: "19 recipes at 1280 and 390 wide", trailing: "22 min" },
  { id: "index", when: "00:20", title: "Rebuild the search index", trailing: "about 4 min" },
  { id: "report", when: "07:00", title: "Send the morning report", trailing: "1 min" },
];

export const examples: Record<string, () => JSX.Element> = {
  "A day in a card, the third entry happening now": () => (
    <div style={{ width: 460, maxWidth: "100%" }}>
      <Card padding="lg">
        <Rundown title="Thursday 20 November" summary="2 of 6 done" entries={day} nowId="review" nowLabel="Now, until 11:15" />
      </Card>
    </div>
  ),
  "A night run straight on the canvas, no head": () => (
    <div style={{ width: 420, maxWidth: "100%", padding: "0 12px" }}>
      <Rundown label="Tonight's run" entries={night} nowId="sheets" nowLabel="Running" />
    </div>
  ),
  "Not started: nothing is current, so nothing lifts": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <Rundown title="Tonight's run" summary="Starts at 23:10" entries={night.slice(0, 3)} />
    </div>
  ),
  "Finished: every entry done": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <Rundown title="Last night's run" summary="5 of 5 done" entries={night} finished />
    </div>
  ),
};
