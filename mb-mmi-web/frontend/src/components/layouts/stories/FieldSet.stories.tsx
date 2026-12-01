import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentProps } from "react";

import { Fieldset } from "../FieldSet";

type Props = ComponentProps<typeof Fieldset>;
const MockFieldset = (props: Props): JSX.Element => {
	return (
		<Fieldset legend={props.legend} sx={props.sx}>
			{props.children}
		</Fieldset>
	);
};

const meta = {
	component: MockFieldset,
} satisfies Meta<typeof MockFieldset>;

export default meta;
type Story = StoryObj<typeof MockFieldset>;

export const Default: Story = {
	args: {
		legend: "",
		children: "",
		sx: { width: "150px" },
	},
};
