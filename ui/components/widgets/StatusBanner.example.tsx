import { Card } from "../primitives/Card";
import { StatusBanner } from "./Status";

export const examples: Record<string, () => JSX.Element> = {
  "Working": () => <div style={{ width: 360 }}><Card elevation={2} radius="2xl"><StatusBanner icon="check" title="Internet is working" /></Card></div>,
  "Warning with detail": () => (
    <div style={{ width: 360 }}>
      <Card><StatusBanner tone="warn" icon="alert" title="Wi-Fi will drop" detail="The router restarts. It takes about 2 minutes." /></Card>
    </div>
  ),
};
