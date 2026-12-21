import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const forbidden = [
  /škoda\s*a\.?\s*s/i,
  /\bskoda\b/i,
  /lastenheft/i,
  /ai portal/i,
  /tender intelligence/i,
  /projectdna/i,
  /traceguard/i,
  /knowledgeloop/i,
  /soutěž/i,
  /\bsoutez\b/i,
  /\bcompetition\b/i,
];

const skipDirs = new Set(["node_modules", "dist", ".git"]);
const skipFiles = new Set(["scripts/scan-forbidden.mjs"]);
const hits = [];

await walk(root);

if (hits.length > 0) {
  for (const hit of hits) {
    console.error(`${hit.file}: ${hit.term}`);
  }
  process.exit(1);
}

console.log("forbidden scan clean");

async function walk(dir) {
  const entries = await readdir(dir);
  for (const entry of entries) {
    if (skipDirs.has(entry)) {
      continue;
    }
    const full = path.join(dir, entry);
    const info = await stat(full);
    if (info.isDirectory()) {
      await walk(full);
      continue;
    }
    const relative = path.relative(root, full);
    if (skipFiles.has(relative)) {
      continue;
    }
    if (!/\.(md|ts|css|html|json|mjs|txt|svg)$/i.test(entry)) {
      continue;
    }
    const text = await readFile(full, "utf8");
    for (const term of forbidden) {
      if (term.test(text)) {
        hits.push({ file: relative, term: String(term) });
      }
    }
  }
}
