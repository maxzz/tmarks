import { notice } from "@/ui/local-ui/7-toaster";
import { checkOpenableUrl, type OpenWhere } from "./8-open-links";

/** Opens a bookmark in a new tab. Only web addresses are opened, so a bookmark cannot run `javascript:` code. */
export function openBookmarkLink(url: string): void {
    const checked = checkOpenableUrl(url);
    if (!checked.ok) {
        notice.info(checked.reason === "invalid"
            ? `Invalid address: ${url}`
            : `Only http and https addresses can be opened: ${url}`);
        return;
    }

    window.open(checked.href, "_blank", "noopener,noreferrer");
}

/**
 * Opens every address. `"tab"` asks for a new tab each. `"window"` asks for a separate window each:
 * a page cannot collect several addresses into one new window as tabs, the way Chrome's bookmark manager can,
 * so each address is requested as its own window.
 *
 * Browsers let one click open only one page unless the site may show pop-ups, and block the rest.
 * `noopener` would make `window.open` always return `null`, so it is left out and the opener is cut by hand
 * instead: a `null` result then means the page was blocked, and the user is told how to allow the rest.
 */
export function openBookmarkLinks(urls: readonly string[], where: OpenWhere): void {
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

    if (blocked > 0) {
        const pages = blocked === 1 ? "1 page" : `${blocked} pages`;
        notice.info(`The browser blocked ${pages}. Allow pop-ups for this site (the icon at the right of the address bar), then try again.`);
    }
}

/**
 * Gives keyboard focus back to the bookmarks area after a dialog closes. The area handles F2, arrows and Delete,
 * so without this the keys stop working once a dialog has closed.
 */
export function focusBookmarksArea(): void {
    document.querySelector<HTMLElement>("[data-bookmarks-area]")?.focus({ preventScroll: true });
}

/**
 * Ref callback for a row: keeps the selected row in view when it changes (e.g. after arrow keys).
 * Returns `undefined` for rows that are not selected, so they get no ref work.
 */
export function revealWhenSelected(isSelected: boolean): ((el: HTMLElement | null) => void) | undefined {
    return isSelected ? (el) => { el?.scrollIntoView({ block: "nearest" }); } : undefined;
}
