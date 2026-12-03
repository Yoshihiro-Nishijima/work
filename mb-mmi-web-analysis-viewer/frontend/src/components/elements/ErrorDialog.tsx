import {
	Alert,
	AlertTitle,
	DialogActions,
	DialogContent,
	DialogTitle,
	Paper,
	Stack,
} from "@mui/material";
import type React from "react";
import type { ErrorMessage } from "../types/ErrorMessageType";
import SecondaryButton from "./SecondaryButton";

const DEFAULT_WIDTH = 450;
const DEFAULT_POSITION = { x: 0, y: 0 };

type ErrorDialogProps = {
	open: boolean;
	onClose: () => void;
	message?: ErrorMessage | string;
	title?: string;
	position?: { x: number; y: number };
	width?: number;
};

export const ErrorDialog: React.FC<ErrorDialogProps> = ({
	open,
	onClose,
	message,
	title,
	position = DEFAULT_POSITION,
	width = DEFAULT_WIDTH,
}) => {
	if (!open || !message) return null;
	const isString = typeof message === "string";

	return (
		<Paper
			elevation={3}
			style={{
				position: "fixed",
				left: `${position.x}px`,
				top: `${position.y}px`,
				width: width,
				maxHeight: "80vh",
				// MUIのDialogと同じくらいのz-index
				zIndex: 1300,
				padding: "16px",
			}}
		>
			<DialogTitle>{title ?? "Error"}</DialogTitle>
			<DialogContent
				dividers
				style={{
					maxHeight: "500px",
					overflowY: "auto",
				}}
			>
				<Stack spacing={2}>
					{isString && <Alert severity="error">{message}</Alert>}

					{!isString &&
						message.map((detail, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: detailは変更されることは無いので key に indexを使用可能
							<Alert severity="error" key={index}>
								<AlertTitle>{detail.loc.join(" ")}</AlertTitle>
								{detail.msg}
							</Alert>
						))}
				</Stack>
			</DialogContent>
			<DialogActions>
				<SecondaryButton onClick={onClose}>CLOSE</SecondaryButton>
			</DialogActions>
		</Paper>
	);
};
