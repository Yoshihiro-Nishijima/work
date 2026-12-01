import type { Meta, StoryObj } from "@storybook/react";
import SecondaryButton from "../SecondaryButton";

const meta = {
	component: SecondaryButton,
} satisfies Meta<typeof SecondaryButton>;
export default meta;
type Story = StoryObj<typeof SecondaryButton>;

export const Default: Story = {
	args: {
		children: "CANCEL",
		disabled: false,
	},
};
