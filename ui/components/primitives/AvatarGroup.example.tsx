import { team } from "../../../studio/rebuilds/data";
import { AvatarGroup } from "./Avatar";

export const examples: Record<string, () => JSX.Element> = {
  "With an add button": () => <AvatarGroup people={team} onAdd={() => {}} />,
  "Capped at three": () => <AvatarGroup people={[...team, { name: "Ivy Park" }, { name: "Sam Roe" }]} max={3} />,
};
