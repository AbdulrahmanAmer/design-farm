import { useState } from "react";
import {
  Avatar, Badge, Button, Card, CardHeader, Icon, KeyValueList, NavTabs, NotificationItem, Readout, ReadoutGroup,
  SideRail, StatusBanner, StatusDot, TopBar, type NavTab,
} from "../../ui/index";
import "./Router.css";

const tabs = [
  { id: "home", label: "Home", icon: "home" },
  { id: "devices", label: "Devices", icon: "devices" },
  { id: "wifi", label: "Wi-Fi", icon: "wifi" },
  { id: "router", label: "Router", icon: "router" },
  { id: "settings", label: "Settings", icon: "settings" },
] as const satisfies readonly NavTab<string>[];

type TabId = (typeof tabs)[number]["id"];

const facts = [
  { label: "Devices", value: "4" },
  { label: "Router on for", value: "2d 8h 4m" },
  { label: "Firmware", value: "V100R019C105B629" },
];

const devices = [
  { name: "my-phone", initial: "My phone", tag: "You", line: "127.0.0.1 · …40:50:99 · Wi-Fi", note: "This is the device you are using now. It cannot be blocked from here." },
  { name: "laptop", initial: "Laptop", line: "192.168.1.4 · …40:50:60 · Wi-Fi", note: "This is the laptop that runs this app. It cannot be blocked from here." },
  { name: "(unnamed)", initial: "Unnamed", line: "192.168.1.7 · …40:50:61 · Wi-Fi" },
  { name: "nas", initial: "Nas", line: "192.168.1.20 · …40:50:62 · Cable", note: "This device is on a cable. Only Wi-Fi devices can be blocked." },
];

/**
 * The home-router app rebuilt from the two glass references (refs/003, refs/004), using only
 * library components: Home, Devices and the restart confirmation side by side on a wide screen,
 * stacked on a phone. Navigation is the SideRail when wide and the capsule NavTabs when narrow.
 * `look` picks the variants each reference uses: Lens has bold figures and a tinted Refresh,
 * Quiet has light figures and Refresh as a pane with an accent label.
 */
export default function Router({ look = "lens" }: { look?: "lens" | "quiet" }) {
  const [tab, setTab] = useState<TabId>("home");
  const quiet = look === "quiet";

  return (
    <div className="rt-canvas">
      <div className="rt">
        <SideRail className="rt-rail" items={tabs} active={tab} onSelect={setTab} />

        <div className="rt-body">
          <TopBar
            variant="capsule"
            start={
              <div className="rt-brand">
                <span className="rt-mark">
                  <Icon name="router" size={20} />
                </span>
                <h1>Home router</h1>
              </div>
            }
            end={
              <Button variant="ghost" leadingIcon="logout">
                Sign out
              </Button>
            }
          />

          <main className="rt-screens">
            <section className="rt-screen" aria-labelledby="rt-home">
              <h2 className="rt-heading" id="rt-home">
                Home
              </h2>
              <Card elevation={2} radius="2xl">
                <StatusBanner icon="check" title="Internet is working" />
                <ReadoutGroup title="Line speed" divided figures={quiet ? "light" : "bold"}>
                  <Readout label="Down" icon="arrowDown" value="5.8" unit="MB/s" />
                  <Readout label="Up" icon="arrowUp" value="0.6" unit="MB/s" />
                </ReadoutGroup>
              </Card>
              <Card padding="none">
                <KeyValueList label="Router" rows={facts} />
              </Card>
              <Button variant={quiet ? "surface" : "soft"} size="lg" width="full" leadingIcon="refresh">
                Refresh
              </Button>
            </section>

            <section className="rt-screen" aria-labelledby="rt-devices">
              <h2 className="rt-heading" id="rt-devices">
                Devices
              </h2>
              {devices.map((d) => (
                <NotificationItem
                  key={d.name}
                  more={false}
                  leading={
                    <>
                      <Avatar name={d.initial} size="lg" />
                      <StatusDot tone="online" ring="halo" label="Online" />
                    </>
                  }
                  title={d.name}
                  titleAdornment={d.tag && <Badge tone="accent">{d.tag}</Badge>}
                  subtitle={d.line}
                >
                  {d.note ? (
                    <p className="rt-note">{d.note}</p>
                  ) : (
                    <Button variant="danger-soft" size="lg" width="full">
                      Block
                    </Button>
                  )}
                </NotificationItem>
              ))}
            </section>

            <section className="rt-screen" aria-labelledby="rt-restart">
              <h2 className="rt-heading" id="rt-restart">
                Router
              </h2>
              <Card elevation={3} radius="2xl" className="rt-sheet">
                <Badge tone="warn" size="md">
                  <Icon name="alert" size={14} strokeWidth={2} />
                  Wi-Fi will drop
                </Badge>
                <CardHeader level={3} title="Restart the router?" />
                <Card tone="sunken" elevation={0} padding="sm" radius="lg">
                  The router restarts.
                </Card>
                <ul className="rt-effects">
                  <li>The internet and the Wi-Fi are off for about 2 minutes.</li>
                  <li>Devices join again by themselves.</li>
                </ul>
                <div className="rt-actions">
                  <Button variant="danger" size="lg" width="full">
                    Restart
                  </Button>
                  <Button variant="ghost" size="lg" width="full">
                    Cancel
                  </Button>
                </div>
              </Card>
            </section>
          </main>

          <div className="rt-tabs">
            <NavTabs variant="capsule" tabs={tabs} active={tab} onChange={setTab} />
          </div>
        </div>
      </div>
    </div>
  );
}
