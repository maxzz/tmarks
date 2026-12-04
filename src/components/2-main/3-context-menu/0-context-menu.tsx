import { type ReactNode } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger } from "@/ui/shadcn/context-menu";
import { type BookmarkId } from "@/store/store/9-bookmark-types";
import { bookmarkNodesAtom, itemSelectedIdsAtom, nodeAtom, treeSelectedIdsAtom, visibleTreeIdsAtom } from "@/store/store/a-bookmarks-atoms";
import { rightClickItemAtom } from "@/store/store/a-bookmarks-actions";
import { isSearchActiveAtom, panelItemIdsAtom } from "@/store/search";
import { showResultInTreeAtom } from "@/components/1-header/6-search/a-search-ui-atoms";
import { openBookmarkLink, openBookmarkLinks } from "../0-all-main/8-bookmark-ui-helpers";
import { idsInScreenOrder, openCommands, type OpenWhere } from "../0-all-main/8-open-links";
import { clipboardAtom } from "../5-clipboard/1-clipboard-atoms";
import {
    copyContextItemAtom,
    cutContextItemAtom,
    deleteContextItemAtom,
    editContextItemAtom,
    exportContextItemAtom,
    pasteContextItemAtom,
    restoreFocusAfterContextMenuAtom,
    type ContextTarget,
} from "./a-bookmark-context-actions";

/**
 * Where the item is shown. The tree (`"tree"`, left) offers "Open all" for the links in the selected folders,
 * plus Cut, Copy, Paste, Export and Delete. The item list (`"items"`, right) adds "Edit", and the same open
 * commands for its own selection (one link, several items, or a folder), including while it lists search results.
 * Search results also get "Show in tree".
 */
export type BookmarkContextScope = "tree" | "items";

/** Wraps one row or card. The wrapped element is the trigger, so right-clicking it opens this item's menu. */
export function BookmarkContextMenu({ id, scope, children }: { id: BookmarkId; scope: BookmarkContextScope; children: ReactNode; }) {
    const restoreFocus = useSetAtom(restoreFocusAfterContextMenuAtom);
    const rightClick = useSetAtom(rightClickItemAtom);

    return (
        // Not modal: with a modal menu, Radix blocks pointer events outside it, so the first click on another item would
        // only close the menu. Non-modal, that click closes the menu and also selects the clicked item.
        <ContextMenu modal={false}>
            {/* Radix runs this handler before it opens the menu, so the row is selected when the menu reads the selection. */}
            <ContextMenuTrigger asChild onContextMenu={() => rightClick({ id, scope })}>{children}</ContextMenuTrigger>

            <ContextMenuContent onCloseAutoFocus={(e) => { e.preventDefault(); restoreFocus(); }}>
                {/* Read only while open: Radix mounts the content only when the menu is shown. */}
                <BookmarkContextMenuItems id={id} scope={scope} />
            </ContextMenuContent>
        </ContextMenu>
    );
}

function BookmarkContextMenuItems({ id, scope }: { id: BookmarkId; scope: BookmarkContextScope; }) {
    const node = useAtomValue(nodeAtom(id));
    const nodes = useAtomValue(bookmarkNodesAtom);
    const treeSelectedIds = useAtomValue(treeSelectedIdsAtom);
    const itemSelectedIds = useAtomValue(itemSelectedIdsAtom);
    const treeOrder = useAtomValue(visibleTreeIdsAtom);
    const itemOrder = useAtomValue(panelItemIdsAtom);
    const clipboard = useAtomValue(clipboardAtom);
    const edit = useSetAtom(editContextItemAtom);
    const cut = useSetAtom(cutContextItemAtom);
    const copy = useSetAtom(copyContextItemAtom);
    const paste = useSetAtom(pasteContextItemAtom);
    const exportItems = useSetAtom(exportContextItemAtom);
    const remove = useSetAtom(deleteContextItemAtom);
    const showInTree = useSetAtom(showResultInTreeAtom);
    const isSearchActive = useAtomValue(isSearchActiveAtom);

    if (!node) {
        return null;
    }

    const target: ContextTarget = { id, scope };
    const isItemList = scope === "items";
    const isSearchResult = isItemList && isSearchActive;
    // A right-click has already selected this row, so the open commands follow that panel's selection.
    // Search results are part of the right panel's selection and use the same commands.
    const selectedIds = scope === "tree" ? treeSelectedIds : itemSelectedIds;
    const screenOrder = scope === "tree" ? treeOrder : itemOrder;
    const openIds = selectedIds.has(id) ? idsInScreenOrder([...selectedIds], screenOrder) : [id];
    const open = openCommands(nodes, openIds);

    function openSelection(where: OpenWhere) {
        if (open.urls.length > 0) {
            openBookmarkLinks(open.urls, where);
        } else if (open.fallbackUrl !== null) {
            openBookmarkLink(open.fallbackUrl);
        }
    }

    return (<>
        {isItemList && (
            <ContextMenuItem onSelect={() => edit(id)}>
                Edit
                <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
        )}

        <ContextMenuItem disabled={!open.enabled} onSelect={() => openSelection("tab")}>
            {open.tabsLabel}
        </ContextMenuItem>
        <ContextMenuItem disabled={!open.enabled} onSelect={() => openSelection("window")}>
            {open.windowLabel}
        </ContextMenuItem>

        {isSearchResult && (
            <ContextMenuItem onSelect={() => showInTree(id)}>
                Show in tree
            </ContextMenuItem>
        )}

        <ContextMenuSeparator />

        <ContextMenuItem onSelect={() => cut(target)}>
            Cut
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => copy(target)}>
            Copy
        </ContextMenuItem>
        <ContextMenuItem disabled={clipboard === null} onSelect={() => paste(id)}>
            Paste
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem onSelect={() => exportItems(target)}>
            Export
        </ContextMenuItem>

        <ContextMenuSeparator />

        <ContextMenuItem variant="destructive" onSelect={() => remove(target)}>
            Delete
            <ContextMenuShortcut>Del</ContextMenuShortcut>
        </ContextMenuItem>
    </>);
}
