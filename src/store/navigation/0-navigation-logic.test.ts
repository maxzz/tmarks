import { describe, it, expect } from "vitest";
import { type BookmarkFolder, type BookmarkLink, type BookmarkNodes } from "@/store/store/9-bookmark-types";
import {
    canStep,
    emptyNavigationStacks,
    isEntryValid,
    MAX_NAVIGATION_ENTRIES,
    navigationCommandOf,
    recordVisit,
    stepTo,
    type NavigationEntry,
    type NavigationStacks,
} from "./0-navigation-logic";

// Tree used by the tests:
//   A (folder)        top level
//     B (folder)
//     L1 (link)
//   L2 (link)         top level

function folder(id: string, parentId: string | null, childIds: string[] = []): BookmarkFolder {
    return { kind: "folder", id, parentId, title: id, addDate: 1, lastModified: 1, childIds, isToolbar: false };
}

function link(id: string, parentId: string | null): BookmarkLink {
    return { kind: "link", id, parentId, title: id, addDate: 1, lastModified: 1, url: `https://${id}.example`, iconId: null };
}

const nodes: BookmarkNodes = {
    A: folder("A", null, ["B", "L1"]),
    B: folder("B", "A"),
    L1: link("L1", "A"),
    L2: link("L2", null),
};

const tree = (id: string): NavigationEntry => ({ panel: "tree", id });
const items = (id: string): NavigationEntry => ({ panel: "items", id });

function visitAll(entries: NavigationEntry[]): NavigationStacks {
    return entries.reduce(recordVisit, emptyNavigationStacks);
}

describe("isEntryValid", () => {
    it("needs a folder for a tree entry", () => {
        expect(isEntryValid(tree("A"), nodes)).toBe(true);
        expect(isEntryValid(tree("L1"), nodes)).toBe(false);
    });

    it("needs an item inside a folder for a right-panel entry", () => {
        expect(isEntryValid(items("L1"), nodes)).toBe(true);
        expect(isEntryValid(items("B"), nodes)).toBe(true);
        expect(isEntryValid(items("L2"), nodes)).toBe(false);
    });

    it("rejects deleted items", () => {
        expect(isEntryValid(tree("gone"), nodes)).toBe(false);
    });
});

describe("recordVisit", () => {
    it("makes the first entry current without a back step", () => {
        expect(recordVisit(emptyNavigationStacks, tree("A"))).toEqual({ back: [], current: tree("A"), forward: [] });
    });

    it("moves the current entry onto the back stack", () => {
        expect(visitAll([tree("A"), tree("B")])).toEqual({ back: [tree("A")], current: tree("B"), forward: [] });
    });

    it("ignores no selection and the same entry again", () => {
        const stacks = visitAll([tree("A")]);
        expect(recordVisit(stacks, null)).toBe(stacks);
        expect(recordVisit(stacks, tree("A"))).toBe(stacks);
    });

    it("tells panels apart", () => {
        expect(visitAll([tree("B"), items("B")]).back).toEqual([tree("B")]);
    });

    it("clears the forward stack", () => {
        const back = stepTo(visitAll([tree("A"), tree("B")]), "back", nodes)!;
        expect(recordVisit(back, items("L1"))).toEqual({ back: [tree("A")], current: items("L1"), forward: [] });
    });

    it("keeps at most MAX_NAVIGATION_ENTRIES back steps", () => {
        let stacks = emptyNavigationStacks;
        for (let i = 0; i < MAX_NAVIGATION_ENTRIES + 10; i++) {
            stacks = recordVisit(stacks, tree(i % 2 ? "A" : "B"));
        }
        expect(stacks.back).toHaveLength(MAX_NAVIGATION_ENTRIES);
    });
});

describe("stepTo", () => {
    it("goes back and forward again", () => {
        const stacks = visitAll([tree("A"), tree("B"), items("L1")]);
        const back = stepTo(stacks, "back", nodes)!;
        expect(back).toEqual({ back: [tree("A")], current: tree("B"), forward: [items("L1")] });
        expect(stepTo(back, "forward", nodes)).toEqual(stacks);
    });

    it("returns null when there is nowhere to go", () => {
        const stacks = visitAll([tree("A")]);
        expect(stepTo(stacks, "back", nodes)).toBeNull();
        expect(stepTo(stacks, "forward", nodes)).toBeNull();
        expect(canStep(stacks, "back", nodes)).toBe(false);
    });

    it("skips and drops entries whose items are gone", () => {
        const stacks = visitAll([tree("A"), tree("gone"), tree("B")]);
        expect(canStep(stacks, "back", nodes)).toBe(true);
        expect(stepTo(stacks, "back", nodes)).toEqual({ back: [], current: tree("A"), forward: [tree("B")] });
    });

    it("does not keep a current entry that is gone", () => {
        const stacks = visitAll([tree("A"), tree("gone")]);
        expect(stepTo(stacks, "back", nodes)).toEqual({ back: [], current: tree("A"), forward: [] });
    });
});

describe("navigationCommandOf", () => {
    const key = (k: string, mods: Partial<Record<"ctrlKey" | "metaKey" | "altKey" | "shiftKey", boolean>> = {}) =>
        ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods });

    it("maps Alt+arrows", () => {
        expect(navigationCommandOf(key("ArrowLeft", { altKey: true }))).toBe("back");
        expect(navigationCommandOf(key("ArrowRight", { altKey: true }))).toBe("forward");
        expect(navigationCommandOf(key("ArrowUp", { altKey: true }))).toBe("up");
    });

    it("ignores plain arrows and other modifiers", () => {
        expect(navigationCommandOf(key("ArrowLeft"))).toBeNull();
        expect(navigationCommandOf(key("ArrowLeft", { altKey: true, shiftKey: true }))).toBeNull();
        expect(navigationCommandOf(key("ArrowDown", { altKey: true }))).toBeNull();
    });
});
