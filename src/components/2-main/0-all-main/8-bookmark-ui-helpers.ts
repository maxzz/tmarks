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
 */
export function openBookmarkLinks(urls: readonly string[], where: OpenWhere): void {
    const features = where === "window" ? "popup,noopener,noreferrer" : "noopener,noreferrer";
    for (const url of urls) {
        window.open(url, "_blank", features);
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
