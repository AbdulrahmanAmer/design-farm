import { AvatarGroup } from "../primitives/Avatar";
import { Card, CardHeader } from "../primitives/Card";
import { tasks, team } from "../../../studio/rebuilds/data";
import { TaskList } from "./Tasks";

export const examples: Record<string, () => JSX.Element> = {
  "In a card, one task selected": () => (
    <div style={{ width: 420 }}>
      <Card>
        <CardHeader title="Today tasks" adornment={<AvatarGroup people={team} onAdd={() => {}} />} />
        <TaskList tasks={tasks} selectedId="research" />
      </Card>
    </div>
  ),
};
