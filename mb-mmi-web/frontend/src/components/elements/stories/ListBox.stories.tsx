import type { Meta, StoryObj } from "@storybook/react";
import { type ComponentProps, useEffect, useState } from "react";

import { ListBox } from "../ListBox";

const MockListBox = (props: ComponentProps<typeof ListBox>): JSX.Element => {
	const [text, setText] = useState(props.text);

	useEffect(() => {
		setText(props.text);
	}, [props.text]);

	return (
		<ListBox
			text={text}
			setText={setText}
			label={props.label}
			selectOptions={props.selectOptions}
			sx={props.sx}
			isReadonly={props.isReadonly}
		/>
	);
};

const meta = {
	component: MockListBox,
} satisfies Meta<typeof MockListBox>;
export default meta;
type Story = StoryObj<typeof MockListBox>;

export const Default: Story = {
	args: {
		label: "",
		text: "",
		selectOptions: ["Number1", "Number2", "Number3"],
		sx: { width: "150px" },
		isReadonly: false,
	},
};
