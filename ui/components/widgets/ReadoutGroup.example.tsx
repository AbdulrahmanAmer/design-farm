import { Card } from "../primitives/Card";
import { Readout, ReadoutGroup } from "./Status";

export const examples: Record<string, () => JSX.Element> = {
  "Divided, bold figures": () => (
    <div style={{ width: 360 }}>
      <Card elevation={2} radius="2xl">
        <ReadoutGroup title="Line speed" divided>
          <Readout label="Down" icon="arrowDown" value="5.8" unit="MB/s" />
          <Readout label="Up" icon="arrowUp" value="0.6" unit="MB/s" />
        </ReadoutGroup>
      </Card>
    </div>
  ),
  "Light figures": () => (
    <div style={{ width: 360 }}>
      <Card>
        <ReadoutGroup title="Line speed · light figures" figures="light">
          <Readout label="Down" icon="arrowDown" value="5.8" unit="MB/s" />
          <Readout label="Up" icon="arrowUp" value="0.6" unit="MB/s" />
        </ReadoutGroup>
      </Card>
    </div>
  ),
};
