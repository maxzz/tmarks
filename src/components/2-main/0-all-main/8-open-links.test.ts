import { describe, expect, it } from "vitest";
import { type BookmarkFolder, type BookmarkLink, type BookmarkNodes } from "@/store/store/9-bookmark-types";
import { idsInScreenOrder, linksToOpen, openCommands } from "./8-open-links";

function folder(id: string, parentId: string | null, childIds: string[]): BookmarkFolder {
    return { kind: "folder", id, parentId, title: id, addDate: 1, lastModified: 1, childIds, isToolbar: false };
}

function link(id: string, url: string, parentId: string | null): BookmarkLink {
    return { kind: "link", id, parentId, title: id, url, iconId: null, addDate: 1, lastModified: 1 };
}

const nodes: BookmarkNodes = {
    work: folder("work", null, ["a", "nested", "b"]),
    a: link("a", "https://a.example", "work"),
    nested: folder("nested", "work", ["deep"]),
    deep: link("deep", "https://deep.example", "nested"),
    b: link("b", "https://b.example", "work"),
    loose: link("loose", "https://loose.example", null),
    bad: link("bad", "javascript:alert(1)", null),
    broken: link("broken", "not a url", null),
    empty: folder("empty", null, []),
    onlyBad: folder("onlyBad", null, ["bad"]),
};

describe("linksToOpen", () => {
    it("opens a selected link itself", () => {
        expect(linksToOpen(nodes, ["loose"])).toEqual(["https://loose.example/"]);
    });

    it("opens the links directly inside a folder, and not the links inside its subfolders", () => {
        expect(linksToOpen(nodes, ["work"])).toEqual(["https://a.example/", "https://b.example/"]);
    });

    it("opens a nested folder's own links when that folder is selected", () => {
        expect(linksToOpen(nodes, ["nested"])).toEqual(["https://deep.example/"]);
    });

    it("follows the given order and opens a link only once when a folder and that link are both selected", () => {
        expect(linksToOpen(nodes, ["b", "work", "loose"])).toEqual([
            "https://b.example/",
            "https://a.example/",
            "https://loose.example/",
        ]);
    });

    it("leaves out addresses that cannot be opened, and ignores missing ids", () => {
        expect(linksToOpen(nodes, ["bad", "missing", "broken", "loose"])).toEqual(["https://loose.example/"]);
    });

    it("opens nothing for an empty folder or a folder whose links cannot be opened", () => {
        expect(linksToOpen(nodes, ["empty"])).toEqual([]);
        expect(linksToOpen(nodes, ["onlyBad"])).toEqual([]);
    });
});

describe("idsInScreenOrder", () => {
    it("reorders the selection into screen order and keeps unknown ids at the end", () => {
        expect(idsInScreenOrder(["c", "a", "z", "b"], ["a", "b", "c"])).toEqual(["a", "b", "c", "z"]);
    });
});

describe("openCommands", () => {
    it("names a single link without a count", () => {
        expect(openCommands(nodes, ["loose"])).toMatchObject({
            tabsLabel: "Open in new tab",
            windowLabel: "Open in new window",
            enabled: true,
            urls: ["https://loose.example/"],
            fallbackUrl: null,
        });
    });

    it("keeps a single link enabled when its address cannot be opened, so the click can say why", () => {
        expect(openCommands(nodes, ["bad"])).toMatchObject({
            tabsLabel: "Open in new tab",
            windowLabel: "Open in new window",
            enabled: true,
            urls: [],
            fallbackUrl: "javascript:alert(1)",
        });
    });

    it("counts the links a folder will open, and omits the number when that is one", () => {
        expect(openCommands(nodes, ["work"])).toMatchObject({
            tabsLabel: "Open all (2)",
            windowLabel: "Open all (2) in new window",
            enabled: true,
        });
        expect(openCommands(nodes, ["nested"])).toMatchObject({
            tabsLabel: "Open all",
            windowLabel: "Open all in new window",
            enabled: true,
            urls: ["https://deep.example/"],
        });
    });

    it("counts every link several selected items will open, including when only one can be opened", () => {
        expect(openCommands(nodes, ["loose", "work"])).toMatchObject({
            tabsLabel: "Open all (3)",
            windowLabel: "Open all (3) in new window",
            urls: ["https://loose.example/", "https://a.example/", "https://b.example/"],
        });
        expect(openCommands(nodes, ["bad", "loose"])).toMatchObject({
            tabsLabel: "Open all (1)",
            windowLabel: "Open all (1) in new window",
            urls: ["https://loose.example/"],
        });
    });

    it("shows no number, and is disabled, when a folder will open nothing", () => {
        expect(openCommands(nodes, ["empty"])).toMatchObject({
            tabsLabel: "Open all",
            windowLabel: "Open all in new window",
            enabled: false,
            urls: [],
        });
    });
});
