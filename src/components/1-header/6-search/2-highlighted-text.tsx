import { type ReactNode } from "react";
import { useAtomValue } from "jotai";
import { matchRanges, searchOptionsAtom, searchTermsAtom } from "@/store/search";

/**
 * Text with the parts that match the search query marked, unless the "Highlight matches" option is off or the
 * search does not look in this `field`.
 */
export function HighlightedText({ text, field }: { text: string; field: "title" | "url"; }) {
    const { highlightMatches, searchIn } = useAtomValue(searchOptionsAtom);
    const terms = useAtomValue(searchTermsAtom);

    const isMarked = highlightMatches && (searchIn === "both" || searchIn === field);
    const ranges = isMarked ? matchRanges(text, terms) : [];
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
