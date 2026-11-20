import { useState } from "react";
import { SegmentedControl } from "./SegmentedControl";

export const examples: Record<string, () => JSX.Element> = {
  "Filled": () => {
    const [theme, setTheme] = useState("light");
    return (
      <SegmentedControl
        label="Theme demo"
        value={theme}
        onChange={setTheme}
        options={[{ value: "light", label: "Light", icon: "sun" }, { value: "dark", label: "Dark", icon: "moon" }, { value: "soft", label: "Soft", icon: "blend" }]}
      />
    );
  },
  "Plain, small, icons only": () => {
    const [seg, setSeg] = useState<"list" | "grid" | "board">("grid");
    return (
      <SegmentedControl
        label="View"
        variant="plain"
        size="sm"
        value={seg}
        onChange={setSeg}
        options={[{ value: "list", icon: "viewList", ariaLabel: "List" }, { value: "grid", icon: "viewGrid", ariaLabel: "Grid" }, { value: "board", icon: "viewBoard", ariaLabel: "Board" }]}
      />
    );
  },
};
