import type { Meta, StoryObj } from "@storybook/react";
import { type ComponentProps, useEffect, useState } from "react";

import { MagnificationSlider } from "../MagnificationSlider";

type Props = ComponentProps<typeof MagnificationSlider>;
const MockMagnificationSlider = (props: Props): JSX.Element => {
	const [magnification, setMagnification] = useState(props.magnification);

	/**  Slider 操作時イベント */
	const handleChangeMapSlider = (
		event: Event,
		newValue: number | number[],
	): void => {
		setMagnification(
			(Array.isArray(newValue) ? newValue[0] : newValue) /
				(props.displayValueFactor ?? 100),
		);
	};

	/** Slider +ボタンクリック時イベント */
	const handleOnClickMapSliderAdd = (
		event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		if (magnification >= props.maxValue) return;
		setMagnification(magnification + props.increment);
	};

	/**  Slider -ボタンクリック時イベント */
	const handleOnCkickMapSliderRemove = (
		event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		if (magnification <= props.minValue) return;
		setMagnification(magnification - props.increment);
	};

	useEffect(() => {
		setMagnification(props.magnification);
	}, [props.magnification]);

	return (
		<MagnificationSlider
			sx={props.sx}
			maxValue={props.maxValue}
			minValue={props.minValue}
			increment={props.increment}
			magnification={magnification}
			displayValueFactor={props.displayValueFactor}
			strMagnificationSymbol={props.strMagnificationSymbol}
			valueLabelDisplay={props.valueLabelDisplay}
			handleChangeSliderEvent={handleChangeMapSlider}
			handleOnClickAddEvent={handleOnClickMapSliderAdd}
			handleOnClickRemoveEvent={handleOnCkickMapSliderRemove}
		/>
	);
};

const meta = {
	component: MockMagnificationSlider,
} satisfies Meta<typeof MagnificationSlider>;

export default meta;
type Story = StoryObj<typeof MockMagnificationSlider>;

export const Default: Story = {
	args: {
		sx: {
			height: 200,
			width: 50,
			position: "absolute",
			right: "2%",
			bottom: "7%",
			background: "rgba(0, 0, 0, 0.5)",
			color: "white",
			textAlign: "center",
			borderRadius: "5px",
			padding: "7px",
			zIndex: 20,
		},
		magnification: 50,
		displayValueFactor: 1,
		strMagnificationSymbol: "x",
		valueLabelDisplay: "auto",
		maxValue: 100,
		minValue: 1,
		increment: 10,
	},
	argTypes: {
		displayValueFactor: {
			control: { type: "number", min: 1 },
		},
		valueLabelDisplay: {
			options: ["on", "off", "auto"],
			control: { type: "inline-radio" },
		},
	},
};
