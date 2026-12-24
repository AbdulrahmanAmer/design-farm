import type { ReactNode } from "react";

export type Say = (lines: Readonly<Record<string, string>>) => string;
export interface Drawn { name: string; wide?: boolean; draw: (say: Say) => ReactNode }
