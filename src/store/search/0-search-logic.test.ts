import { describe, it, expect } from "vitest";
import { type BookmarkFolder, type BookmarkLink, type BookmarkNodes } from "@/store/store/9-bookmark-types";
import { folderPathOf, matchRanges, nodeMatches, searchNodes, searchTermsOf } from "./0-search-logic";

// Tree used by the tests:
//   Bar (folder)
//     Dev (folder)
//       React docs (link, react.dev)
//       Vite (link, vitejs.dev)
//     News (link, news.example)
//   Other (folder)
//     React Native (link, reactnative.dev)

function folder(id: string, title: string, parentId: string | null, childIds: string[] = []): BookmarkFolder {
    return { kind: "folder", id, parentId, title, addDate: 1, lastModified: 1, childIds, isToolbar: false };
}

function link(id: string, title: string, parentId: string | null, url: string): BookmarkLink {
    return { kind: "link", id, parentId, title, addDate: 1, lastModified: 1, url, iconId: null };
}

const nodes: BookmarkNodes = {
    bar: folder("bar", "Bar", null, ["dev", "news"]),
    dev: folder("dev", "Dev", "bar", ["react", "vite"]),
    react: link("react", "React docs", "dev", "https://react.dev"),
    vite: link("vite", "Vite", "dev", "https://vitejs.dev"),
    news: link("news", "News", "bar", "https://news.example"),
    other: folder("other", "Other", null, ["native"]),
    native: link("native", "React Native", "other", "https://reactnative.dev"),
};
const rootIds = ["bar", "other"];

describe("searchTermsOf", () => {
    it("splits on spaces and lowercases", () => {
        expect(searchTermsOf("  React   DOCS ")).toEqual(["react", "docs"]);
    });

    it("returns no terms for a blank query", () => {
        expect(searchTermsOf("   ")).toEqual([]);
    });
});

describe("nodeMatches", () => {
    it("matches the title or the URL, ignoring case", () => {
        expect(nodeMatches(nodes.react, searchTermsOf("REACT"))).toBe(true);
        expect(nodeMatches(nodes.vite, ["vitejs"])).toBe(true);
    });

    it("needs every term, each in the title or the URL", () => {
        expect(nodeMatches(nodes.react, ["docs", "react.dev"])).toBe(true);
        expect(nodeMatches(nodes.react, ["docs", "vite"])).toBe(false);
    });

    it("matches folders by title", () => {
        expect(nodeMatches(nodes.dev, ["de"])).toBe(true);
    });

    it("matches nothing without terms", () => {
        expect(nodeMatches(nodes.react, [])).toBe(false);
    });

    it("looks only in titles or only in URLs when asked", () => {
        expect(nodeMatches(nodes.vite, ["vitejs"], "title")).toBe(false);
        expect(nodeMatches(nodes.vite, ["vitejs"], "url")).toBe(true);
        expect(nodeMatches(nodes.react, ["docs"], "url")).toBe(false);
        expect(nodeMatches(nodes.dev, ["dev"], "url")).toBe(false);
    });
});

describe("searchNodes", () => {
    it("searches the whole tree in tree order", () => {
        expect(searchNodes(nodes, rootIds, ["react"])).toEqual(["react", "native"]);
    });

    it("includes folders and links", () => {
        expect(searchNodes(nodes, rootIds, [".dev"])).toEqual(["react", "vite", "native"]);
        expect(searchNodes(nodes, rootIds, ["dev"])).toEqual(["dev", "react", "vite", "native"]);
    });

    it("searches only inside a folder when given its children", () => {
        expect(searchNodes(nodes, nodes.bar.kind === "folder" ? nodes.bar.childIds : [], ["react"])).toEqual(["react"]);
    });

    it("limits matching to the given field", () => {
        expect(searchNodes(nodes, rootIds, ["dev"], "title")).toEqual(["dev"]);
        expect(searchNodes(nodes, rootIds, ["dev"], "url")).toEqual(["react", "vite", "native"]);
    });

    it("skips ids that are not in the document", () => {
        expect(searchNodes(nodes, ["missing", "other"], ["react"])).toEqual(["native"]);
    });
});

describe("matchRanges", () => {
    it("finds every occurrence of every term", () => {
        expect(matchRanges("React and react", ["react"])).toEqual([[0, 5], [10, 15]]);
    });

    it("merges overlapping and touching ranges", () => {
        expect(matchRanges("reactnative", ["react", "act", "native"])).toEqual([[0, 11]]);
    });

    it("returns no ranges when nothing matches", () => {
        expect(matchRanges("Vite", ["react"])).toEqual([]);
    });
});

describe("folderPathOf", () => {
    it("lists the containing folders from the top", () => {
        expect(folderPathOf(nodes, "react")).toEqual(["Bar", "Dev"]);
    });

    it("is empty for top-level items", () => {
        expect(folderPathOf(nodes, "bar")).toEqual([]);
    });
});
