import { type Atom, type WritableAtom, useAtomValue, useSetAtom } from "jotai";
import { ArrowLeft, ArrowRight, ArrowUp, type LucideIcon } from "lucide-react";
import { Button } from "@/ui/shadcn/button";
import { focusBookmarksArea } from "@/components/2-main/0-all-main/8-bookmark-ui-helpers";
import { canGoBackAtom, canGoForwardAtom, canGoUpAtom, goBackAtom, goForwardAtom, goUpAtom } from "@/store/navigation";

/** Up to the parent folder, then Back and Forward over the selection history. Each is disabled when there is nowhere to go. */
export function NavigationButtons() {
    return (
        <div className="flex items-center gap-0.5">
            <NavigationButton label="Up to parent folder" shortcut="Alt+Up" icon={ArrowUp} enabledAtom={canGoUpAtom} commandAtom={goUpAtom} />
            <NavigationButton label="Back" shortcut="Alt+Left" icon={ArrowLeft} enabledAtom={canGoBackAtom} commandAtom={goBackAtom} />
            <NavigationButton label="Forward" shortcut="Alt+Right" icon={ArrowRight} enabledAtom={canGoForwardAtom} commandAtom={goForwardAtom} />
        </div>
    );
}

function NavigationButton({ label, shortcut, icon: Icon, enabledAtom, commandAtom }: {
    label: string;
    shortcut: string;
    icon: LucideIcon;
    enabledAtom: Atom<boolean>;
    commandAtom: WritableAtom<null, [], void>;
}) {
    const enabled = useAtomValue(enabledAtom);
    const run = useSetAtom(commandAtom);

    return (
        <Button
            className="size-6 rounded"
            variant="ghost"
            size="icon"
            title={`${label} (${shortcut})`}
            aria-label={label}
            disabled={!enabled}
            onClick={() => {
                run();
                // Focus goes back to the panels, so the arrow keys and the shortcuts keep working after a click.
                focusBookmarksArea();
            }}
            type="button"
        >
            <Icon className="size-3.5" />
        </Button>
    );
}
