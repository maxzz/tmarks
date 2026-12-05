// Builds the Chrome extension: `pnpm build:ext`, output in `dist-extension/`.
//
// It is the same app as the web build (`vite.config.ts`), with three differences:
// - `@/platform/open-links` points at `extension/src/open-links.ts`, which uses the Chrome extension APIs.
// - `extension/assets/` (manifest and background script) is copied to the output root.
// - The version in the manifest is taken from package.json. `build:ext` increments that version before this config loads.
//
// Everything extension-only lives in this `extension/` folder. The main app's `src/` does not import it.

import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { vendorCodeSplitting } from '../scripts/vendor-chunks.ts';

const extensionDir = import.meta.dirname;
const repoRoot = path.resolve(extensionDir, '..');
const outDir = path.join(repoRoot, 'dist-extension');
const assetsDir = path.join(extensionDir, 'assets');
const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as { version: string; };

/** Copies `extension/assets/` into the output and sets the manifest version to the package version. */
function extensionFiles(): Plugin {
    return {
        name: 'tmarks-extension-files',
        apply: 'build',
        writeBundle() {
            fs.cpSync(assetsDir, outDir, { recursive: true });

            const manifestPath = path.join(outDir, 'manifest.json');
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
            manifest.version = packageJson.version;
            fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
        },
    };
}

// https://vite.dev/config/
export default defineConfig({
    root: repoRoot,
    base: '',
    plugins: [react(), tailwindcss(), extensionFiles()],
    resolve: {
        // Order matters: the platform override must match before the general `@/` rule.
        alias: [
            { find: /^@\/platform\/open-links$/, replacement: path.join(extensionDir, 'src', 'open-links.ts') },
            { find: /^@\//, replacement: path.join(repoRoot, 'src') + path.sep },
        ],
    },
    build: {
        outDir,
        emptyOutDir: true,
        rolldownOptions: {
            output: {
                codeSplitting: vendorCodeSplitting,
            },
        },
    },
});
