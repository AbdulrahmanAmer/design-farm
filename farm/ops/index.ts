/** The table: every operation, in the order help and the Studio list them. */
import type { Op } from "../ops.ts";
import { checkOps } from "./check.ts";
import { findOps } from "./find.ts";
import { get, guide, status } from "./read.ts";
import { writeOps } from "./write.ts";

export const ops: Op[] = [];
ops.push(status, guide(() => ops), get, ...findOps, ...checkOps, ...writeOps);

export const findOp = (name: string): Op | undefined => ops.find((op) => op.name === name.replace(/^farm_/, "").replace(/-/g, "_"));
