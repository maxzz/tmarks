import { atom } from "jotai";
import { atomFamily } from "jotai-family";
import { appSettings } from "../1-ui-settings";
import { type BookmarkFolder, type BookmarkId } from "../store/9-bookmark-types";
import { bookmarkNodesAtom, bookmarkRootIdsAtom, currentItemIdsAtom, treeSelectedIdAtom } from "../store/a-bookmarks-atoms";
import { activeTabIdAtom } from "../tabs/1-tabs-atoms";
import { type TabId } from "../tabs/0-tabs-types";
import { folderPathOf, type SearchScope, searchNodes, searchTermsOf } from "./0-search-logic";
import { type SearchOptions } from "./0-search-options";

// Search state. The query is kept together with what was shown when it was typed: the tab and the folder selected
// in the tree. Once another folder is selected in the tree, or another tab is shown, the search no longer applies,
// so it reads as cancelled: the field is empty and the right panel shows the folder again. Nothing has to listen
// for those changes; the atoms below derive it.

/** The right panel lists at most this many results. More would make each key press slow on large collections. */
export const MAX_SHOWN_RESULTS = 500;

interface SearchSession {
    query: string;
    tabId: TabId;
    /** The folder selected in the tree when the query was typed. */
    treeSelectedId: BookmarkId | null;
}

const searchSessionAtom = atom<SearchSession | null>(null);

/**
 * The session while it still applies. A cleared tree selection (after a delete, for example) keeps the search,
 * since no other folder was selected.
 */
const liveSessionAtom = atom(
    (get): SearchSession | null => {
        const session = get(searchSessionAtom);
        if (!session || session.tabId !== get(activeTabIdAtom)) {
            return null;
        }
        const treeSelectedId = get(treeSelectedIdAtom);
        return treeSelectedId === null || treeSelectedId === session.treeSelectedId ? session : null;
    }
);

/** The text of the search field. Writing it starts a search from what is shown now. */
export const searchQueryAtom = atom(
    (get) => get(liveSessionAtom)?.query ?? "",
    (get, set, query: string) => {
        set(searchSessionAtom, { query, tabId: get(activeTabIdAtom), treeSelectedId: get(treeSelectedIdAtom) });
    }
);

/** Ends the search and empties the field. The right panel shows the selected folder again. */
export const cancelSearchAtom = atom(
    null,
    (_get, set) => {
        set(searchSessionAtom, null);
    }
);

export const searchTermsAtom = atom(
    (get) => searchTermsOf(get(searchQueryAtom))
);

/** True while the right panel shows search results instead of a folder. */
export const isSearchActiveAtom = atom(
    (get) => get(searchTermsAtom).length > 0
);

//---------------------------------------------------------------------------
// Scope

/** Where to search. Starts from the saved settings; only `toggleSearchScopeAtom` changes it, and saves it there too. */
export const searchScopeAtom = atom<SearchScope>(appSettings.searchScope);

export const toggleSearchScopeAtom = atom(
    null,
    (get, set) => {
        const scope: SearchScope = get(searchScopeAtom) === "all" ? "folder" : "all";
        set(searchScopeAtom, scope);
        appSettings.searchScope = scope;
    }
);

//---------------------------------------------------------------------------
// Options

/** The options from the search bar's popover. Starts from the saved settings; `setSearchOptionsAtom` changes it and saves it there too. */
export const searchOptionsAtom = atom<SearchOptions>(appSettings.searchOptions);

export const setSearchOptionsAtom = atom(
    null,
    (get, set, changes: Partial<SearchOptions>) => {
        const options: SearchOptions = { ...get(searchOptionsAtom), ...changes };
        set(searchOptionsAtom, options);
        appSettings.searchOptions = options;
    }
);

/** The folder searched in "folder" scope: the folder selected in the tree. `null` searches the whole tree. */
export const searchFolderAtom = atom(
    (get): BookmarkFolder | null => {
        if (get(searchScopeAtom) !== "folder") {
            return null;
        }
        const id = get(treeSelectedIdAtom);
        const node = id === null ? undefined : get(bookmarkNodesAtom)[id];
        return node?.kind === "folder" ? node : null;
    }
);

//---------------------------------------------------------------------------
// Results

/** Every match, in tree order. */
export const searchResultIdsAtom = atom(
    (get): BookmarkId[] => {
        const terms = get(searchTermsAtom);
        if (terms.length === 0) {
            return [];
        }
        const folder = get(searchFolderAtom);
        const rootIds = folder ? folder.childIds : get(bookmarkRootIdsAtom);
        return searchNodes(get(bookmarkNodesAtom), rootIds, terms, get(searchOptionsAtom).searchIn);
    }
);

/** The matches the right panel lists: the first `MAX_SHOWN_RESULTS`. */
export const shownResultIdsAtom = atom(
    (get): BookmarkId[] => {
        const ids = get(searchResultIdsAtom);
        return ids.length > MAX_SHOWN_RESULTS ? ids.slice(0, MAX_SHOWN_RESULTS) : ids;
    }
);

/**
 * The items the right panel lists, in screen order: the shown results while searching, otherwise the items of the
 * shown folder. Shift-click ranges and drags of the selection follow this order.
 */
export const panelItemIdsAtom = atom(
    (get): BookmarkId[] => get(isSearchActiveAtom) ? get(shownResultIdsAtom) : get(currentItemIdsAtom)
);

/** Where a result is: the titles of its folders, joined with " / ". Empty for top-level items. */
export const resultPathAtom = atomFamily(
    (id: BookmarkId) => atom(
        (get) => folderPathOf(get(bookmarkNodesAtom), id).join(" / ")
    )
);
