import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useState } from "react";

import { NumberInput, type NumberInputProp } from "../NumberInput";

type Props = Omit<NumberInputProp, "setNum">;
const NumberInputMock = (props: Props): JSX.Element => {
	const [num, setNum] = useState(props.num);

	useEffect(() => {
		setNum(props.num);
	}, [props.num]);

	return (
		<NumberInput
			num={num}
			setNum={setNum}
			step={props.step}
			min={props.min}
			max={props.max}
			decimalPlaces={props.decimalPlaces}
			sx={props.sx}
			disabled={props.disabled}
		/>
	);
};

const meta = {
	component: NumberInputMock,
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof NumberInputMock>;

export const Default: Story = {
	args: {
		num: 0,
		step: 1,
		min: 0,
		max: 100,
		decimalPlaces: 0,
		sx: {},
		disabled: false,
	},
};
