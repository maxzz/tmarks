import { useAtomValue } from "jotai";
import { searchResultIdsAtom } from "@/store/search";

/** Status bar content while searching: replaces the folder name and item count. */
export function SearchStatus() {
    const count = useAtomValue(searchResultIdsAtom).length;

    return (<>
        <span className="min-w-0 font-medium truncate">Search results</span>
        <span className="shrink-0 text-muted-foreground">{count} {count === 1 ? "match" : "matches"}</span>
    </>);
}
