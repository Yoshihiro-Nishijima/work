import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useState } from "react";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";
import { ErrorDialog } from "../ErrorDialog";

type Props = {
	open: boolean;
	onClose: () => void;
	message?: ErrorMessage | string;
	title?: string;
	position?: { x: number; y: number };
	width?: number;
};

const MockErrorDialog = (props: Props): JSX.Element => {
	const [isOpenDialog, setIsOpenDialog] = useState(true);
	useEffect(() => {
		setIsOpenDialog(props.open);
	}, [props.open]);
	const handleDialogClose = () => {
		setIsOpenDialog(!props.open);
	};

	return (
		<ErrorDialog
			open={isOpenDialog}
			onClose={handleDialogClose}
			message={props.message}
			title={props.title}
			position={props.position}
			width={props.width}
		/>
	);
};

const meta = {
	component: MockErrorDialog,
} satisfies Meta<typeof MockErrorDialog>;
export default meta;
type Story = StoryObj<typeof MockErrorDialog>;

export const Default: Story = {
	args: {
		title: "test title",
		message: "test message",
		open: true,
		width: 450,
		position: { x: 0, y: 0 },
	},
	argTypes: {
		title: {
			description: "表示タイトルを指定",
		},
		message: {
			description: "表示メッセージを指定",
		},
		open: {
			description: "ダイアログの表示・非表示を指定",
		},
		position: {
			description: "ダイアログの表示位置を指定",
		},
		width: {
			description: "ダイアログの幅を指定",
		},
	},
};
