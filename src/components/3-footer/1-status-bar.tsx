import { useAtomValue } from "jotai";
import { useSnapshot } from "valtio";
import { appSettings } from "@/store/1-ui-settings";

import { SearchStatus } from "../1-header/6-search";
import { StatusBarContextMenu } from "./2-status-bar-context-menu";
import { currentFolderNodeAtom, currentItemIdsAtom } from "@/store/store/a-bookmarks-atoms";
import { isSearchActiveAtom } from "@/store/search";

/**
 * The status bar of the main page: the name of the shown folder and the number of its items.
 * Hidden when the "Show status bar" option is off. Right-click opens its menu.
 */
export function StatusBar() {
    const { showStatusBar } = useSnapshot(appSettings);
    const folder = useAtomValue(currentFolderNodeAtom);
    const count = useAtomValue(currentItemIdsAtom).length;
    const isSearching = useAtomValue(isSearchActiveAtom);

    if (!showStatusBar) {
        return null;
    }

    return (
        <StatusBarContextMenu>
            <div className="px-3 h-12 text-xs text-foreground bg-background border-t border-border flex items-center justify-between gap-2">
                {isSearching && <SearchStatus />}
                {!isSearching && folder && (
                    <>
                        <span className="min-w-0 font-medium truncate">{folder.title || "(untitled)"}</span>
                        <span className="shrink-0 text-muted-foreground">{count} {count === 1 ? "item" : "items"}</span>
                    </>
                )}
            </div>
        </StatusBarContextMenu>
    );
}
