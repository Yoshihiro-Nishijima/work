import type { Meta, StoryObj } from "@storybook/react";
import PrimaryButton from "../PrimaryButton";

const meta = {
	component: PrimaryButton,
} satisfies Meta<typeof PrimaryButton>;
export default meta;
type Story = StoryObj<typeof PrimaryButton>;

export const Default: Story = {
	args: {
		children: "SAVE",
		loading: false,
		disabled: false,
	},
};
