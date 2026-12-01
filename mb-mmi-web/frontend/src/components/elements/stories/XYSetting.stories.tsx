import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useState } from "react";

import { XYSetting, type XYSettingProp } from "../XYSetting";

type Props = Omit<XYSettingProp, "setX" | "setY">;
const XYSettingMock = (props: Props): JSX.Element => {
	const [x, setX] = useState(props.x);
	const [y, setY] = useState(props.y);

	useEffect(() => {
		setX(props.x);
	}, [props.x]);

	useEffect(() => {
		setY(props.y);
	}, [props.y]);

	return (
		<XYSetting
			legend={props.legend}
			x={x}
			y={y}
			setX={setX}
			setY={setY}
			disabledX={props.disabledX}
			disabledY={props.disabledY}
			labelX={props.labelX}
			labelY={props.labelY}
			min={props.min}
			max={props.max}
			step={props.step}
			decimalPlaces={props.decimalPlaces}
			sx={props.sx}
		/>
	);
};

const meta = {
	component: XYSettingMock,
} satisfies Meta<typeof XYSetting>;

export default meta;
type Story = StoryObj<typeof XYSettingMock>;

export const Default: Story = {
	args: {
		legend: "XYSetting",
		x: 0,
		y: 0,
		disabledX: false,
		disabledY: false,
		labelX: "X",
		labelY: "Y",
		min: 0,
		max: 100,
		step: 1,
		decimalPlaces: 0,
		sx: {},
	},
};
