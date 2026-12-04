import { type BookmarkId, type BookmarkNodes } from "@/store/store/9-bookmark-types";

/**
 * Whether a bookmark address can be opened. Only `http` and `https` are accepted, so a bookmark
 * cannot run `javascript:` or another scheme. `href` is the normalized address.
 */
export function checkOpenableUrl(url: string): { ok: true; href: string; } | { ok: false; reason: "invalid" | "scheme"; } {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return { ok: false, reason: "invalid" };
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { ok: false, reason: "scheme" };
    }

    return { ok: true, href: parsed.href };
}

/**
 * The links an Open command opens, in the order of `ids`.
 *
 * A selected link is opened itself. A selected folder contributes the links directly inside it,
 * not the links inside its subfolders: the same set Chrome's bookmark manager opens for "Open all".
 * A link that is selected on its own and also sits inside a selected folder is opened once.
 * Addresses this app cannot open are left out, so the count in the menu is the number of pages that will open.
 */
export function linksToOpen(nodes: BookmarkNodes, ids: readonly BookmarkId[]): string[] {
    const seen = new Set<BookmarkId>();
    const urls: string[] = [];

    function add(id: BookmarkId) {
        if (seen.has(id)) {
            return;
        }
        const node = nodes[id];
        if (node?.kind !== "link") {
            return;
        }
        seen.add(id);
        const checked = checkOpenableUrl(node.url);
        if (checked.ok) {
            urls.push(checked.href);
        }
    }

    for (const id of ids) {
        const node = nodes[id];
        if (!node) {
            continue;
        }
        if (node.kind === "link") {
            add(node.id);
        } else {
            for (const childId of node.childIds) {
                add(childId);
            }
        }
    }

    return urls;
}

/** `ids` rearranged into `screenOrder`. Ids the screen does not list keep their relative order at the end. */
export function idsInScreenOrder(ids: readonly BookmarkId[], screenOrder: readonly BookmarkId[]): BookmarkId[] {
    const rank = new Map(screenOrder.map((id, index) => [id, index]));
    return [...ids].sort((a, b) => {
        const rankA = rank.get(a);
        const rankB = rank.get(b);
        if (rankA === undefined && rankB === undefined) {
            return 0;
        }
        if (rankA === undefined) {
            return 1;
        }
        if (rankB === undefined) {
            return -1;
        }
        return rankA - rankB;
    });
}

/** Where the open commands send the links. */
export type OpenWhere = "tab" | "window";

/** The two open commands for a context menu: their labels, whether they can run, and the addresses they open. */
export interface OpenCommands {
    tabsLabel: string;
    windowLabel: string;
    /** False when nothing can be opened, such as an empty folder. A single link stays enabled so a bad address can be reported. */
    enabled: boolean;
    urls: string[];
    /**
     * The address of a single selected link that cannot be opened. The click reports why.
     * `null` when `urls` already holds everything to open, or when there is nothing to report.
     */
    fallbackUrl: string | null;
}

/**
 * Labels in the style of Chrome's bookmark manager.
 *
 * One selected link has no number: "Open in new tab" and "Open in new window".
 * The number is how many links will be opened. It is shown when more than one link will open,
 * including one selected folder ("Open all (3)"), and when several items are selected even if only
 * one of them can be opened ("Open all (1)"). One selected folder that opens a single link, or nothing,
 * says "Open all" and "Open all in new window", with no number.
 */
export function openCommands(nodes: BookmarkNodes, ids: readonly BookmarkId[]): OpenCommands {
    const urls = linksToOpen(nodes, ids);
    const only = ids.length === 1 ? nodes[ids[0]] : undefined;

    if (only?.kind === "link") {
        return {
            tabsLabel: "Open in new tab",
            windowLabel: "Open in new window",
            enabled: true,
            urls,
            fallbackUrl: urls.length === 0 ? only.url : null,
        };
    }

    const count = urls.length;
    // Several selected rows always show how many pages will open. One folder shows the number only past one page.
    const showCount = count > 0 && (count > 1 || ids.length > 1);
    return {
        tabsLabel: showCount ? `Open all (${count})` : "Open all",
        windowLabel: showCount ? `Open all (${count}) in new window` : "Open all in new window",
        enabled: count > 0,
        urls,
        fallbackUrl: null,
    };
}
