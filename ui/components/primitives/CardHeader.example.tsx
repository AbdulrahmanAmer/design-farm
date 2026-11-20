import { Button } from "./Button";
import { Card, CardHeader } from "./Card";

export const examples: Record<string, () => JSX.Element> = {
  "Title and actions": () => (
    <div style={{ width: 360 }}>
      <Card>
        <CardHeader title="Assignments" actions={<Button variant="ghost" size="sm" leadingIcon="edit">Edit</Button>} />
        <p>Any content. Cards take elevation, padding, radius and tone.</p>
      </Card>
    </div>
  ),
};
