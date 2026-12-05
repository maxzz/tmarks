// @ts-check
// Rasterizes extension/design/icon-source.svg into the PNG sizes listed in extension/assets/manifest.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const extensionDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = join(extensionDir, "design", "icon-source.svg");
const assetsDir = join(extensionDir, "assets");
const sizes = [16, 48, 128];

const svg = readFileSync(sourcePath);

for (const size of sizes) {
    const png = new Resvg(svg, {
        fitTo: { mode: "width", value: size },
    }).render().asPng();

    const outPath = join(assetsDir, `icon${size}.png`);
    writeFileSync(outPath, png);
    console.log(`${outPath} (${png.length} bytes)`);
}
