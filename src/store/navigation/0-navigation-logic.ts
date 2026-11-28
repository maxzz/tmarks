import { type BookmarkId, type BookmarkNodes } from "@/store/store/9-bookmark-types";

// Pure rules for Back/Forward navigation over the selection, as in VS Code. No Jotai or React here, so the rules
// can be tested alone (see 0-navigation-logic.test.ts).

/** How many entries each of the back and forward stacks keeps. The oldest entries are dropped first. */
export const MAX_NAVIGATION_ENTRIES = 100;

export type NavigationCommand = "back" | "forward" | "up";

/**
 * One place in the selection history: the item the keyboard acted on and the panel it was selected in.
 * A right-panel item is shown in its parent folder, so the folder is not stored.
 */
export interface NavigationEntry {
    panel: "tree" | "items";
    id: BookmarkId;
}

/** The selection history of one tab. `current` is the entry that is shown now. */
export interface NavigationStacks {
    back: NavigationEntry[];
    current: NavigationEntry | null;
    forward: NavigationEntry[];
}

export const emptyNavigationStacks: NavigationStacks = { back: [], current: null, forward: [] };

export function isSameEntry(a: NavigationEntry | null, b: NavigationEntry | null): boolean {
    return a === b || (a !== null && b !== null && a.panel === b.panel && a.id === b.id);
}

/**
 * True when the entry can still be shown: a tree entry needs its folder, and a right-panel entry needs its item
 * inside a folder (top-level items are not listed in the right panel).
 */
export function isEntryValid(entry: NavigationEntry, nodes: BookmarkNodes): boolean {
    const node = nodes[entry.id];
    if (!node) {
        return false;
    }
    return entry.panel === "tree" ? node.kind === "folder" : node.parentId !== null;
}

/**
 * The stacks after the selection moved to `entry`. The entry that was current goes onto the back stack and the
 * forward stack is cleared, as a new step in a browser does. No selection, or the same entry again, changes nothing.
 */
export function recordVisit(stacks: NavigationStacks, entry: NavigationEntry | null): NavigationStacks {
    if (entry === null || isSameEntry(stacks.current, entry)) {
        return stacks;
    }
    if (stacks.current === null) {
        return { ...stacks, current: entry };
    }
    return { back: pushEntry(stacks.back, stacks.current), current: entry, forward: [] };
}

/**
 * The stacks after one step back (or forward). Entries whose items are gone are skipped and dropped. Returns `null`
 * when there is no entry left to go to. The current entry is kept for the opposite direction only while it is valid.
 */
export function stepTo(stacks: NavigationStacks, direction: "back" | "forward", nodes: BookmarkNodes): NavigationStacks | null {
    const from = direction === "back" ? stacks.back : stacks.forward;
    const index = findLastValid(from, nodes);
    if (index < 0) {
        return null;
    }

    const target = from[index];
    const rest = from.slice(0, index);
    const to = direction === "back" ? stacks.forward : stacks.back;
    const opposite = stacks.current && isEntryValid(stacks.current, nodes) ? pushEntry(to, stacks.current) : to;

    return direction === "back"
        ? { back: rest, current: target, forward: opposite }
        : { back: opposite, current: target, forward: rest };
}

export function canStep(stacks: NavigationStacks, direction: "back" | "forward", nodes: BookmarkNodes): boolean {
    return findLastValid(direction === "back" ? stacks.back : stacks.forward, nodes) >= 0;
}

/** Maps a key press to a navigation command: Alt+Left goes back, Alt+Right goes forward, Alt+Up goes to the parent folder. */
export function navigationCommandOf(event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">): NavigationCommand | null {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return null;
    }
    switch (event.key) {
        case "ArrowLeft":
            return "back";
        case "ArrowRight":
            return "forward";
        case "ArrowUp":
            return "up";
        default:
            return null;
    }
}

function findLastValid(entries: NavigationEntry[], nodes: BookmarkNodes): number {
    return entries.findLastIndex((entry) => isEntryValid(entry, nodes));
}

/** Adds an entry to the end of a stack and drops the oldest entries beyond `MAX_NAVIGATION_ENTRIES`. Returns a new array. */
function pushEntry(stack: NavigationEntry[], entry: NavigationEntry): NavigationEntry[] {
    return [...stack, entry].slice(-MAX_NAVIGATION_ENTRIES);
}
