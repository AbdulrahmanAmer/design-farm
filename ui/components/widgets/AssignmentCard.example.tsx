import { AssignmentCard } from "./Assignment";

export const examples: Record<string, () => JSX.Element> = {
  "High priority": () => (
    <div style={{ width: 360 }}>
      <AssignmentCard categories={["Motion design", "Logo"]} title="Design a packaging concept for a new product" priority="high" tag="Package design" assignee={{ name: "Rachel Lee" }} />
    </div>
  ),
};
