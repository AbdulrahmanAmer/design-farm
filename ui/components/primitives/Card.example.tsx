import { Card } from "./Card";

export const examples: Record<string, () => JSX.Element> = {
  "Elevation": () => (
    <>
      {([0, 1, 2, 3] as const).map((e) => (
        <Card key={e} elevation={e} padding="md" radius="lg"><code>elevation={e}</code></Card>
      ))}
    </>
  ),
  "Tones": () => (
    <>
      <Card tone="accent" elevation={2} padding="md" radius="lg"><code>accent glow</code></Card>
      <Card tone="sunken" padding="md" radius="lg"><code>sunken</code></Card>
    </>
  ),
};
