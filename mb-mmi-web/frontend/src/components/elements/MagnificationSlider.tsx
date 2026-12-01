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
				sx={{ height: "15%", pb: 3 }}
				onClick={handleOnClickAddEvent}
				data-testid="AddSlider"
			>
				<AddCircleOutlineIcon fontSize="medium" sx={{ color: "white" }} />
			</IconButton>
			<Box sx={{ height: "70%" }}>
				{/* スライダーセンタリング表示用のBox */}
				<Slider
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
			<IconButton
				sx={{ height: "15%", pt: 3 }}
				onClick={handleOnClickRemoveEvent}
			>
				<RemoveCircleOutlineIcon fontSize="medium" sx={{ color: "white" }} />
			</IconButton>
		</Stack>
	);
};
