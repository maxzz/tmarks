import { useAtomValue, useSetAtom } from "jotai";
import { Button } from "@/ui/shadcn/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/shadcn/dialog";

import { focusBookmarksArea } from "../2-main/0-all-main/8-bookmark-ui-helpers";
import { deleteDialogOpenAtom, pendingDeleteIdsAtom } from "@/store/store/a-bookmarks-atoms";
import { cancelDeleteAtom, confirmDeleteAtom } from "@/store/store/a-bookmarks-actions";

/** Confirms deleting the selected items. Deleting a folder also deletes everything inside it. */
export function Dialog_DeleteItems() {
    const open = useAtomValue(deleteDialogOpenAtom);
    const ids = useAtomValue(pendingDeleteIdsAtom);
    const cancel = useSetAtom(cancelDeleteAtom);
    const confirm = useSetAtom(confirmDeleteAtom);

    const count = ids.length;
    const title = count === 1 ? "Delete this item?" : `Delete ${count} items?`;

    return (
        <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) cancel(); }}>
            <DialogContent className="p-0! max-w-sm! gap-0!" aria-describedby={DELETE_CONTENT_ID} modal onCloseAutoFocus={(e) => { e.preventDefault(); focusBookmarksArea(); }}>
                <DialogHeader className="px-4 py-3 text-left border-b gap-0">
                    <DialogTitle className="text-sm">
                        {title}
                    </DialogTitle>
                </DialogHeader>

                <div id={DELETE_CONTENT_ID} className="px-4 py-3 text-xs text-foreground/90 leading-5">
                    Folders are deleted together with everything inside them.
                </div>

                <DialogFooter className="px-4 py-3 flex flex-row justify-end gap-2">
                    <Button type="button" variant="outline" onClick={cancel}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" autoFocus onClick={() => confirm()}>
                        Delete
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const DELETE_CONTENT_ID = "delete-dialog-content";
