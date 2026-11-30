import { atom, getDefaultStore, type Getter } from "jotai";
import { type PointerEvent as ReactPointerEvent } from "react";
import { cancelFrame, frame } from "motion/react";
import { type BookmarkId, type BookmarkNode } from "@/store/store/9-bookmark-types";
import {
    bookmarkNodesAtom,
    bookmarkRootIdsAtom,
    childFolderIdsAtom,
    currentFolderIdAtom,
    expandedIdsAtom,
    itemSelectedIdsAtom,
    treeSelectedIdsAtom,
    visibleTreeIdsAtom,
} from "@/store/store/a-bookmarks-atoms";
import { activateTabAtom, activeTabIdAtom, type TabId, tabHeaderDropPlacementAtom } from "@/store/tabs";
import { resolvePlacement } from "@/store/tabs/0-tabs-logic";
import { panelItemIdsAtom } from "@/store/search";
import { type DndZone, type DragSession, type DropPlacement, type DropRect, type DropTarget } from "./0-dnd-types";
import { isLeftOfMiddle, placementAt, planMove } from "./1-dnd-logic";
import { previewX, previewY } from "./2-dnd-motion-values";
import { dragSessionAtom, dropTargetAtom } from "./2-dnd-atoms";
import { dropBookmarksAtom } from "./3-dnd-move-atoms";

// The drag controller. It runs on window pointer events, not on native HTML5 drag-and-drop, so it works between the
// two panels and does not trigger the app's file-drop handler. Components only call `startDragAtom` on pointer down.
// A drag can also end in another tab: resting on a tab's header shows that tab, and dropping on it adds the items there.

/** Pointer movement, in pixels, before a press becomes a drag. Smaller moves are still clicks. */
const START_DISTANCE_PX = 4;
/** How long the pointer must rest on a collapsed tree folder before it expands. */
const EXPAND_DELAY_MS = 500;
/** How long the pointer must rest on a tab's header before that tab is shown. */
const TAB_SWITCH_DELAY_MS = 600;
/** Within this many pixels of the top or bottom of a scrollable panel, the panel scrolls. */
const SCROLL_EDGE_PX = 48;
const SCROLL_MAX_PX_PER_FRAME = 16;
/** Offset of the preview from the pointer, so the drop target under the pointer stays visible. */
const PREVIEW_OFFSET_PX = 12;
/** Indent of one tree level, in rem. Must match the row padding in `tree-panel.tsx`. */
const TREE_INDENT_REM = 0.75;
/** Space between a tree indicator's left edge and the icon it lines up with, so neighboring indicators do not merge. */
const TREE_INDICATOR_GAP_PX = 4;

/** Press on a row, passed from the row's `onPointerDown`. */
export interface DragPress {
    event: ReactPointerEvent<HTMLElement>;
    id: BookmarkId;
    zone: DndZone;
}

/** Starts tracking a press. A drag begins only once the pointer moves `START_DISTANCE_PX`. */
export const startDragAtom = atom(
    null,
    (get, _set, press: DragPress) => {
        const { event, id, zone } = press;
        if (event.button !== 0 || !event.isPrimary) {
            return;
        }

        resetPointerTracking();
        pending = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            ids: draggedIdsFor(get, id, zone),
            sourceTabId: get(activeTabIdAtom),
            label: get(bookmarkNodesAtom)[id]?.title || "(untitled)",
        };

        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);
        window.addEventListener("pointercancel", onCancel);
        window.addEventListener("blur", onCancel);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
    }
);

//---------------------------------------------------------------------------
// Controller state. Plain variables, since they are only used by the window listeners above.

const store = getDefaultStore();

interface PendingDrag {
    pointerId: number;
    startX: number;
    startY: number;
    ids: BookmarkId[];
    sourceTabId: TabId;
    label: string;
}

let pending: PendingDrag | null = null;
let pointerX = 0;
let pointerY = 0;
let expandTimer: ReturnType<typeof setTimeout> | null = null;
let expandTimerFolderId: BookmarkId | null = null;
let tabTimer: ReturnType<typeof setTimeout> | null = null;
let tabTimerTabId: TabId | null = null;
let scrollElement: HTMLElement | null = null;
let scrollSpeed = 0;
/** Whether Ctrl (Cmd on macOS) is held, so the drop is a copy. Shown by the cursor while a drag is active. */
let copyMode = false;

/** Folder expansion for a folder that is under the pointer. Written by the timer that waits before expanding. */
const expandFolderAtom = atom(
    null,
    (get, set, folderId: BookmarkId) => {
        if (!get(expandedIdsAtom).has(folderId)) {
            set(expandedIdsAtom, new Set([...get(expandedIdsAtom), folderId]));
        }
    }
);

//---------------------------------------------------------------------------
// Pointer events

function onPointerMove(event: PointerEvent) {
    if (!pending || event.pointerId !== pending.pointerId) {
        return;
    }

    pointerX = event.clientX;
    pointerY = event.clientY;
    previewX.set(pointerX + PREVIEW_OFFSET_PX);
    previewY.set(pointerY + PREVIEW_OFFSET_PX);

    if (store.get(dragSessionAtom) === null) {
        if (Math.hypot(pointerX - pending.startX, pointerY - pending.startY) < START_DISTANCE_PX) {
            return;
        }
        store.set(dragSessionAtom, { ids: pending.ids, sourceTabId: pending.sourceTabId, label: pending.label });
    }

    syncCopyMode(event);
    refreshDrop();
    updateAutoScroll();
}

function onPointerUp(event: PointerEvent) {
    if (!pending || event.pointerId !== pending.pointerId) {
        return;
    }

    const session = store.get(dragSessionAtom);
    if (session) {
        suppressNextClick();
        // Look the target up again, so the drop uses the pointer position and the modifier keys at release.
        const copy = event.ctrlKey || event.metaKey;
        const target = findDropTarget(pointerX, pointerY, session, copy);
        if (target) {
            store.set(dropBookmarksAtom, { session, target, copy });
        }
    }
    endDrag();
}

function onCancel() {
    if (!pending) {
        return;
    }
    if (store.get(dragSessionAtom) !== null) {
        suppressNextClick();
    }
    endDrag();
}

function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
        onCancel();
        return;
    }
    syncCopyMode(event);
    refreshDrop();
}

/** Ctrl or Cmd released in the middle of a drag turns the copy off again, before the pointer is released. */
function onKeyUp(event: KeyboardEvent) {
    syncCopyMode(event);
    refreshDrop();
}

/** While a drag is active, follows the Ctrl (Cmd) key: the cursor shows a plus while it is held. */
function syncCopyMode(event: { ctrlKey: boolean; metaKey: boolean; }) {
    if (store.get(dragSessionAtom) !== null) {
        setCopyMode(event.ctrlKey || event.metaKey);
    }
}

/** Shows or hides the copy cursor. The class is set on `html`, and the rule in index.css applies it to every element. */
function setCopyMode(copy: boolean) {
    if (copy === copyMode) {
        return;
    }
    copyMode = copy;
    document.documentElement.classList.toggle("dnd-copy", copy);
}

//---------------------------------------------------------------------------
// Drop target

/** Finds the drop under the pointer and stores it, then starts or stops the delayed expand of a tree folder. */
function refreshDrop() {
    const session = store.get(dragSessionAtom);
    if (!session) {
        return;
    }

    const target = findDropTarget(pointerX, pointerY, session, copyMode);
    setDropTarget(target);
    updateAutoExpand(target);
    updateTabSwitch();
}

/**
 * Looks at the element under the pointer. Rows give a before/after/into drop, panel backgrounds give an append,
 * and a tab's header an append to the folder that tab shows. While copying, the space after the last item of the
 * items list also appends (see `afterItemsTarget`).
 */
function findDropTarget(x: number, y: number, session: DragSession, copy: boolean): DropTarget | null {
    const hit = document.elementFromPoint(x, y);
    const el = hit?.closest<HTMLElement>("[data-dnd-target]");
    if (!el) {
        return copy ? afterItemsTarget(x, y, hit, session) : null;
    }

    const box = el.getBoundingClientRect();
    let rect: DropRect = { left: box.left, top: box.top, width: box.width, height: box.height };

    if (el.dataset.dndTarget === "tab") {
        const tabId = el.dataset.dndTabId;
        const placement = tabId ? store.set(tabHeaderDropPlacementAtom, { targetTabId: tabId, sourceTabId: session.sourceTabId, ids: session.ids }) : null;
        return tabId && placement ? { placement, rect, axis: "y", zone: "tab", tabId } : null;
    }

    const zone: DndZone = el.dataset.dndZone === "tree" ? "tree" : "items";
    const axis = el.dataset.dndAxis === "x" ? "x" : "y";
    const nodes = store.get(bookmarkNodesAtom);
    const shownTabId = store.get(activeTabIdAtom);

    let placement: DropPlacement;
    let indentX: number | undefined;
    if (el.dataset.dndTarget === "panel") {
        // The tree's background is the top level. The items panel has a background target only when its folder is
        // empty (its list has no background target, so the space around the rows takes no drop). When no folder is
        // shown the items panel is empty, so there is nothing to drop into.
        const shown = store.get(currentFolderIdAtom);
        if (zone === "items" && shown === null) {
            return null;
        }
        placement = { kind: "end", parentId: zone === "tree" ? null : shown };
    } else {
        const node = el.dataset.dndId ? nodes[el.dataset.dndId] : undefined;
        if (!node) {
            return null;
        }
        const pos = axis === "x"
            ? (x - rect.left) / (rect.width || 1)
            : (y - rect.top) / (rect.height || 1);
        const where = placementAt(node.kind, pos);
        if (zone === "tree") {
            const line = treeLine(el, node, where, x);
            placement = line.placement;
            rect = line.rect;
            indentX = line.indentX;
        } else if (where === "into") {
            placement = { kind: "into", folderId: node.id };
        } else {
            placement = { kind: where, anchorId: node.id };
        }
    }

    return isAllowed(session, placement) ? { placement, rect, axis, zone, tabId: shownTabId, indentX } : null;
}

/**
 * Copy only. The space after the last item of the items list is a drop: it appends to the shown folder, so the
 * copies go at the end and are selected. Move drops there are not allowed (see `items-panel.tsx`).
 */
function afterItemsTarget(x: number, y: number, hit: Element | null, session: DragSession): DropTarget | null {
    const list = hit?.closest<HTMLElement>("[data-dnd-append]");
    const folderId = store.get(currentFolderIdAtom);
    if (!list || folderId === null || !isBeyondLastItem(list, x, y)) {
        return null;
    }

    const placement: DropPlacement = { kind: "end", parentId: folderId };
    if (!isAllowed(session, placement)) {
        return null;
    }
    const box = list.getBoundingClientRect();
    const rect: DropRect = { left: box.left, top: box.top, width: box.width, height: box.height };
    return { placement, rect, axis: "y", zone: "items", tabId: store.get(activeTabIdAtom) };
}

/** True when the pointer is past the list's last item: below it, or beside it on its row (grid cards). */
function isBeyondLastItem(list: HTMLElement, x: number, y: number): boolean {
    const items = list.querySelectorAll<HTMLElement>("[data-dnd-zone='items'][data-dnd-id]");
    const last = items[items.length - 1];
    if (!last) {
        return false;
    }
    const box = last.getBoundingClientRect();
    return y > box.bottom || (y >= box.top && x > box.right);
}

/** Whether the drop may go to `placement`. Items from another tab are copied in as new items, so only the place needs to exist. */
function isAllowed(session: DragSession, placement: DropPlacement): boolean {
    const nodes = store.get(bookmarkNodesAtom);
    return session.sourceTabId === store.get(activeTabIdAtom)
        ? planMove(nodes, session.ids, placement) !== null
        : resolvePlacement({ nodes, rootIds: store.get(bookmarkRootIdsAtom) }, placement) !== null;
}

/** Where a tree drop goes, and where its indicator is drawn. The indicator's left edge is `indentX`. */
interface TreeLine {
    placement: DropPlacement;
    rect: DropRect;
    /** The x where the line or box starts: the indent of the level the items go to. */
    indentX: number;
}

/**
 * Tree rows only. The indicator starts at the left edge of the icon of the level the items go to, so it lines up
 * with the icons, not with the chevron. Below the last visible row of an expanded folder, the pointer left of the
 * middle goes after that folder (at the folder's level), and right of it goes after the last child (at the child's level).
 */
function treeLine(el: HTMLElement, node: BookmarkNode, where: ReturnType<typeof placementAt>, pointerX: number): TreeLine {
    const row = el.getBoundingClientRect();
    // The indent of this row's level, which is where the chevron starts. The side choice compares against it.
    const rowIndentX = row.left + parseFloat(getComputedStyle(el).paddingLeft);
    // The icon sits after the chevron, so its left edge is this level's icon position, less a gap so the indicator
    // does not touch the icon. One level is one step.
    const iconX = (el.querySelector<HTMLElement>("[data-dnd-icon]")?.getBoundingClientRect().left ?? rowIndentX) - TREE_INDICATOR_GAP_PX;
    const stepPx = parseFloat(getComputedStyle(document.documentElement).fontSize) * TREE_INDENT_REM;

    // The row's subtree ends at the bottom of its last visible child. A `before` line or an `into` box only needs the row.
    const subtreeBox = el.closest<HTMLElement>("[data-dnd-subtree]")?.getBoundingClientRect();
    const bottom = where === "after" && subtreeBox ? subtreeBox.bottom : row.bottom;
    const rect: DropRect = { left: row.left, top: row.top, width: row.width, height: bottom - row.top };

    if (where === "after" && node.parentId !== null && isLastVisibleRow(node) && isLeftOfMiddle(pointerX, rowIndentX, stepPx)) {
        // The folder's subtree ends with this row, so the bottom is the same. The line starts one level to the left.
        return { placement: { kind: "after", anchorId: node.parentId }, rect, indentX: iconX - stepPx };
    }

    const placement: DropPlacement = where === "into" ? { kind: "into", folderId: node.id } : { kind: where, anchorId: node.id };
    return { placement, rect, indentX: iconX };
}

/** True when the row is the last row shown under its folder: the last child, and not expanded to show its own children. */
function isLastVisibleRow(node: BookmarkNode): boolean {
    if (node.parentId === null || store.get(childFolderIdsAtom(node.parentId)).at(-1) !== node.id) {
        return false;
    }
    return !(store.get(expandedIdsAtom).has(node.id) && store.get(childFolderIdsAtom(node.id)).length > 0);
}

/** Stores the target only when it changed, so the indicator is not redrawn on every pointer move. */
function setDropTarget(target: DropTarget | null) {
    if (JSON.stringify(store.get(dropTargetAtom)) !== JSON.stringify(target)) {
        store.set(dropTargetAtom, target);
    }
}

//---------------------------------------------------------------------------
// Delayed expand of a collapsed tree folder

/** A collapsed tree folder with sub-folders expands after a short rest of the pointer over it. */
function updateAutoExpand(target: DropTarget | null) {
    const folderId = target?.zone === "tree" && target.placement.kind === "into" ? target.placement.folderId : null;
    const wanted = folderId !== null && canExpand(folderId) ? folderId : null;
    if (wanted === expandTimerFolderId) {
        return;
    }

    clearExpandTimer();
    if (wanted !== null) {
        expandTimerFolderId = wanted;
        expandTimer = setTimeout(() => {
            expandTimer = null;
            expandTimerFolderId = null;
            store.set(expandFolderAtom, wanted);
        }, EXPAND_DELAY_MS);
    }
}

function canExpand(folderId: BookmarkId): boolean {
    return !store.get(expandedIdsAtom).has(folderId) && store.get(childFolderIdsAtom(folderId)).length > 0;
}

function clearExpandTimer() {
    if (expandTimer !== null) {
        clearTimeout(expandTimer);
    }
    expandTimer = null;
    expandTimerFolderId = null;
}

//---------------------------------------------------------------------------
// Delayed switch to the tab under the pointer

/**
 * Another tab's header shows that tab after a short rest of the pointer over it, so the items can be dropped at an
 * exact place in it. This works on any header, also where the header itself takes no drop.
 */
function updateTabSwitch() {
    const header = document.elementFromPoint(pointerX, pointerY)?.closest<HTMLElement>("[data-dnd-tab-id]");
    const hoveredId = header?.dataset.dndTabId ?? null;
    const wanted = hoveredId !== null && hoveredId !== store.get(activeTabIdAtom) ? hoveredId : null;
    if (wanted === tabTimerTabId) {
        return;
    }

    clearTabTimer();
    if (wanted !== null) {
        tabTimerTabId = wanted;
        tabTimer = setTimeout(() => {
            tabTimer = null;
            tabTimerTabId = null;
            store.set(activateTabAtom, wanted);
            refreshDrop();
        }, TAB_SWITCH_DELAY_MS);
    }
}

function clearTabTimer() {
    if (tabTimer !== null) {
        clearTimeout(tabTimer);
    }
    tabTimer = null;
    tabTimerTabId = null;
}

//---------------------------------------------------------------------------
// Edge auto-scroll, one Motion frame at a time

/** Starts or stops scrolling the panel under the pointer, when the pointer is near its top or bottom edge. */
function updateAutoScroll() {
    const el = document.elementFromPoint(pointerX, pointerY)?.closest<HTMLElement>("[data-dnd-scroll]") ?? null;
    scrollElement = el;
    scrollSpeed = el ? edgeScrollSpeed(el.getBoundingClientRect()) : 0;

    if (scrollSpeed !== 0) {
        frame.update(autoScrollStep, true);
    } else {
        cancelFrame(autoScrollStep);
    }
}

function edgeScrollSpeed(box: DOMRect): number {
    const fromTop = pointerY - box.top;
    const fromBottom = box.bottom - pointerY;
    if (fromTop < SCROLL_EDGE_PX) {
        return -SCROLL_MAX_PX_PER_FRAME * (1 - Math.max(0, fromTop) / SCROLL_EDGE_PX);
    }
    if (fromBottom < SCROLL_EDGE_PX) {
        return SCROLL_MAX_PX_PER_FRAME * (1 - Math.max(0, fromBottom) / SCROLL_EDGE_PX);
    }
    return 0;
}

function autoScrollStep() {
    if (!scrollElement || scrollSpeed === 0) {
        cancelFrame(autoScrollStep);
        return;
    }
    scrollElement.scrollTop += scrollSpeed;
    refreshDrop();
}

//---------------------------------------------------------------------------
// Helpers

/** The items a press drags. A row that is part of the panel's selection drags the whole selection, else only itself. */
function draggedIdsFor(get: Getter, id: BookmarkId, zone: DndZone): BookmarkId[] {
    const selected = zone === "tree" ? get(treeSelectedIdsAtom) : get(itemSelectedIdsAtom);
    if (!selected.has(id)) {
        return [id];
    }

    // Keep the on-screen order, and only the items the panel shows now.
    const order = zone === "tree" ? get(visibleTreeIdsAtom) : get(panelItemIdsAtom);
    const ids = order.filter((candidate) => selected.has(candidate));
    return ids.includes(id) ? ids : [id];
}

/** Ends the drag, or the press if the pointer never moved far enough to start one. */
function endDrag() {
    resetPointerTracking();
    store.set(dropTargetAtom, null);
    store.set(dragSessionAtom, null);
}

/** Removes the window listeners and stops the timers and the auto-scroll. */
function resetPointerTracking() {
    pending = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("blur", onCancel);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    clearExpandTimer();
    clearTabTimer();
    cancelFrame(autoScrollStep);
    scrollElement = null;
    scrollSpeed = 0;
    setCopyMode(false);
}

/** After a drag, the click that the browser sends on release must not select the row or open the item. */
function suppressNextClick() {
    const stop = (event: MouseEvent) => {
        event.stopPropagation();
        event.preventDefault();
    };
    window.addEventListener("click", stop, { capture: true, once: true });
    // A click is sent right after the pointer is released. If none comes, remove the listener so it cannot catch a later click.
    setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
}
