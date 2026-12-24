import type { Op } from "../ops.ts";
import { checkOps, compareSheet } from "./check.ts";
import { detailsOps } from "./details.ts";
import { findOps } from "./find.ts";
import { geometryOps } from "./geometry.ts";
import { houseOps } from "./house.ts";
import { languageOps } from "./language.ts";
import { get, guide, list, status } from "./read.ts";
import { renderOps } from "./render.ts";
import { roundOps } from "./round.ts";
import { opName } from "./where.ts";
import { writeOps } from "./write.ts";

export const ops: Op[] = [];
ops.push(status, guide(() => ops), list, get, ...findOps, ...houseOps, ...roundOps, ...checkOps, ...geometryOps, ...detailsOps, ...renderOps, compareSheet, ...writeOps, ...languageOps);

export const findOp = (name: string): Op | undefined => ops.find((op) => op.name === opName(name));
