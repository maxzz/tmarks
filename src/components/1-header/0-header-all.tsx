import { TopMenu } from "@/components/1-header/1-top-menu";
import { ViewModeToggle } from "@/components/1-header/6-view-mode-toggle";
import { SearchBar } from "@/components/1-header/6-search/0-search-bar";
import { ButtonOptions } from "./7-btn-options";
import { ButtonThemeToggle } from "./8-btn-theme-toggle";
import { UndoRedoButtons } from "./2-undo-redo-buttons";
import { NavigationButtons, ToolbarDivider } from "./3-nav-buttons";

export function Header() {
    return (
        <header className="px-2 py-1.5 bg-background border-b border-border flex items-center justify-between gap-4">
            <div className="shrink-0 flex items-center gap-1">
                <TopMenu />
                <ToolbarDivider />
                <NavigationButtons />
                <ToolbarDivider />
                <UndoRedoButtons />
            </div>

            <div className="min-w-0 max-w-xl flex-1">
                <SearchBar />
            </div>

            <div className="shrink-0 flex items-center gap-2">
                <ViewModeToggle />
                <ButtonOptions />
                <ButtonThemeToggle />
            </div>
        </header>
    );
}
