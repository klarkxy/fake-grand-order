#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";

const required = [
  "index.html",
  "app.js",
  "data.js",
  "engine.js",
  "styles.css",
  "LICENSE",
  "NOTICE.md",
  "assets/sources.json",
];

for (const file of required) {
  if (!existsSync(file)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

JSON.parse(readFileSync("assets/sources.json", "utf8"));
console.log(`Static asset & manifest check passed (${required.length} files verified).`);
