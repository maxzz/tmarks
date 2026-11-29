import { atom, type Getter } from "jotai";
import { type BookmarkId } from "@/store/store/9-bookmark-types";
import { bookmarkNodesAtom, currentFolderIdAtom, deleteDialogOpenAtom, editingIdAtom, itemSelectedIdsAtom, treeSelectedIdsAtom } from "@/store/store/a-bookmarks-atoms";
import { exportItemsAtom, requestDeleteAtom, startEditAtom } from "@/store/store/a-bookmarks-actions";
import { newItemDialogOpenAtom } from "@/store/new-items/1-new-item-atoms";
import { copyItemsAtom, cutItemsAtom, pasteIntoAtom } from "../5-clipboard/1-clipboard-atoms";
import { focusBookmarksArea } from "../0-all-main/8-bookmark-ui-helpers";

//---------------------------------------------------------------------------
// Context-menu actions. Each one is a Jotai write atom, so the menu components only call `set` and hold no state.
// A right-click selects the row first (rightClickItemAtom), so the menu acts on the selection of that panel.
// The menu itself does not change the selection.

/** The row a menu was opened on, and the panel it is in. The menu acts on that panel's selection. */
export interface ContextTarget {
    id: BookmarkId;
    scope: "tree" | "items";
}

/**
 * The items a menu command acts on: the whole selection of the clicked row's panel when the row is part of it,
 * otherwise only the clicked item. A right-click has already selected the row, so this is normally the selection.
 * Each panel has its own selection (see a-bookmarks-atoms.ts), so a menu in the tree never acts on items selected
 * in the right panel, and the other way round.
 */
function contextItemIds(get: Getter, target: ContextTarget): BookmarkId[] {
    const selected = get(target.scope === "tree" ? treeSelectedIdsAtom : itemSelectedIdsAtom);
    return selected.has(target.id) ? [...selected] : [target.id];
}

/** "Edit": opens the edit dialog for the clicked item. */
export const editContextItemAtom = atom(
    null,
    (_get, set, id: BookmarkId) => {
        set(startEditAtom, id);
    }
);

/** "Delete": asks for confirmation before deleting the items that `contextItemIds` gives. */
export const deleteContextItemAtom = atom(
    null,
    (get, set, target: ContextTarget) => {
        set(requestDeleteAtom, new Set(contextItemIds(get, target)));
    }
);

/** "Cut": marks the clicked item (or the selection) to be moved by a later paste. */
export const cutContextItemAtom = atom(
    null,
    (get, set, target: ContextTarget) => {
        set(cutItemsAtom, contextItemIds(get, target));
    }
);

/** "Copy": copies the clicked item (or the selection) for a later paste. */
export const copyContextItemAtom = atom(
    null,
    (get, set, target: ContextTarget) => {
        set(copyItemsAtom, contextItemIds(get, target));
    }
);

/** "Export": saves the clicked item (or the selection) as a bookmarks file. */
export const exportContextItemAtom = atom(
    null,
    (get, set, target: ContextTarget) => {
        set(exportItemsAtom, new Set(contextItemIds(get, target)));
    }
);

/** "Paste": into the clicked folder. On a link, into the folder the right panel shows. */
export const pasteContextItemAtom = atom(
    null,
    (get, set, id: BookmarkId) => {
        const node = get(bookmarkNodesAtom)[id];
        set(pasteIntoAtom, node?.kind === "folder" ? node.id : get(currentFolderIdAtom));
    }
);

/**
 * "Paste" from the menu of a panel's empty space: in the tree, to the top level; in the right panel, into the folder
 * it shows. In the tree this is the same place as a drop on the empty space (see 4-dnd). In the right panel a drop
 * on the empty space is only a target when the folder is empty.
 */
export const pasteIntoPanelAtom = atom(
    null,
    (get, set, scope: "tree" | "items") => {
        set(pasteIntoAtom, scope === "tree" ? null : get(currentFolderIdAtom));
    }
);

/**
 * Runs when a context menu closes. Radix would return focus to the element that had it before the menu opened,
 * which can pull focus away from a dialog that is opening. So focus goes to the bookmarks area only when a
 * dialog did not open and nothing else has taken focus. Otherwise the keyboard shortcuts would stop working.
 */
export const restoreFocusAfterContextMenuAtom = atom(
    null,
    (get) => {
        const dialogOpen = get(editingIdAtom) !== null || get(deleteDialogOpenAtom) || get(newItemDialogOpenAtom);
        const active = document.activeElement;
        if (!dialogOpen && (active === null || active === document.body)) {
            focusBookmarksArea();
        }
    }
);
