import { TopMenu } from "@/components/1-header/1-top-menu";
import { UndoRedoButtons } from "./2-undo-redo-buttons";
import { NavigationButtons, ToolbarDivider } from "./3-nav-buttons";

export function Header() {
    return (
        <header className="px-2 py-1.5 bg-background border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-1">
                <TopMenu />
                <ToolbarDivider />
                <NavigationButtons />
                <ToolbarDivider />
                <UndoRedoButtons />
            </div>
        </header>
    );
}
