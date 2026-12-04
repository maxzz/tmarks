/**
 * The Chrome extension's version of `@/platform/open-links`. The extension build (`extension/vite.config.ts`) uses
 * this file in place of the web one, so the app code stays the same in both builds.
 *
 * Extensions are not held to the one-pop-up-per-click rule, so every address opens. Tabs open in the background,
 * and "window" opens all the addresses as tabs in one new window, which a web page cannot do.
 *
 * @returns Always 0, since an extension does not get blocked pages back.
 */
export function openPages(urls: readonly string[], where: "tab" | "window"): number {
    if (urls.length === 0) {
        return 0;
    }

    if (where === "window") {
        chrome.windows.create({ url: [...urls], focused: true }).catch(reportError);
    } else {
        for (const url of urls) {
            chrome.tabs.create({ url, active: false }).catch(reportError);
        }
    }
    return 0;
}

function reportError(error: unknown) {
    console.error("Could not open the bookmark", error);
}
