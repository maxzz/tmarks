import { atom, getDefaultStore, type Getter, type Setter } from "jotai";
import { type BookmarkId } from "@/store/store/9-bookmark-types";
import {
    bookmarkNodesAtom,
    currentFolderNodeAtom,
    expandedIdsAtom,
    itemSelectedIdAtom,
    itemSelectedIdsAtom,
    pinnedFolderAtom,
    selectionPanelAtom,
    treeSelectedIdAtom,
    treeSelectedIdsAtom,
} from "@/store/store/a-bookmarks-atoms";
import { activeTabIdAtom, tabsAtom } from "@/store/tabs/1-tabs-atoms";
import { type TabId } from "@/store/tabs/0-tabs-types";
import {
    canStep,
    emptyNavigationStacks,
    type NavigationCommand,
    type NavigationEntry,
    type NavigationStacks,
    recordVisit,
    stepTo,
} from "./0-navigation-logic";

// Back/Forward over the selection, and Up to the parent folder. Every selection change is recorded by itself: the
// selection atoms are watched, so nothing else has to call into this file. Each tab keeps its own history, by tab id.

const stacksByTabAtom = atom<Record<TabId, NavigationStacks>>({});

const activeStacksAtom = atom(
    (get): NavigationStacks => get(stacksByTabAtom)[get(activeTabIdAtom)] ?? emptyNavigationStacks
);

/** The entry the selection shows now: the item the keyboard acts on, in the panel that was clicked last. */
const shownEntryAtom = atom(
    (get): NavigationEntry | null => {
        const panel = get(selectionPanelAtom);
        const id = panel === "tree" ? get(treeSelectedIdAtom) : get(itemSelectedIdAtom);
        return id === null ? null : { panel, id };
    }
);

export const canGoBackAtom = atom((get) => canStep(get(activeStacksAtom), "back", get(bookmarkNodesAtom)));
export const canGoForwardAtom = atom((get) => canStep(get(activeStacksAtom), "forward", get(bookmarkNodesAtom)));

/** Up is possible while the right panel shows a folder that sits inside another folder. */
export const canGoUpAtom = atom(
    (get) => {
        const folder = get(currentFolderNodeAtom);
        return folder !== undefined && folder.parentId !== null;
    }
);

//---------------------------------------------------------------------------
// Recording. The check runs in a microtask, after the synchronous action that changed the selection has finished,
// so one action gives one entry. A tab switch loads that tab's own selection, which is already its current entry.

const store = getDefaultStore();
let checkScheduled = false;

store.sub(shownEntryAtom, scheduleCheck);
store.sub(tabsAtom, () => store.set(dropClosedTabsAtom));

function scheduleCheck() {
    if (!checkScheduled) {
        checkScheduled = true;
        queueMicrotask(() => recordShownEntry(store.get, store.set));
    }
}

function recordShownEntry(get: Getter, set: Setter) {
    checkScheduled = false;
    const stacks = get(activeStacksAtom);
    const next = recordVisit(stacks, get(shownEntryAtom));
    if (next !== stacks) {
        setActiveStacks(get, set, next);
    }
}

const dropClosedTabsAtom = atom(
    null,
    (get, set) => {
        const open = new Set(get(tabsAtom).map((tab) => tab.id));
        const byTab = get(stacksByTabAtom);
        const closed = Object.keys(byTab).filter((tabId) => !open.has(tabId));
        if (closed.length > 0) {
            set(stacksByTabAtom, Object.fromEntries(Object.entries(byTab).filter(([tabId]) => open.has(tabId))));
        }
    }
);

function setActiveStacks(get: Getter, set: Setter, stacks: NavigationStacks) {
    set(stacksByTabAtom, { ...get(stacksByTabAtom), [get(activeTabIdAtom)]: stacks });
}

//---------------------------------------------------------------------------
// Commands

/** Shows the previously selected item. Items that were deleted meanwhile are skipped. */
export const goBackAtom = atom(
    null,
    (get, set) => {
        step(get, set, "back");
    }
);

/** Shows the item that was selected after the current one, after going back. */
export const goForwardAtom = atom(
    null,
    (get, set) => {
        step(get, set, "forward");
    }
);

/** Opens the parent of the folder shown in the right panel, with the folder it came from selected, as Windows Explorer does. */
export const goUpAtom = atom(
    null,
    (get, set) => {
        const folder = get(currentFolderNodeAtom);
        if (folder?.parentId) {
            showItemInFolder(get, set, folder.id, folder.parentId);
        }
    }
);

/** Runs a navigation command, for the keyboard shortcuts. */
export const runNavigationCommandAtom = atom(
    null,
    (_get, set, command: NavigationCommand) => {
        set(command === "back" ? goBackAtom : command === "forward" ? goForwardAtom : goUpAtom);
    }
);

function step(get: Getter, set: Setter, direction: "back" | "forward") {
    recordShownEntry(get, set);
    const nodes = get(bookmarkNodesAtom);
    const next = stepTo(get(activeStacksAtom), direction, nodes);
    if (!next?.current) {
        return;
    }

    // The stacks are set first, so the selection change below matches the current entry and is not recorded again.
    setActiveStacks(get, set, next);
    const { panel, id } = next.current;
    if (panel === "tree") {
        showTreeFolder(get, set, id);
    } else {
        const parentId = nodes[id]?.parentId;
        if (parentId) {
            showItemInFolder(get, set, id, parentId);
        }
    }
}

//---------------------------------------------------------------------------
// Showing an entry

/** Selects a folder in the tree, opening its ancestors so it is visible. The right panel follows it. */
function showTreeFolder(get: Getter, set: Setter, id: BookmarkId) {
    set(pinnedFolderAtom, null);
    set(selectionPanelAtom, "tree");
    set(treeSelectedIdAtom, id);
    set(treeSelectedIdsAtom, new Set([id]));
    expandAncestors(get, set, id);
}

/** Shows `folderId` in both panels and selects `id` inside it in the right panel. */
function showItemInFolder(get: Getter, set: Setter, id: BookmarkId, folderId: BookmarkId) {
    showTreeFolder(get, set, folderId);
    set(pinnedFolderAtom, { id: folderId });
    set(selectionPanelAtom, "items");
    set(itemSelectedIdAtom, id);
    set(itemSelectedIdsAtom, new Set([id]));
}

function expandAncestors(get: Getter, set: Setter, id: BookmarkId) {
    const nodes = get(bookmarkNodesAtom);
    const expanded = get(expandedIdsAtom);
    const next = new Set(expanded);

    let parentId = nodes[id]?.parentId ?? null;
    while (parentId !== null) {
        next.add(parentId);
        parentId = nodes[parentId]?.parentId ?? null;
    }

    if (next.size !== expanded.size) {
        set(expandedIdsAtom, next);
    }
}
