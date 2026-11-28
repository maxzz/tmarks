import { describe, it, expect, beforeEach } from "vitest";
import { getDefaultStore } from "jotai";
import { type BookmarkFolder, type BookmarkLink, type BookmarkNodes } from "@/store/store/9-bookmark-types";
import {
    bookmarkNodesAtom,
    bookmarkRootIdsAtom,
    currentFolderIdAtom,
    expandedIdsAtom,
    itemSelectedIdAtom,
    itemSelectedIdsAtom,
    pinnedFolderAtom,
    selectionPanelAtom,
    treeSelectedIdAtom,
    treeSelectedIdsAtom,
} from "@/store/store/a-bookmarks-atoms";
import { activeTabIdAtom, tabsAtom } from "@/store/tabs/1-tabs-atoms";
import { canGoBackAtom, canGoForwardAtom, canGoUpAtom, goBackAtom, goForwardAtom, goUpAtom } from "./1-navigation-atoms";

// Tree used by the tests:
//   A (folder)
//     B (folder)
//       L1 (link)

function folder(id: string, parentId: string | null, childIds: string[] = []): BookmarkFolder {
    return { kind: "folder", id, parentId, title: id, addDate: 1, lastModified: 1, childIds, isToolbar: false };
}

function link(id: string, parentId: string | null): BookmarkLink {
    return { kind: "link", id, parentId, title: id, addDate: 1, lastModified: 1, url: `https://${id}.example`, iconId: null };
}

const nodes: BookmarkNodes = {
    A: folder("A", null, ["B"]),
    B: folder("B", "A", ["L1"]),
    L1: link("L1", "B"),
};

const store = getDefaultStore();
const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

/** A plain click, as clickItemAtom does it. That action is not imported because its module needs a browser. */
async function click(id: string, scope: "tree" | "items") {
    const panelFolderId = store.get(currentFolderIdAtom);
    store.set(selectionPanelAtom, scope);
    if (scope === "tree") {
        store.set(treeSelectedIdAtom, id);
        store.set(treeSelectedIdsAtom, new Set([id]));
    } else {
        store.set(itemSelectedIdAtom, id);
        store.set(itemSelectedIdsAtom, new Set([id]));
    }
    store.set(pinnedFolderAtom, scope === "items" ? { id: panelFolderId } : null);
    await settle();
}

function shown() {
    const panel = store.get(selectionPanelAtom);
    return { panel, id: panel === "tree" ? store.get(treeSelectedIdAtom) : store.get(itemSelectedIdAtom), folder: store.get(currentFolderIdAtom) };
}

let tabCount = 0;

beforeEach(async () => {
    const tabId = `tab-${++tabCount}`;
    store.set(tabsAtom, [{ id: tabId, title: tabId, fileName: null }]);
    store.set(activeTabIdAtom, tabId);
    store.set(bookmarkNodesAtom, nodes);
    store.set(bookmarkRootIdsAtom, ["A"]);
    store.set(expandedIdsAtom, new Set());
    await settle();
});

describe("navigation atoms", () => {
    it("goes back and forward over tree and right-panel selections", async () => {
        await click("A", "tree");
        await click("B", "tree");
        await click("L1", "items");
        expect(store.get(canGoBackAtom)).toBe(true);
        expect(store.get(canGoForwardAtom)).toBe(false);

        store.set(goBackAtom);
        await settle();
        expect(shown()).toEqual({ panel: "tree", id: "B", folder: "B" });

        store.set(goBackAtom);
        await settle();
        expect(shown()).toEqual({ panel: "tree", id: "A", folder: "A" });
        expect(store.get(canGoBackAtom)).toBe(false);

        store.set(goForwardAtom);
        store.set(goForwardAtom);
        await settle();
        expect(shown()).toEqual({ panel: "items", id: "L1", folder: "B" });
        expect(store.get(canGoForwardAtom)).toBe(false);
    });

    it("goes up to the parent folder with the folder it came from selected", async () => {
        await click("B", "tree");
        expect(store.get(canGoUpAtom)).toBe(true);

        store.set(goUpAtom);
        await settle();
        expect(shown()).toEqual({ panel: "items", id: "B", folder: "A" });
        expect(store.get(pinnedFolderAtom)).toEqual({ id: "A" });
        expect(store.get(canGoUpAtom)).toBe(false);

        store.set(goBackAtom);
        await settle();
        expect(shown()).toEqual({ panel: "tree", id: "B", folder: "B" });
    });

    it("keeps a separate history for each tab", async () => {
        await click("A", "tree");
        await click("B", "tree");
        expect(store.get(canGoBackAtom)).toBe(true);

        store.set(activeTabIdAtom, "other");
        expect(store.get(canGoBackAtom)).toBe(false);
    });
});
