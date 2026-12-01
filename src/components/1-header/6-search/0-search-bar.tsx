import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Folder, ListTree, Search, X } from "lucide-react";
import { hasBookmarksAtom } from "@/store/store/a-bookmarks-atoms";
import { cancelSearchAtom, searchFolderAtom, searchQueryAtom, searchScopeAtom, toggleSearchScopeAtom } from "@/store/search";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/ui/shadcn/input-group";
import { SEARCH_INPUT_ATTR, searchHotkeyAtom, searchInputKeyDownAtom } from "./a-search-ui-atoms";
import { Button_SearchOptions } from "./4-search-options-popover";

/**
 * The search field in the header. Results show in the right panel as you type. The scope button switches between
 * searching the whole tree and only the folder selected in the tree; the options button opens the search options;
 * the cross ends the search.
 */
export function SearchBar() {
    useAtomValue(searchHotkeyAtom);
    const [query, setQuery] = useAtom(searchQueryAtom);
    const onKeyDown = useSetAtom(searchInputKeyDownAtom);
    const hasBookmarks = useAtomValue(hasBookmarksAtom);

    return (
        <InputGroup className="h-7 rounded-md">
            <InputGroupAddon>
                <Search className="size-3.5" />
            </InputGroupAddon>

            <InputGroupInput
                {...{ [SEARCH_INPUT_ATTR]: "" }}
                className="h-full text-xs"
                placeholder="Search bookmarks (Ctrl+F)"
                aria-label="Search bookmarks"
                autoComplete="off"
                spellCheck={false}
                disabled={!hasBookmarks}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
            />

            <InputGroupAddon align="inline-end" className="gap-0.5">
                <Button_SearchScope disabled={!hasBookmarks} />
                <Button_SearchOptions />
                <Button_CancelSearch disabled={!query} />
            </InputGroupAddon>
        </InputGroup>
    );
}

/** Shows the scope and switches it. In "folder" scope with no folder selected, the whole tree is searched. */
function Button_SearchScope({ disabled }: { disabled: boolean; }) {
    const scope = useAtomValue(searchScopeAtom);
    const folder = useAtomValue(searchFolderAtom);
    const toggle = useSetAtom(toggleSearchScopeAtom);
    const isAll = scope === "all";

    const title = isAll
        ? "Searching all folders. Click to search only the folder selected in the tree."
        : `Searching ${folder ? `"${folder.title || "(untitled)"}"` : "all folders (no folder is selected)"}. Click to search all folders.`;

    return (
        <InputGroupButton
            className="size-5 text-muted-foreground"
            size="icon-xs"
            title={title}
            aria-label={isAll ? "Search scope: all folders" : "Search scope: selected folder"}
            aria-pressed={!isAll}
            disabled={disabled}
            onClick={() => toggle()}
        >
            {isAll
                ? <ListTree className="size-3" />
                : <Folder className="size-3" />
            }
        </InputGroupButton>
    );
}

function Button_CancelSearch({ disabled }: { disabled: boolean; }) {
    const cancel = useSetAtom(cancelSearchAtom);

    return (
        <InputGroupButton
            className="size-5"
            size="icon-xs"
            title="Cancel search (Esc)"
            aria-label="Cancel search"
            disabled={disabled}
            onClick={() => cancel()}
        >
            <X className="size-3.5" />
        </InputGroupButton>
    );
}
