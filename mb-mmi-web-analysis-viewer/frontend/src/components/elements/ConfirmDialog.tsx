import { Dialog, DialogActions, DialogTitle } from "@mui/material";
import type { DialogProps } from "@mui/material";
import PrimaryButton from "./PrimaryButton";
import SecondaryButton from "./SecondaryButton";

interface Props {
	isOpen: boolean;
	onConfirm: () => void;
	onCancel: () => void;
	dialogTitle?: string;
	dialogContent?: JSX.Element;
	okLabel?: string;
	cancelLabel?: string;
	maxWidth?: DialogProps["maxWidth"];
}

export const ConfirmDialog = ({
	isOpen,
	onConfirm,
	onCancel,
	dialogTitle = undefined,
	dialogContent = undefined,
	okLabel = "OK",
	cancelLabel = "Cancel",
	maxWidth = "sm",
}: Props): JSX.Element => {
	return (
		<Dialog
			open={isOpen}
			onClose={onCancel}
			aria-labelledby="confirm-dialog-title"
			maxWidth={maxWidth}
		>
			{dialogTitle && (
				<DialogTitle id="confirm-dialog-title">{dialogTitle}</DialogTitle>
			)}
			{dialogContent}
			<DialogActions>
				<SecondaryButton onClick={onCancel}>{cancelLabel}</SecondaryButton>
				<PrimaryButton onClick={onConfirm}>{okLabel}</PrimaryButton>
			</DialogActions>
		</Dialog>
	);
};
