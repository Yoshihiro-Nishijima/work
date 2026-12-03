import type { Meta, StoryObj } from "@storybook/react";

import { TitleBar } from "../TitleBar";

const meta = {
	component: TitleBar,
} satisfies Meta<typeof TitleBar>;

export default meta;
type Story = StoryObj<typeof TitleBar>;

export const Default: Story = {
	args: {
		title: "TitleSample",
	},
};
