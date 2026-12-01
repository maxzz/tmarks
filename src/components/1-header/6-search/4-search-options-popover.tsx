import { useId } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { SlidersHorizontal } from "lucide-react";
import { classNames } from "@/utils";
import { type SearchOptions, searchOptionsAtom, setSearchOptionsAtom } from "@/store/search";
import { InputGroupButton } from "@/ui/shadcn/input-group";
import { Label } from "@/ui/shadcn/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/shadcn/popover";
import { RadioGroup, RadioGroupItem } from "@/ui/shadcn/radio-group";
import { Switch } from "@/ui/shadcn/switch";

/** The search bar button that opens the search options. Each option is an entry of `OPTION_ITEMS`. */
export function Button_SearchOptions() {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <InputGroupButton className="size-5 text-muted-foreground" size="icon-xs" title="Search options" aria-label="Search options">
                    <SlidersHorizontal className="size-3" />
                </InputGroupButton>
            </PopoverTrigger>

            {/* The popover is portaled, but its clicks still bubble through React to InputGroupAddon, which would move focus to the input and close it. */}
            <PopoverContent className="w-60 gap-3" align="end" onClick={(e) => e.stopPropagation()}>
                <div className="font-medium">
                    Search options
                </div>

                {OPTION_ITEMS.map(
                    (item) => item.kind === "switch"
                        ? <Option_Switch key={item.key} item={item} />
                        : <Option_Choice key={item.key} item={item} />
                )}
            </PopoverContent>
        </Popover>
    );
}

//---------------------------------------------------------------------------
// Option items. A switch for a boolean option, a group of radio buttons for an option with a few values.

type BooleanKey = { [K in keyof SearchOptions]: SearchOptions[K] extends boolean ? K : never; }[keyof SearchOptions];
type ChoiceKey = Exclude<keyof SearchOptions, BooleanKey>;

interface SwitchItem {
    kind: "switch";
    key: BooleanKey;
    label: string;
    /** When given, the switch is disabled while this returns false: for options that apply only with another one. */
    isEnabled?: (options: SearchOptions) => boolean;
}

type ChoiceItem = {
    [K in ChoiceKey]: {
        kind: "choice";
        key: K;
        label: string;
        choices: readonly (readonly [label: string, value: SearchOptions[K]])[];
    };
}[ChoiceKey];

type OptionItem = SwitchItem | ChoiceItem;

const OPTION_ITEMS: readonly OptionItem[] = [
    {
        kind: "choice",
        key: "searchIn",
        label: "Search in",
        choices: [
            ["Titles and URLs", "both"],
            ["Titles only", "title"],
            ["URLs only", "url"],
        ],
    },
    {
        kind: "choice",
        key: "resultRows",
        label: "Results show",
        choices: [
            ["Title only", "title"],
            ["Title and URL", "titleAndUrl"],
        ],
    },
    {
        kind: "switch",
        key: "selectedShowsUrl",
        label: "Show URL of the selected result",
        isEnabled: (options) => options.resultRows === "title",
    },
    {
        kind: "switch",
        key: "showPath",
        label: "Show folder path",
    },
    {
        kind: "switch",
        key: "highlightMatches",
        label: "Highlight matches",
    },
];

function Option_Switch({ item }: { item: SwitchItem; }) {
    const options = useAtomValue(searchOptionsAtom);
    const setOptions = useSetAtom(setSearchOptionsAtom);
    const id = useId();
    const disabled = item.isEnabled ? !item.isEnabled(options) : false;

    return (
        <div className="flex items-center justify-between gap-4">
            <Label className={classNames("text-xs font-normal", disabled && "opacity-50")} htmlFor={id}>
                {item.label}
            </Label>

            <Switch id={id} size="sm" checked={options[item.key]} disabled={disabled} onCheckedChange={(value) => setOptions({ [item.key]: value })} />
        </div>
    );
}

function Option_Choice({ item }: { item: ChoiceItem; }) {
    const value = useAtomValue(searchOptionsAtom)[item.key];
    const setOptions = useSetAtom(setSearchOptionsAtom);
    const id = useId();

    return (
        <div className="flex flex-col gap-1.5">
            <div className="text-[0.7rem] text-muted-foreground" id={id}>
                {item.label}
            </div>

            <RadioGroup className="pl-1 gap-1.5" aria-labelledby={id} value={value} onValueChange={(next) => setOptions({ [item.key]: next })}>
                {item.choices.map(
                    ([label, choice]) => (
                        <Label className="text-xs font-normal flex items-center gap-2" key={choice}>
                            <RadioGroupItem value={choice} />
                            {label}
                        </Label>
                    )
                )}
            </RadioGroup>
        </div>
    );
}
