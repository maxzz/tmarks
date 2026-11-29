import { useAtomValue } from "jotai";
import { currentFolderNodeAtom, currentItemIdsAtom } from "@/store/store/a-bookmarks-atoms";

/** The status bar of the main page: the name of the shown folder and the number of its items. */
export function StatusBar() {
    const folder = useAtomValue(currentFolderNodeAtom);
    const count = useAtomValue(currentItemIdsAtom).length;

    return (
        <div className="px-3 h-12 text-xs text-foreground bg-background border-t border-border flex items-center justify-between gap-2">
            {folder && (
                <>
                    <span className="min-w-0 font-medium truncate">{folder.title || "(untitled)"}</span>
                    <span className="shrink-0 text-muted-foreground">{count} {count === 1 ? "item" : "items"}</span>
                </>
            )}
        </div>
    );
}
