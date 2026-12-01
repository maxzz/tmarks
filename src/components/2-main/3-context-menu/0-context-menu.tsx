import { type ReactNode } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger } from "@/ui/shadcn/context-menu";
import { type BookmarkId } from "@/store/store/9-bookmark-types";
import { nodeAtom } from "@/store/store/a-bookmarks-atoms";
import { rightClickItemAtom } from "@/store/store/a-bookmarks-actions";
import { isSearchActiveAtom } from "@/store/search";
import { showResultInTreeAtom } from "@/components/1-header/6-search/a-search-ui-atoms";
import { openBookmarkLink } from "../0-all-main/8-bookmark-ui-helpers";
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
 * Where the item is shown. The tree (`"tree"`, left) offers Cut, Copy, Paste, Export and Delete. The item list
 * (`"items"`, right) adds "Edit" and "Open in new tab" (links only), and while it lists search results, "Show in tree".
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

    return (<>
        {isItemList && (
            <ContextMenuItem onSelect={() => edit(id)}>
                Edit
                <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
        )}

        {isItemList && node.kind === "link" && (
            <ContextMenuItem onSelect={() => openBookmarkLink(node.url)}>
                Open in new tab
            </ContextMenuItem>
        )}

        {isSearchResult && (
            <ContextMenuItem onSelect={() => showInTree(id)}>
                Show in tree
            </ContextMenuItem>
        )}

        {isItemList && <ContextMenuSeparator />}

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
