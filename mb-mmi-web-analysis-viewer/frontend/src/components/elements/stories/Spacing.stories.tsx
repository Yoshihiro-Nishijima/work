import { Box, Button } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentProps } from "react";

import { Spacing } from "../Spacing";

type Props = ComponentProps<typeof Spacing>;
const MockSpacing = (props: Props): JSX.Element => {
	return (
		<>
			<Box display="flex">
				<Button variant="contained">ボタン1</Button>
				<Spacing mx={props.mx} />
				<Button variant="contained">ボタン2</Button>
				ボタン1、ボタン2の間にX軸方向のスペーシング挿入
			</Box>
			<Box>
				<Spacing my={props.my} />
				<Button variant="contained">ボタン3</Button>
				ボタン1、ボタン3の間にY軸方向のスペーシング挿入
			</Box>
		</>
	);
};

const meta = {
	component: MockSpacing,
} satisfies Meta<typeof Spacing>;

export default meta;
type Story = StoryObj<typeof MockSpacing>;

export const Default: Story = {
	args: {
		mx: 0,
		my: 0,
	},
};
