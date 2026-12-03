import { Box, Button } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

import { LoadingOverlay } from "../LoadingOverlay";

type Props = {
	message: string;
};

const LoadingOverlayMock = (props: Props): JSX.Element => {
	const [open, setOpen] = useState(false);

	return (
		<Box sx={{ p: 2 }}>
			<Button onClick={() => setOpen(true)}>Show Loading Overlay</Button>
			<LoadingOverlay open={open} message={props.message} />
		</Box>
	);
};

const meta = {
	component: LoadingOverlayMock,
	parameters: {
		layout: "fullscreen",
	},
} satisfies Meta<typeof LoadingOverlayMock>;

export default meta;
type Story = StoryObj<typeof LoadingOverlayMock>;

export const Default: Story = {
	args: {
		message: "Loading...",
	},
	argTypes: {
		message: {
			description: "オーバーレイに表示するメッセージを指定",
			control: { type: "text" },
		},
	},
};
