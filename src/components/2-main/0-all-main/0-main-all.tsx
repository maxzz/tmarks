import { useAtomValue, useSetAtom } from "jotai";
import { Bookmark } from "lucide-react";
import { type Layout } from "react-resizable-panels";
import { appSettings } from "@/store/1-ui-settings";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/ui/shadcn/resizable";
import { bookmarksKeyDownAtom } from "../a-main-atoms";
import { hasBookmarksAtom } from "@/store/store/a-bookmarks-atoms";
import { Panel_Tree } from "../1-tree/tree-panel";
import { Panel_Items } from "../2-items/items-panel";
import { BookmarkDndLayer } from "../4-dnd";
import { isSearchActiveAtom } from "@/store/search";
import { Panel_SearchResults } from "../../1-header/6-search";

/** Two panels: the folder tree on the left, the items of the selected folder on the right. */
export function MainBody() {
    const hasBookmarks = useAtomValue(hasBookmarksAtom);
    const onKeyDown = useSetAtom(bookmarksKeyDownAtom);

    return (
        <div data-bookmarks-area tabIndex={0} onKeyDown={onKeyDown} className="h-full min-h-0 outline-none">
            {hasBookmarks
                ? <PanelsLayout />
                : <EmptyState />
            }
            <BookmarkDndLayer />

        </div>
    );
}

/** The folder tree on the left and the items of the selected folder on the right, with a resizable split. */
function PanelsLayout() {
    return (
        <ResizablePanelGroup
            orientation="horizontal"
            defaultLayout={appSettings.panelSizes.horizontal as Layout}
            onLayoutChanged={(layout: Layout) => {
                appSettings.panelSizes = { ...appSettings.panelSizes, horizontal: layout };
            }}
        >
            <ResizablePanel id="left" minSize={15} className="min-w-0 overflow-hidden">
                <Panel_Tree />
            </ResizablePanel>

            <ResizableHandle withHandle />

            <ResizablePanel id="right" minSize={30} className="min-w-0 overflow-hidden">
                <RightPanel />
            </ResizablePanel>
        </ResizablePanelGroup>
    );
}

/** The items of the shown folder, or the search results while a search is active. */
function RightPanel() {
    const isSearching = useAtomValue(isSearchActiveAtom);
    return isSearching ? <Panel_SearchResults /> : <Panel_Items />;
}

function EmptyState() {
    return (
        <div className="p-8 h-full text-center grid place-items-center">
            <div className="max-w-sm text-muted-foreground gap-2 flex flex-col items-center">
                <Bookmark className="size-10" strokeWidth={1.25} />
                <p className="text-sm font-medium text-foreground">No bookmarks loaded</p>
                <p>Drop a bookmarks .html file exported from Chrome or Opera anywhere on this page, or choose Import bookmarks from the menu.</p>
            </div>
        </div>
    );
}
