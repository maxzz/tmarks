import { type ReactNode } from "react";
import { EyeOff } from "lucide-react";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/ui/shadcn/context-menu";
import { appSettings } from "@/store/1-ui-settings";

/**
 * Right-click menu of the status bar. Today it only hides the bar. Later items will choose what the bar shows.
 */
export function StatusBarContextMenu({ children }: { children: ReactNode; }) {
    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>

            <ContextMenuContent>
                <ContextMenuItem onSelect={() => { appSettings.showStatusBar = false; }}>
                    <EyeOff />
                    Hide status bar
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    );
}
