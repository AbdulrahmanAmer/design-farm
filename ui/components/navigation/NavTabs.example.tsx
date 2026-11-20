import { useState } from "react";
import { topTabs } from "../../../studio/rebuilds/data";
import { NavTabs } from "./Navigation";

export const examples: Record<string, () => JSX.Element> = {
  "Underline": () => {
    const [tab, setTab] = useState<string>("dashboard");
    return <NavTabs tabs={[...topTabs]} active={tab} onChange={setTab} />;
  },
  "Capsule": () => {
    const [tab, setTab] = useState<string>("dashboard");
    return <div style={{ width: 420 }}><NavTabs variant="capsule" tabs={[...topTabs]} active={tab} onChange={setTab} /></div>;
  },
};
