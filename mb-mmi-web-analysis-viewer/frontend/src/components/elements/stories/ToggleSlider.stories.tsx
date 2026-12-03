import CrisisAlertIcon from "@mui/icons-material/CrisisAlert";
import ImageIcon from "@mui/icons-material/Image";
import type { Meta, StoryObj } from "@storybook/react";
import { type ComponentProps, useEffect, useState } from "react";

import { ToggleSlider } from "../ToggleSlider";

type Props = Omit<
	ComponentProps<typeof ToggleSlider>,
	"handleChangeToggleEvent" | "handleChangeSliderEvent"
>;

const ToggleSliderMock = (props: Props): JSX.Element => {
	const [isSelected, setIsSelected] = useState(props.isSelected);
	const [toggleValue, setToggleValue] = useState(props.toggleValue);
	const [sliderValue, setSliderValue] = useState(props.sliderValue);

	useEffect(() => {
		setIsSelected(props.isSelected);
	}, [props.isSelected]);

	useEffect(() => {
		setSliderValue(props.sliderValue);
	}, [props.sliderValue]);

	return (
		<div>
			<ToggleSlider
				title={props.title}
				toggleIcon={props.toggleIcon}
				isSelected={isSelected}
				isDisabled={props.isDisabled}
				toggleValue={props.toggleValue}
				handleChangeToggleEvent={(
					_e: React.MouseEvent,
					value: string,
				): void => {
					setIsSelected(!isSelected);
					setToggleValue(value);
				}}
				defaultValue={props.defaultValue}
				sliderValue={sliderValue}
				handleChangeSliderEvent={(
					_e: Event,
					newValue: number | number[],
				): void => {
					setSliderValue(Array.isArray(newValue) ? newValue[0] : newValue);
				}}
				isInverted={props.isInverted}
				minValue={props.minValue}
				maxValue={props.maxValue}
				step={props.step}
				sliderWidth={props.sliderWidth}
			/>
			<br />
			ToggleButton選択時のtoggleValueの値: {toggleValue}
		</div>
	);
};

const meta = {
	component: ToggleSliderMock,
} satisfies Meta<typeof ToggleSlider>;

export default meta;
type Story = StoryObj<typeof ToggleSliderMock>;

export const Default: Story = {
	args: {
		title: "Defect",
		toggleIcon: <CrisisAlertIcon />,
		isSelected: true,
		isDisabled: false,
		toggleValue: "Defect",
		defaultValue: 20,
		sliderValue: 20,
		isInverted: false,
		minValue: 0,
		maxValue: 100,
		step: 1,
		sliderWidth: 120,
	},
	argTypes: {
		title: {
			description: "タイトル",
		},
		toggleIcon: {
			options: ["CrisisAlertIcon", "ImageIcon"],
			control: { type: "inline-radio" },
			mapping: {
				CrisisAlertIcon: <CrisisAlertIcon />,
				ImageIcon: <ImageIcon />,
			},
			description: "アイコン",
		},
		isSelected: {
			description:
				"True:ON, チェックマーク表示  \nFalse:OFF, チェックマーク非表示",
		},
		toggleValue: {
			description: "項目",
		},
		isDisabled: {
			description: "True:非活性  \nFalse:活性",
		},
		defaultValue: {
			description: "初期値  \n0~100",
		},
		sliderValue: {
			description: "現在の値  \n0~100",
		},
		isInverted: {
			control: { type: "boolean" },
			description: "True: 濃度(0で非表示)  \nFalse: 透過率(0で完全表示)",
			table: {
				defaultValue: { summary: "false" },
			},
		},
		minValue: {
			description: "最小値",
			table: {
				defaultValue: { summary: "0" },
			},
		},
		maxValue: {
			description: "最大値",
			table: {
				defaultValue: { summary: "100" },
			},
		},
		step: {
			description: "ステップ値",
			table: {
				defaultValue: { summary: "1" },
			},
		},
		sliderWidth: {
			description: "スライダーの幅",
			table: {
				defaultValue: { summary: "120" },
			},
		},
	},
};
