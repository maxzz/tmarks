import { type ReactNode } from "react";
import { useAtomValue } from "jotai";
import { useSnapshot } from "valtio";
import { appSettings } from "@/store/1-ui-settings";
import { matchRanges, searchTermsAtom } from "@/store/search";

/** Text with the parts that match the search query marked, unless the "Highlight search matches" option is off. */
export function HighlightedText({ text }: { text: string; }) {
    const { highlightSearchMatches } = useSnapshot(appSettings);
    const terms = useAtomValue(searchTermsAtom);

    const ranges = highlightSearchMatches ? matchRanges(text, terms) : [];
    if (ranges.length === 0) {
        return <>{text}</>;
    }

    const parts: ReactNode[] = [];
    let at = 0;
    for (const [start, end] of ranges) {
        if (start > at) {
            parts.push(text.slice(at, start));
        }
        parts.push(
            <mark key={start} className={matchClass}>
                {text.slice(start, end)}
            </mark>
        );
        at = end;
    }
    if (at < text.length) {
        parts.push(text.slice(at));
    }

    return (
        <>{parts}</>
    );
}

const matchClass = "text-inherit bg-yellow-300/60 dark:bg-yellow-500/40 rounded-[2px]";
