/** Which texts of an item the search looks in. Folders have no URL, so "url" never finds a folder. */
export type SearchField = "both" | "title" | "url";

/** How many rows a search result takes: the title only, or the title with the URL under it. */
export type SearchResultRows = "title" | "titleAndUrl";

/**
 * The options set in the search bar's options popover. To add one: add a field here, its default to
 * `DEFAULT_SEARCH_OPTIONS`, its check to `toSearchOptions`, and an entry to the popover's item list.
 */
export interface SearchOptions {
    highlightMatches: boolean;     // Mark the matched text in titles and URLs
    resultRows: SearchResultRows;  // Results: the title only, or the title and URL
    selectedShowsUrl: boolean;     // With resultRows 'title': the selected result still shows its URL under the title
    showPath: boolean;             // Results: show the folders each result is in
    searchIn: SearchField;         // Match the terms in titles, URLs, or both
}

export const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
    highlightMatches: true,
    resultRows: "title",
    selectedShowsUrl: true,
    showPath: true,
    searchIn: "both",
};

/** Saved options with anything missing or invalid replaced by its default. */
export function toSearchOptions(stored: unknown): SearchOptions {
    const s = (stored && typeof stored === "object" ? stored : {}) as Partial<Record<keyof SearchOptions, unknown>>;
    const d = DEFAULT_SEARCH_OPTIONS;
    return {
        highlightMatches: typeof s.highlightMatches === "boolean" ? s.highlightMatches : d.highlightMatches,
        resultRows: oneOf(s.resultRows, ["title", "titleAndUrl"], d.resultRows),
        selectedShowsUrl: typeof s.selectedShowsUrl === "boolean" ? s.selectedShowsUrl : d.selectedShowsUrl,
        showPath: typeof s.showPath === "boolean" ? s.showPath : d.showPath,
        searchIn: oneOf(s.searchIn, ["both", "title", "url"], d.searchIn),
    };
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? value as T : fallback;
}
