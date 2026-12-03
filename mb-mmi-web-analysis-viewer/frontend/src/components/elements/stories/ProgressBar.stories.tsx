import type { Meta, StoryObj } from "@storybook/react";

import { ProgressBar } from "../ProgressBar";

const meta = {
	component: ProgressBar,
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof ProgressBar>;

export const Default: Story = {
	args: {},
};
