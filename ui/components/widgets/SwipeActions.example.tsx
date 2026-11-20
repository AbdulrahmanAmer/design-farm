import { useState } from "react";
import { Button } from "../primitives/Button";
import { Card, CardHeader } from "../primitives/Card";
import { StatusDot } from "../primitives/Badge";
import { MetaItem } from "../primitives/Inputs";
import { NotificationItem, SwipeActions } from "./Notifications";

export const examples: Record<string, () => JSX.Element> = {
  "Toggle the tray": () => {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ width: 420 }}>
        <Card>
          <CardHeader title="Notifications" actions={<Button variant="ghost" size="sm" leadingIcon="trash" onClick={() => setOpen((o) => !o)}>Toggle tray</Button>} />
          <SwipeActions open={open} actions={[{ icon: "trash", label: "Delete" }, { icon: "edit", label: "Edit" }]}>
            <NotificationItem
              state={open ? "raised" : "resting"}
              title="Upcoming event"
              titleAdornment={<StatusDot />}
              subtitle="Landing design meeting | Time: 120 min"
              meta={<><MetaItem icon="calendarDays">Sat, 10 May</MetaItem><MetaItem icon="clock">11 AM - 11:45 AM</MetaItem></>}
            />
          </SwipeActions>
        </Card>
      </div>
    );
  },
};
