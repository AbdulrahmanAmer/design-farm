import { railItems } from "../../../studio/rebuilds/data";
import { SideRail } from "./Navigation";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => <SideRail items={railItems} active="home" />,
};
