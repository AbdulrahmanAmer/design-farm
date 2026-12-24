import { Avatar } from "../primitives/Avatar";
import { Badge, StatusDot } from "../primitives/Badge";
import { Button } from "../primitives/Button";
import { MetaItem } from "../primitives/Inputs";
import { NotificationItem } from "./Notifications";

export const examples: Record<string, () => JSX.Element> = {
  "Event with meta": () => (
    <div style={{ width: 420 }}>
      <NotificationItem
        title="Upcoming event"
        titleAdornment={<StatusDot />}
        subtitle="Landing design meeting | Time: 120 min"
        meta={<><MetaItem icon="calendarDays">Sat, 10 May</MetaItem><MetaItem icon="clock">11 AM - 11:45 AM</MetaItem></>}
      />
    </div>
  ),
  "Device with an action": () => (
    <div style={{ width: 420 }}>
      <NotificationItem
        more={false}
        leading={<><Avatar name="Laptop" size="lg" /><StatusDot tone="online" ring="halo" label="Online" /></>}
        title="laptop"
        titleAdornment={<Badge tone="accent">You</Badge>}
        subtitle="192.168.1.4 · Wi-Fi"
      >
        <Button variant="danger-soft" width="full">Block</Button>
      </NotificationItem>
    </div>
  ),
};
