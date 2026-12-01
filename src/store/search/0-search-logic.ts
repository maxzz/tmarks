import { type BookmarkId, type BookmarkNode, type BookmarkNodes } from "../store/9-bookmark-types";
import { type SearchField } from "./0-search-options";

/** Where a search looks: the whole tree, or only inside the folder selected in the tree. */
export type SearchScope = "all" | "folder";

/** A matched part of a text, as `[start, end)` character offsets. */
export type TextRange = readonly [start: number, end: number];

/**
 * The words of a query, lowercased. Every word must be found for an item to match, in any order. Spaces separate
 * words, so "dev react" finds "React (dev tools)".
 */
export function searchTermsOf(query: string): string[] {
    return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Whether every term is found in the item's title or, for a link, its URL; `field` limits where to look. */
export function nodeMatches(node: BookmarkNode, terms: readonly string[], field: SearchField = "both"): boolean {
    if (terms.length === 0) {
        return false;
    }
    const title = field === "url" ? "" : node.title.toLowerCase();
    const url = field === "title" || node.kind !== "link" ? "" : node.url.toLowerCase();
    return terms.every((term) => title.includes(term) || url.includes(term));
}

/**
 * The items under `rootIds` that match all terms, in the order the tree shows them (depth first, file order).
 * The roots themselves are searched too, so pass a folder's `childIds` to search only inside that folder.
 */
export function searchNodes(nodes: BookmarkNodes, rootIds: readonly BookmarkId[], terms: readonly string[], field: SearchField = "both"): BookmarkId[] {
    const out: BookmarkId[] = [];
    if (terms.length === 0) {
        return out;
    }

    function walk(ids: readonly BookmarkId[]) {
        for (const id of ids) {
            const node = nodes[id];
            if (!node) {
                continue;
            }
            if (nodeMatches(node, terms, field)) {
                out.push(id);
            }
            if (node.kind === "folder") {
                walk(node.childIds);
            }
        }
    }

    walk(rootIds);
    return out;
}

/** The parts of `text` that contain any of the terms, sorted and merged so they never overlap. */
export function matchRanges(text: string, terms: readonly string[]): TextRange[] {
    const lower = text.toLowerCase();
    const found: [number, number][] = [];
    for (const term of terms) {
        let from = lower.indexOf(term);
        while (from >= 0) {
            found.push([from, from + term.length]);
            from = lower.indexOf(term, from + term.length);
        }
    }

    found.sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [];
    for (const range of found) {
        const last = merged[merged.length - 1];
        if (last && range[0] <= last[1]) {
            last[1] = Math.max(last[1], range[1]);
        } else {
            merged.push([range[0], range[1]]);
        }
    }
    return merged;
}

/** Titles of the folders that contain an item, from the top level down, e.g. `["Bookmarks bar", "Dev"]`. */
export function folderPathOf(nodes: BookmarkNodes, id: BookmarkId): string[] {
    const path: string[] = [];
    let parentId = nodes[id]?.parentId ?? null;
    while (parentId !== null) {
        const parent = nodes[parentId];
        if (!parent) {
            break;
        }
        path.unshift(parent.title || "(untitled)");
        parentId = parent.parentId;
    }
    return path;
}
