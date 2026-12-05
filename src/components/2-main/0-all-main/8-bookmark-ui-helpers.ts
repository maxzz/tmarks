import { notice } from "@/ui/local-ui/7-toaster";
import { openPages } from "@/platform/open-links";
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

    openBookmarkLinks([checked.href], "tab");
}

/**
 * Opens every address in a new tab, or in new windows (see `@/platform/open-links`). When the browser blocks some
 * pages, the user is told how to allow them.
 */
export function openBookmarkLinks(urls: readonly string[], where: OpenWhere): void {
    const blocked = openPages(urls, where);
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
