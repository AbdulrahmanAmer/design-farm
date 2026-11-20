import { Avatar } from "./Avatar";

export const examples: Record<string, () => JSX.Element> = {
  "Sizes": () => (
    <>
      <Avatar name="Rachel Lee" size="xs" />
      <Avatar name="Ken Smith" size="sm" />
      <Avatar name="John Smith" size="md" />
      <Avatar name="Laptop" size="lg" />
    </>
  ),
};
