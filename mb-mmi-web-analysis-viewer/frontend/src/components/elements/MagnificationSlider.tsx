import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import { IconButton, Slider, Stack } from "@mui/material";
import { Box, type SxProps, type Theme } from "@mui/system";

interface MagnificationSliderProps {
	sx?: SxProps<Theme>;
	maxValue: number;
	minValue: number;
	increment: number;
	magnification: number;
	displayValueFactor?: number;
	strMagnificationSymbol?: string;
	valueLabelDisplay?: "on" | "off" | "auto";
	compact?: boolean;
	handleChangeSliderEvent: (_event: Event, newValue: number | number[]) => void;
	handleOnClickAddEvent: (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	) => void;
	handleOnClickRemoveEvent: (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	) => void;
}

export const MAGNIFICATION_SLIDER_HEIGHT = 200;

export const MagnificationSlider = ({
	sx,
	maxValue,
	minValue,
	increment,
	magnification,
	displayValueFactor = 100,
	strMagnificationSymbol = "%",
	valueLabelDisplay = "off",
	compact = false,
	handleChangeSliderEvent,
	handleOnClickAddEvent,
	handleOnClickRemoveEvent,
}: MagnificationSliderProps): JSX.Element => {
	// Slider操作時のクリックイベント抑止
	const handleSuppressOnClick = (
		event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		event.stopPropagation();
	};

	const displayMagnificarion = magnification * displayValueFactor;
	const increaseButtonSx = compact
		? { height: 24, minHeight: 24, flex: "0 0 24px", padding: 0 }
		: { height: "15%", pb: 3 };
	const decreaseButtonSx = compact
		? increaseButtonSx
		: { height: "15%", pt: 3 };

	return (
		<Stack
			sx={{
				height: MAGNIFICATION_SLIDER_HEIGHT,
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
				...sx,
			}}
			className="magnificationslider"
			direction="column"
		>
			<IconButton
				sx={increaseButtonSx}
				onClick={handleOnClickAddEvent}
				data-testid="AddSlider"
			>
				<AddCircleOutlineIcon fontSize="medium" sx={{ color: "white" }} />
			</IconButton>
			<Box
				sx={
					compact
						? { height: "auto", flex: "1 1 0%", minHeight: 0 }
						: { height: "70%" }
				}
			>
				{/* スライダーセンタリング表示用のBox */}
				<Slider
					sx={
						compact
							? { height: "100%", padding: "8px 0", boxSizing: "border-box" }
							: undefined
					}
					orientation="vertical"
					aria-label="MagnificationSlider"
					valueLabelDisplay={valueLabelDisplay}
					valueLabelFormat={`${Math.floor(displayMagnificarion)}${strMagnificationSymbol}`}
					defaultValue={displayMagnificarion}
					value={displayMagnificarion}
					min={minValue}
					max={maxValue}
					step={increment}
					onChange={handleChangeSliderEvent}
					onClick={handleSuppressOnClick}
				/>
			</Box>
			<IconButton sx={decreaseButtonSx} onClick={handleOnClickRemoveEvent}>
				<RemoveCircleOutlineIcon fontSize="medium" sx={{ color: "white" }} />
			</IconButton>
		</Stack>
	);
};
