import { useAtomValue, useSetAtom } from "jotai";
import { classNames } from "@/utils";
import { ScrollArea } from "@/ui/shadcn/scroll-area";

import { type BookmarkId } from "@/store/store/9-bookmark-types";
import { isSelectedAtom, nodeAtom, viewModeAtom } from "@/store/store/a-bookmarks-atoms";
import { clickItemAtom } from "@/store/store/a-bookmarks-actions";
import { MAX_SHOWN_RESULTS, resultPathAtom, searchFolderAtom, searchOptionsAtom, searchQueryAtom, searchResultIdsAtom, shownResultIdsAtom } from "@/store/search";

import { BookmarkContextMenu } from "@/components/2-main/3-context-menu/0-context-menu";
import { ItemPreview } from "@/components/2-main/0-all-main/7-item-preview";
import { revealWhenSelected } from "@/components/2-main/0-all-main/8-bookmark-ui-helpers";
import { selectedItemClass } from "@/components/2-main/2-items/items-panel";
import { isDraggedAtom, startDragAtom } from "@/components/2-main/4-dnd";
import { isCutAtomFamily } from "@/components/2-main/5-clipboard/1-clipboard-atoms";
import { HighlightedText } from "./2-highlighted-text";
import { openSearchResultAtom } from "./a-search-ui-atoms";

/**
 * The right panel while searching: the matches in tree order, each with the folders it is in. Results select, open,
 * drag and have the same context menu as the items of a folder. They take no drop, since a result's neighbours in
 * this list are not its neighbours in the tree.
 */
export function Panel_SearchResults() {
    const viewMode = useAtomValue(viewModeAtom);
    const ids = useAtomValue(shownResultIdsAtom);

    return (
        // tabIndex lets a click on empty space focus the panel, so the selection keeps its focused look.
        <div tabIndex={-1} className="group/items h-full min-h-0 outline-none flex flex-col">
            <ResultsHeader />

            {ids.length === 0
                ? <NoMatches />
                : (
                    <ScrollArea className="min-h-0 flex-1" fixedWidth viewportClassName="p-2" viewportProps={{ "data-dnd-scroll": "" }}>
                        {viewMode === "grid"
                            ? (
                                <div className="select-none grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2" role="listbox" aria-label="Search results" aria-multiselectable="true">
                                    {ids.map(
                                        (id) => <Result_InGrid key={id} id={id} />
                                    )}
                                </div>
                            )
                            : (
                                <div className="select-none flex flex-col" role="listbox" aria-label="Search results" aria-multiselectable="true">
                                    {ids.map(
                                        (id) => <Result_InList key={id} id={id} />
                                    )}
                                </div>
                            )
                        }
                    </ScrollArea>
                )
            }
        </div>
    );
}

/** How many matched, and where the search looked. */
function ResultsHeader() {
    const total = useAtomValue(searchResultIdsAtom).length;
    const folder = useAtomValue(searchFolderAtom);
    const where = folder ? `in "${folder.title || "(untitled)"}"` : "in all folders";
    const count = total === 1 ? "1 match" : `${total} matches`;

    return (
        <div className="px-3 py-1.5 text-[0.7rem] text-muted-foreground border-b border-border flex items-center justify-between gap-2">
            <span className="min-w-0 truncate">{count} {where}</span>
            {total > MAX_SHOWN_RESULTS && (
                <span className="shrink-0">Showing the first {MAX_SHOWN_RESULTS}. Refine the search to see more.</span>
            )}
        </div>
    );
}

function NoMatches() {
    const query = useAtomValue(searchQueryAtom);
    return <div className="text-muted-foreground flex-1 grid place-items-center">No bookmarks match "{query.trim()}".</div>;
}

//---------------------------------------------------------------------------

/**
 * What a result shows besides its title. The URL: always with the "Title and URL" option; with "Title only", on the
 * selected result while "Show URL of the selected result" is on. The folder path: while "Show folder path" is on.
 */
function useResultExtras(id: BookmarkId, url: string | null, isSelected: boolean): { isUrlShown: boolean; path: string; } {
    const { resultRows, selectedShowsUrl, showPath } = useAtomValue(searchOptionsAtom);
    const path = useAtomValue(resultPathAtom(id));
    return {
        isUrlShown: url !== null && (resultRows === "titleAndUrl" || (isSelected && selectedShowsUrl)),
        path: showPath ? path : "",
    };
}

/** One row: the name with its folders on the right, and the URL under it (see `useResultExtras`). */
function Result_InList({ id }: { id: BookmarkId; }) {
    const node = useAtomValue(nodeAtom(id));
    const isSelected = useAtomValue(isSelectedAtom(id));
    const isDragged = useAtomValue(isDraggedAtom(id));
    const isCut = useAtomValue(isCutAtomFamily(id));
    const clickItem = useSetAtom(clickItemAtom);
    const openResult = useSetAtom(openSearchResultAtom);
    const startDrag = useSetAtom(startDragAtom);
    const url = node?.kind === "link" ? node.url : null;
    const { isUrlShown, path } = useResultExtras(id, url, isSelected);

    if (!node) {
        return null;
    }

    return (
        <BookmarkContextMenu id={id} scope="items">
            <div
                className={classNames("px-2 py-1 hover:bg-muted flex items-center gap-2 cursor-default", isSelected ? selectedItemClass : "outline-none", (isDragged || isCut) && "opacity-50")}
                tabIndex={-1}
                ref={revealWhenSelected(isSelected)}
                onPointerDown={(e) => startDrag({ event: e, id, zone: "items" })}
                onClick={(e) => clickItem({ id, scope: "items", ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey })}
                onDoubleClick={() => openResult(id)}
                aria-selected={isSelected}
                role="option"
            >
                <ItemPreview node={node} className="size-4 rounded-sm" />

                <div className="min-w-0 flex-1 flex flex-col">
                    <div className="min-w-0 flex items-baseline gap-3">
                        <span className="min-w-0 text-xs truncate">
                            <HighlightedText text={node.title || "(untitled)"} field="title" />
                        </span>
                        {path && (
                            <span className="shrink-0 ml-auto max-w-[45%] text-[0.65rem] text-muted-foreground truncate" title={path}>
                                {path}
                            </span>
                        )}
                    </div>
                    {isUrlShown && (
                        <span className="text-[0.7rem] text-muted-foreground truncate">
                            <HighlightedText text={url ?? ""} field="url" />
                        </span>
                    )}
                </div>
            </div>
        </BookmarkContextMenu>
    );
}

/** A grid card: the name, its folders, and the URL (see `useResultExtras`). */
function Result_InGrid({ id }: { id: BookmarkId; }) {
    const node = useAtomValue(nodeAtom(id));
    const isSelected = useAtomValue(isSelectedAtom(id));
    const isDragged = useAtomValue(isDraggedAtom(id));
    const isCut = useAtomValue(isCutAtomFamily(id));
    const clickItem = useSetAtom(clickItemAtom);
    const openResult = useSetAtom(openSearchResultAtom);
    const startDrag = useSetAtom(startDragAtom);
    const url = node?.kind === "link" ? node.url : null;
    const { isUrlShown, path } = useResultExtras(id, url, isSelected);

    if (!node) {
        return null;
    }

    return (
        <BookmarkContextMenu id={id} scope="items">
            <div
                role="option"
                aria-selected={isSelected}
                tabIndex={-1}
                ref={revealWhenSelected(isSelected)}
                className={classNames(
                    "p-2 text-center hover:bg-muted flex flex-col items-center gap-1.5 cursor-default",
                    isSelected ? selectedItemClass : "outline-none",
                    (isDragged || isCut) && "opacity-50",
                )}
                onPointerDown={(e) => startDrag({ event: e, id, zone: "items" })}
                onClick={(e) => clickItem({ id, scope: "items", ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey })}
                onDoubleClick={() => openResult(id)}
            >
                <ItemPreview node={node} className="size-4 rounded-sm" />

                <span className="w-full text-xs line-clamp-2 wrap-break-word">
                    <HighlightedText text={node.title || "(untitled)"} field="title" />
                </span>

                {path && (
                    <span className="w-full text-[0.6rem] text-muted-foreground truncate" title={path}>{path}</span>
                )}

                {isUrlShown && (
                    <span className="w-full text-[0.65rem] text-muted-foreground truncate">
                        <HighlightedText text={url ?? ""} field="url" />
                    </span>
                )}
            </div>
        </BookmarkContextMenu>
    );
}
