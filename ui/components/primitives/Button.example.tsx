import { Badge } from "./Badge";
import { Button } from "./Button";

export const examples: Record<string, () => JSX.Element> = {
  "Variants": () => (
    <>
      <Button>Accept invite</Button>
      <Button variant="inverse">Add new board</Button>
      <Button variant="soft">Reschedule</Button>
      <Button variant="surface" leadingIcon="refresh">Refresh</Button>
      <Button variant="ghost" leadingIcon="edit">Edit</Button>
      <Button variant="dashed" leadingIcon="plus">Add item</Button>
      <Button variant="link">Read the guide</Button>
    </>
  ),
  "Danger": () => (
    <>
      <Button variant="danger">Restart</Button>
      <Button variant="danger-soft">Block</Button>
    </>
  ),
  "Sizes and trailing slot": () => (
    <>
      <Button size="sm">Check</Button>
      <Button size="md">Medium</Button>
      <Button size="lg" variant="inverse">Find out more</Button>
      <Button variant="soft" leadingIcon="download" trailing={<Badge tone="accent" variant="solid" size="xs">xls</Badge>}>Export data</Button>
    </>
  ),
};
