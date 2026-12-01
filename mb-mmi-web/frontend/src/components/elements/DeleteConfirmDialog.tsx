import { Dialog, DialogActions, DialogTitle } from "@mui/material";
import PrimaryButton from "./PrimaryButton";
import SecondaryButton from "./SecondaryButton";

interface Props {
	name?: string;
	isOpen: boolean;
	onConfirmDelete: () => void;
	onCancel: () => void;
	dialogContent?: JSX.Element;
	okLabel?: string;
	cancelLabel?: string;
}

export const DeleteConfirmDialog = ({
	name,
	isOpen,
	onConfirmDelete,
	onCancel,
	dialogContent = undefined,
	okLabel = "Delete",
	cancelLabel = "Cancel",
}: Props): JSX.Element => {
	return (
		<Dialog
			open={isOpen}
			onClose={onCancel}
			aria-labelledby="confirm-dialog-title"
		>
			<DialogTitle id="confirm-dialog-title">
				Are you sure you want to delete {name}?
			</DialogTitle>
			{dialogContent}
			<DialogActions>
				<SecondaryButton onClick={onCancel}>{cancelLabel}</SecondaryButton>
				<PrimaryButton onClick={onConfirmDelete}>{okLabel}</PrimaryButton>
			</DialogActions>
		</Dialog>
	);
};
