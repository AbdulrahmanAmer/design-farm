import { Card } from "../primitives/Card";
import { KeyValueList, Readout, ReadoutGroup } from "../widgets/Status";
import { Sparkline } from "./Sparkline";

/* One home line over twelve hours, read once an hour. */
const download = [38, 41, 40, 44, 39, 42, 47, 45, 48, 46, 51, 52];
const upload = [11.2, 11.9, 12.4, 11.6, 12.8, 12.1, 12.6, 13.9, 13.2, 13.5, 14.3, 14.1];
const ping = [21, 19, 22, 20, 24, 23, 31, 38, 35, 42, 40, 47];
const devices = [4, 4, 5, 5, 3, 3, 4, 6, 6, 5, 4, 4];
const signal = [52, 55, 61, 60, 66, 70, 69, 74, 78, 77, 81, 84];
const speed = (v: number) => v + " MB/s";

export const examples: Record<string, () => JSX.Element> = {
  "Tones: accent, neutral, success, danger": () => (
    <>
      <div style={{ width: 160 }}><Sparkline values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline tone="neutral" values={upload} label="Upload speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline tone="success" values={signal} label="Wi-Fi signal in percent, last 12 hours" /></div>
      <div style={{ width: 160 }}><Sparkline tone="danger" values={ping} label="Ping in milliseconds, last 12 hours" /></div>
    </>
  ),
  "Area with a reference level (the 40 MB/s the plan promises)": () => (
    <div style={{ width: 320 }}>
      <Sparkline variant="area" size="lg" values={download} baseline={40} label="Download speed, last 12 hours" format={speed} />
    </div>
  ),
  "Sizes: sm, md, lg": () => (
    <>
      <div style={{ width: 96 }}><Sparkline size="sm" values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 240 }}><Sparkline size="lg" values={download} label="Download speed, last 12 hours" format={speed} /></div>
    </>
  ),
  "Straight segments, for a count that jumps": () => (
    <div style={{ width: 240 }}><Sparkline curve="straight" tone="neutral" values={devices} label="Devices online, last 12 hours" /></div>
  ),
  "Under a figure, in a card": () => (
    <div style={{ width: 360 }}>
      <Card>
        <ReadoutGroup title="Line speed, last 12 hours">
          <Readout label="Download" icon="arrowDown" value="52" unit="MB/s" />
          <Readout label="Upload" icon="arrowUp" value="14" unit="MB/s" />
        </ReadoutGroup>
        <div style={{ marginTop: 12 }}>
          <Sparkline variant="area" values={download} baseline={40} label="Download speed, last 12 hours" format={speed} />
        </div>
      </Card>
    </div>
  ),
  "In a row of facts": () => (
    <div style={{ width: 360 }}>
      <Card padding="none">
        <KeyValueList
          label="Router, last 12 hours"
          rows={[
            { label: "Download", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" values={download} label="Download speed" format={speed} /></div>52 MB/s</div> },
            { label: "Ping", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" tone="danger" values={ping} label="Ping in milliseconds" /></div>47 ms</div> },
            { label: "Devices", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" tone="neutral" curve="straight" values={devices} label="Devices online" /></div>4</div> },
          ]}
        />
      </Card>
    </div>
  ),
  "No data yet: nothing read, and one reading since the restart": () => (
    <>
      <div style={{ width: 160 }}><Sparkline values={[]} label="Download speed since the restart" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline values={[52]} label="Download speed since the restart" format={speed} /></div>
    </>
  ),
};
