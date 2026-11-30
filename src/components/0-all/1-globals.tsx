import { Dialog_Confirmation } from "@/components/4-dialogs/8-1-confirmation/0-confirmation-dialog";
import { Dialog_Login } from "@/components/4-dialogs/8-2-login/0-login-dialog";
import { Dialog_Options } from "@/components/4-dialogs/8-3-options/0-options-dialog";
import { Dialog_Statistics } from "@/components/4-dialogs/8-4-statistics/0-statistics-dialog";
import { Dialog_CloseTab } from "@/components/4-dialogs/5-close-tab-dialog";
import { Dialog_EditItem } from "@/components/4-dialogs/1-edit-item-dialog";
import { Dialog_NewItem } from "@/components/4-dialogs/2-new-item-dialog";
import { Dialog_DeleteItems } from "@/components/4-dialogs/3-delete-dialog";
import { Dialog_ClearAllBookmarks } from "@/components/4-dialogs/4-clear-dialog";

export function AllDialogs() {
    return (<>
        <Dialog_Confirmation />
        <Dialog_Login />
        <Dialog_Options />
        <Dialog_Statistics />

        <Dialog_DeleteItems />
        <Dialog_ClearAllBookmarks />

        <Dialog_EditItem />
        <Dialog_NewItem />

        <Dialog_CloseTab />
    </>);
}
