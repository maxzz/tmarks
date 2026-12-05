// @ts-check
// Advances the patch number in package.json. `build:ext` runs this before the extension build,
// so the manifest (see extension/vite.config.ts) receives the new version.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packagePath = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "package.json");
const source = readFileSync(packagePath, "utf8");
const match = source.match(/^([ \t]*"version":[ \t]*")([^"]+)(")/m);

if (!match || match.index === undefined) {
    console.error("package.json has no top-level version");
    process.exit(1);
}

const current = match[2];
const parts = current.split(".");
const last = parts.at(-1) ?? "";
const patch = Number(last);

if (parts.length < 2 || !/^\d+$/.test(last)) {
    console.error(`Cannot increment version "${current}"`);
    process.exit(1);
}

parts[parts.length - 1] = String(patch + 1);
const next = parts.join(".");
const updated =
    source.slice(0, match.index) +
    match[1] +
    next +
    match[3] +
    source.slice(match.index + match[0].length);

writeFileSync(packagePath, updated);
console.log(`version ${current} -> ${next}`);
