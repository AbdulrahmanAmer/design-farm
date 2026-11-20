import { useState } from "react";
import { railItems, topTabs } from "../../../studio/rebuilds/data";
import { Button } from "../primitives/Button";
import { Card, CardHeader } from "../primitives/Card";
import { AppShell, NavTabs, SideRail, TopBar } from "./Navigation";

export const examples: Record<string, () => JSX.Element> = {
  "Rail, top bar and content": () => {
    const [tab, setTab] = useState<string>("dashboard");
    return (
      <div style={{ width: 720 }}>
        <AppShell
          rail={<SideRail items={railItems} active="home" />}
          topBar={<TopBar start={<NavTabs tabs={[...topTabs]} active={tab} onChange={setTab} />} />}
        >
          <Card>
            <CardHeader title="Assignments" actions={<Button variant="ghost" size="sm" leadingIcon="edit">Edit</Button>} />
          </Card>
        </AppShell>
      </div>
    );
  },
};
