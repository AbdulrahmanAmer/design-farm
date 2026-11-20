import { Card } from "../primitives/Card";
import { KeyValueList } from "./Status";

export const examples: Record<string, () => JSX.Element> = {
  "Router facts": () => (
    <div style={{ width: 360 }}>
      <Card padding="none">
        <KeyValueList label="Router" rows={[{ label: "Devices", value: "4" }, { label: "Router on for", value: "2d 8h 4m" }, { label: "Firmware", value: "V100R019C105B629" }]} />
      </Card>
    </div>
  ),
};
