import CheckIcon from "@mui/icons-material/Check";
import { Slider, Stack, ToggleButton, Typography } from "@mui/material";
import type { MouseEvent, ReactNode } from "react";

// Slider操作時のクリックイベント抑止
const handleSuppressOnClick = (
	event: MouseEvent<HTMLElement, globalThis.MouseEvent>,
): void => {
	event.stopPropagation();
};

export interface ToggleSliderProps {
	title: string;
	toggleIcon: ReactNode;
	isSelected: boolean;
	isDisabled: boolean;
	toggleValue: string;
	handleChangeToggleEvent: (
		event: MouseEvent<HTMLElement>,
		value: string,
	) => void;
	defaultValue: number;
	sliderValue: number;
	handleChangeSliderEvent: (_event: Event, newValue: number | number[]) => void;
	isInverted?: boolean;
	minValue?: number;
	maxValue?: number;
	step?: number;
	sliderWidth?: number;
}

const buttonSliderStyle = {
	display: "flex",
	flexDirection: "row",
	justifyContent: "start",
	alignItems: "center",
	margin: 1,
	height: 36,
	width: 260,
};

export const ToggleSlider = ({
	title,
	toggleIcon,
	isSelected,
	isDisabled,
	toggleValue,
	handleChangeToggleEvent,
	defaultValue,
	sliderValue,
	handleChangeSliderEvent,
	isInverted = false,
	minValue = 0,
	maxValue = 100,
	step = 1,
	sliderWidth = 120,
}: ToggleSliderProps): JSX.Element => {
	const convertValue = (value: number): number => {
		if (!isInverted) {
			return value;
		}

		return minValue + maxValue - value;
	};

	const convertSliderValue = (value: number | number[]): number | number[] => {
		if (Array.isArray(value)) {
			return value.map(convertValue);
		}

		return convertValue(value);
	};

	const handleChangeSlider = (
		event: Event,
		newValue: number | number[],
	): void => {
		handleChangeSliderEvent(event, convertSliderValue(newValue));
	};

	const displayDefaultValue = convertSliderValue(defaultValue);
	const displaySliderValue = convertSliderValue(sliderValue);

	return (
		<ToggleButton
			title={title}
			selected={isSelected}
			disabled={isDisabled}
			value={toggleValue}
			onChange={handleChangeToggleEvent}
			color="primary"
			sx={buttonSliderStyle}
		>
			<Stack direction="row" sx={{ alignItems: "center" }}>
				{isSelected ? (
					<CheckIcon />
				) : (
					<CheckIcon sx={{ visibility: "hidden" }} />
				)}
				{toggleIcon}
				<Typography sx={{ textTransform: "none" }}>{title}</Typography>
				<Slider
					size="small"
					sx={{
						ml: 2,
						margin: "20px",
						width: sliderWidth,
					}}
					disabled={isDisabled || !isSelected}
					defaultValue={displayDefaultValue}
					value={displaySliderValue}
					valueLabelDisplay="auto"
					min={minValue}
					max={maxValue}
					step={step}
					onChange={handleChangeSlider}
					onClick={handleSuppressOnClick}
				/>
			</Stack>
		</ToggleButton>
	);
};
