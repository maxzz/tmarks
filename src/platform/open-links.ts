/**
 * Opens web pages in the browser. This is the web build's version of the module.
 *
 * The Chrome extension build replaces this file with `extension/src/open-links.ts` (see `extension/vite.config.ts`),
 * so only that build can use extension APIs. The app imports `@/platform/open-links` and never the files behind it.
 *
 * `"tab"` opens each address in a new tab. `"window"` opens each address in its own pop-up window, because a web page
 * cannot put several tabs into one new window.
 *
 * Browsers let one click open only one page unless the site may show pop-ups, and block the rest. `noopener` would make
 * `window.open` always return `null`, so it is left out and the opener is cut by hand instead. A `null` result then
 * means the page was blocked.
 *
 * @returns How many pages were blocked.
 */
export function openPages(urls: readonly string[], where: "tab" | "window"): number {
    const features = where === "window" ? "popup" : "";
    let blocked = 0;
    for (const url of urls) {
        const opened = window.open(url, "_blank", features);
        if (opened) {
            opened.opener = null;
        } else {
            blocked++;
        }
    }
    return blocked;
}
