import type { ReactNode } from "react";
import { looks } from "@house/lib/looks";

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={looks.card}>
      <h2 className={looks.heading}>{title}</h2>
      <div {...looks.note}>{children}</div>
    </section>
  );
}
