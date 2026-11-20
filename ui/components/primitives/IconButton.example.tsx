import { IconButton } from "./Button";

export const examples: Record<string, () => JSX.Element> = {
  "Variants": () => (
    <>
      <IconButton icon="bell" label="Notifications" dot />
      <IconButton icon="settings" label="Settings" variant="soft" />
      <IconButton icon="chevronRight" label="Next" variant="surface" />
      <IconButton icon="plus" label="Add" variant="accent" />
    </>
  ),
  "Small": () => <IconButton icon="more" label="More" size="sm" />,
};
