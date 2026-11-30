import { useAtomValue, useSetAtom } from "jotai";
import { Button } from "@/ui/shadcn/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/shadcn/dialog";

import { focusBookmarksArea } from "../2-main/0-all-main/8-bookmark-ui-helpers";
import { clearDialogOpenAtom } from "@/store/store/a-bookmarks-atoms";
import { cancelClearAtom, confirmClearAtom } from "@/store/store/a-bookmarks-actions";

/** Confirms removing every bookmark and folder. */
export function Dialog_ClearAllBookmarks() {
    const open = useAtomValue(clearDialogOpenAtom);
    const cancel = useSetAtom(cancelClearAtom);
    const confirm = useSetAtom(confirmClearAtom);

    return (
        <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) cancel(); }}>
            <DialogContent className="p-0! max-w-sm! gap-0!" aria-describedby={CLEAR_CONTENT_ID} modal onCloseAutoFocus={(e) => { e.preventDefault(); focusBookmarksArea(); }}>
                <DialogHeader className="px-4 py-3 text-left border-b gap-0">
                    <DialogTitle className="text-sm">
                        Clear all bookmarks?
                    </DialogTitle>
                </DialogHeader>

                <div id={CLEAR_CONTENT_ID} className="px-4 py-3 text-xs text-foreground/90 leading-5">
                    Every bookmark and folder will be removed. Save the bookmarks first if you want to keep them.
                </div>

                <DialogFooter className="px-4 py-3 flex flex-row justify-end gap-2">
                    <Button type="button" variant="outline" onClick={cancel}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={() => confirm()}>
                        Clear all
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const CLEAR_CONTENT_ID = "clear-dialog-content";
