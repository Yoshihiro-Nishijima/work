import type { Meta, StoryObj } from "@storybook/react";

import { LabeledFormGrid } from "../LabeledFormGrid";

const meta = {
	component: LabeledFormGrid,
} satisfies Meta<typeof LabeledFormGrid>;

export default meta;
type Story = StoryObj<typeof LabeledFormGrid>;

export const Default: Story = {
	args: {
		label: "label",
		children: "Example",
	},
};
