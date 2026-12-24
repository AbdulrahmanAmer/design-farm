import { gate } from "./gate.ts";
import { make } from "./make.ts";

export const fromHouse = () => ({
  name: "house",
  buildStart() {
    make();
    const { red } = gate();
    if (red.length) throw new Error(`house gate: ${red.length} red\n${red.map(({ at, line, says }) => `${at}${line ? `:${line}` : ""}: ${says}`).join("\n")}`);
  },
});
