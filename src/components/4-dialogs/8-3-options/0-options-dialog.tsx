import { useId } from "react";
import { useAtom } from "jotai";
import { useSnapshot } from "valtio";
import { appSettings, WelcomeTransition } from "@/store/1-ui-settings";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/shadcn/dialog";
import { Label } from "@/ui/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/shadcn/select";
import { Switch } from "@/ui/shadcn/switch";
import { isOpenOptionsDialogAtom } from "./9-types-options";

export function Dialog_Options() {
    const [isOpen, setIsOpen] = useAtom(isOpenOptionsDialogAtom);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="p-0! max-w-sm! gap-0!">
                <DialogHeader className="px-4 py-3 text-left border-b gap-0">
                    <DialogTitle className="text-sm">
                        Options
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Application settings
                    </DialogDescription>
                </DialogHeader>

                <div className="px-4 py-4 flex flex-col gap-4">
                    <Switch_ShowStatusBar />
                    <Switch_ShowItemUrls />
                    <Switch_HighlightSearchMatches />
                    <Select_WelcomeTransition />
                </div>
            </DialogContent>
        </Dialog>
    );
}

function Select_WelcomeTransition() {
    const { welcomeTransition } = useSnapshot(appSettings);
    const id = useId();

    return (
        <div className="flex items-center justify-between gap-4">
            <Label htmlFor={id}>
                Welcome page transition
            </Label>

            <Select value={welcomeTransition} onValueChange={(value) => { appSettings.welcomeTransition = value as WelcomeTransition; }}>
                <SelectTrigger id={id} className="min-w-36" size="sm">
                    <SelectValue />
                </SelectTrigger>

                <SelectContent position="popper" align="end">
                    {TRANSITION_ITEMS.map(
                        ([label, value]) => (
                            <SelectItem value={value} key={value}>
                                {label}
                            </SelectItem>
                        )
                    )}
                </SelectContent>
            </Select>
        </div>
    );
}

const TRANSITION_ITEMS: readonly (readonly [label: string, value: WelcomeTransition])[] = [
    ["Split into quarters", WelcomeTransition.quadrants],
    ["Sliding doors", WelcomeTransition.doors],
];

function Switch_ShowStatusBar() {
    const { showStatusBar } = useSnapshot(appSettings);
    const id = useId();

    return (
        <div className="flex items-center justify-between gap-4">
            <Label htmlFor={id}>
                Show status bar on the main page
            </Label>

            <Switch id={id} checked={showStatusBar} onCheckedChange={(checked) => { appSettings.showStatusBar = checked; }} />
        </div>
    );
}

function Switch_ShowItemUrls() {
    const { showItemUrls } = useSnapshot(appSettings);
    const id = useId();

    return (
        <div className="flex items-center justify-between gap-4">
            <Label htmlFor={id}>
                Show URLs for bookmark items
            </Label>

            <Switch id={id} checked={showItemUrls} onCheckedChange={(checked) => { appSettings.showItemUrls = checked; }} />
        </div>
    );
}

function Switch_HighlightSearchMatches() {
    const { highlightSearchMatches } = useSnapshot(appSettings);
    const id = useId();

    return (
        <div className="flex items-center justify-between gap-4">
            <Label htmlFor={id}>
                Highlight matches in search results
            </Label>

            <Switch id={id} checked={highlightSearchMatches} onCheckedChange={(checked) => { appSettings.highlightSearchMatches = checked; }} />
        </div>
    );
}
