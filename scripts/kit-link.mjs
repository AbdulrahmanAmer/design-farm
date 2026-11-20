#!/usr/bin/env node
/**
 * kit-link.mjs: a kit's specimen links its own CSS instead of carrying a copy of it.
 *
 *   node scripts/kit-link.mjs [--check]
 *
 * For every kits/<id>/specimen.html: where the inline <style> holds the exact text of tokens.css or
 * components.css from the same folder, the copy is removed and a <link> to the file is put before the <style>
 * (same cascade order). Safe to run again; run it after a kit is carried in from another project.
 * --check writes nothing and exits 1 when a specimen still carries a copy.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const norm = (s) => s.replace(/\r\n/g, "\n");
let carried = 0;
for (const id of readdirSync(join(root, "kits"))) {
  const file = join(root, "kits", id, "specimen.html");
  if (!existsSync(file)) continue;
  let html = norm(readFileSync(file, "utf8"));
  const links = [];
  for (const css of ["tokens.css", "components.css"]) {
    const path = join(root, "kits", id, css);
    if (!existsSync(path)) continue;
    const text = norm(readFileSync(path, "utf8"));
    if (html.includes(`<link rel="stylesheet" href="${css}">`)) continue;
    if (!text.trim() || !html.includes(text)) { console.log(`kits/${id}/specimen.html: no exact copy of ${css} inside (left as it is)`); continue; }
    html = html.replace(text, () => "");
    links.push(`<link rel="stylesheet" href="${css}">`);
  }
  if (!links.length) continue;
  carried++;
  if (check) { console.log(`kits/${id}/specimen.html carries a copy of its CSS`); continue; }
  html = html.replace("<style>", () => links.join("\n") + "\n<style>");
  writeFileSync(file, html);
  console.log(`kits/${id}/specimen.html: now links ${links.length} file(s)`);
}
process.exit(check && carried ? 1 : 0);
