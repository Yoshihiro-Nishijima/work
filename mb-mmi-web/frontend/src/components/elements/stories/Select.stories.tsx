import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useState } from "react";

import { Select, type SelectProp } from "../Select";

type Props = Omit<SelectProp, "setItem">;
const MockSelect = (props: Props): JSX.Element => {
	const [item, setItem] = useState(props.item);

	useEffect(() => {
		setItem(props.item);
	}, [props.item]);

	return (
		<Select
			item={item}
			setItem={setItem}
			selectOptions={props.selectOptions}
			selectOptionsText={props.selectOptionsText}
			label={props.label}
			sx={props.sx}
			disabled={props.disabled}
			fullWidth={props.fullWidth}
			renderOption={props.renderOption}
		/>
	);
};

const meta = {
	component: MockSelect,
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof MockSelect>;

export const Default: Story = {
	args: {
		item: "Number1",
		selectOptions: ["Number1", "Number2", "Number3"],
		selectOptionsText: [],
		label: "Select",
		sx: { width: "150px" },
		disabled: false,
	},
};
