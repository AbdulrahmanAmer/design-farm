import { AppGrid } from "./Controls";

export const examples: Record<string, () => JSX.Element> = {
  "Four apps": () => (
    <div style={{ width: 320 }}>
      <AppGrid
        apps={[
          { icon: "clock", label: "Clock" },
          { icon: "flashlight", label: "Flashlight", filled: true },
          { icon: "globe", label: "Browser" },
          { icon: "camera", label: "Camera", filled: true },
        ]}
      />
    </div>
  ),
};
