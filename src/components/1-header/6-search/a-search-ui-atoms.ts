import { atom } from "jotai";
import { type KeyboardEvent } from "react";
import { type BookmarkId } from "@/store/store/9-bookmark-types";
import { notice } from "@/ui/local-ui/7-toaster";
import { bookmarkNodesAtom, itemSelectedIdAtom, itemSelectedIdsAtom, pinnedFolderAtom, selectionPanelAtom } from "@/store/store/a-bookmarks-atoms";
import { openFolderAtom, selectItemAtom } from "@/store/store/a-bookmarks-actions";
import { cancelSearchAtom, searchQueryAtom } from "@/store/search";
import { focusBookmarksArea, openBookmarkLink } from "@/components/2-main/0-all-main/8-bookmark-ui-helpers";

/** Marks the search field, so Ctrl+F can find it without a React ref. */
export const SEARCH_INPUT_ATTR = "data-search-input";

/**
 * Keys in the search field. Escape cancels the search; a second Escape on the empty field gives focus back to the
 * bookmarks area. Enter moves focus to the bookmarks area, so F2, Delete and Ctrl+C act on the selected results.
 */
export const searchInputKeyDownAtom = atom(
    null,
    (get, set, event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Escape") {
            event.preventDefault();
            if (get(searchQueryAtom)) {
                set(cancelSearchAtom);
            } else {
                focusBookmarksArea();
            }
        } else if (event.key === "Enter") {
            event.preventDefault();
            focusBookmarksArea();
        }
    }
);

/** Double-click on a result: a link opens in a new tab; a folder ends the search and shows that folder's items. */
export const openSearchResultAtom = atom(
    null,
    (get, set, id: BookmarkId) => {
        const node = get(bookmarkNodesAtom)[id];
        if (node?.kind === "link") {
            openBookmarkLink(node.url);
        } else if (node) {
            set(cancelSearchAtom);
            set(openFolderAtom, node.id);
        }
    }
);

/**
 * "Show in tree" on a result: ends the search, selects the folder that holds the item in the tree, and selects the
 * item in the right panel, which now lists that folder. A top-level folder is selected in the tree itself, since
 * the right panel does not list the top level.
 */
export const showResultInTreeAtom = atom(
    null,
    (get, set, id: BookmarkId) => {
        const node = get(bookmarkNodesAtom)[id];
        if (!node) {
            return;
        }
        set(cancelSearchAtom);

        const parentId = node.parentId;
        if (parentId === null) {
            if (node.kind === "folder") {
                set(selectItemAtom, id);
            } else {
                notice.info("This bookmark is at the top level, which the tree does not list.");
            }
            return;
        }

        set(selectItemAtom, parentId);
        // Pin the folder so the right panel stays on it while the item, not the folder, is the active selection.
        set(pinnedFolderAtom, { id: parentId });
        set(selectionPanelAtom, "items");
        set(itemSelectedIdAtom, id);
        set(itemSelectedIdsAtom, new Set([id]));
    }
);

/**
 * Ctrl+F (Cmd+F on macOS) focuses the search field, anywhere on the page. Mounting this atom (reading it in the
 * search bar) adds the window listener; it is removed when the search bar unmounts.
 */
export const searchHotkeyAtom = atom(0);

searchHotkeyAtom.onMount = () => {
    window.addEventListener("keydown", onSearchHotkey);
    return () => window.removeEventListener("keydown", onSearchHotkey);
};

function onSearchHotkey(event: globalThis.KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "f") {
        return;
    }
    const input = document.querySelector<HTMLInputElement>(`[${SEARCH_INPUT_ATTR}]`);
    if (!input || input.disabled || input.offsetParent === null) {
        return;
    }
    event.preventDefault();
    input.focus();
    input.select();
}
