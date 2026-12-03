import { MagnificationSlider } from "~/components/elements/MagnificationSlider";

import { useAnalysisMapInfo } from "../hooks/useMapInfo";
import {
	MAP_MAX_OPERATION_SCALE,
	MAP_MIN_OPERATION_SCALE,
	MAP_SCALE_TABLE,
	useAnalysisMapSliderInfo,
} from "../hooks/useMapSliderInfo";

/** MapScaleの画面下端からの位置(px) */
export const SCALE_SLIDER_BOTTOM_HEIGHT = 50;
/** Map controlsの画面右端からの位置(px) */
export const MAP_CONTROL_RIGHT_INSET = 8;
/** Map sliderの幅(px) */
export const MAP_SLIDER_WIDTH = 40;
/** Map sliderの画面下端からの位置(px) */
export const MAP_SLIDER_BOTTOM_HEIGHT = 8;
/** Map sliderの高さ(px) */
export const MAP_SLIDER_HEIGHT = 112;
/** MapScaleとMap sliderの間隔(px) */
export const MAP_SCALE_GAP = 8;
/** MapScaleの画面右端からの位置(px) */
export const MAP_SCALE_RIGHT =
	MAP_CONTROL_RIGHT_INSET + MAP_SLIDER_WIDTH + MAP_SCALE_GAP;
/** ColorMapのOverlay幅(px) */
export const MAP_COLOR_MAP_WIDTH = 96;
/** Map右端からColorMap Overlayまでの位置(px) */
export const MAP_COLOR_MAP_RIGHT = MAP_SCALE_RIGHT + MAP_SCALE_GAP / 2;
/** PositionButtonとMap controlsの間隔(px) */
export const MAP_POSITION_BUTTON_GAP = 8;
/** PositionButton用の予約高さ(px) */
export const MAP_POSITION_BUTTON_RESERVED_HEIGHT = 48;
/** Map controls上のColorMapの最大高さ(px) */
export const MAP_COLOR_MAP_MAX_HEIGHT = 300;
/** HeatMap toolbar下端からのColorMap開始位置(px) */
export const MAP_COLOR_MAP_TOP = 48;
/** MapScaleとColorMap下部のSettingとの間隔を含む下端位置(px) */
export const MAP_COLOR_MAP_BOTTOM = 68;
/** PositionButtonの下端位置(px) */
export const MAP_POSITION_BUTTON_BOTTOM =
	MAP_SLIDER_BOTTOM_HEIGHT + MAP_SLIDER_HEIGHT + MAP_POSITION_BUTTON_GAP;

interface mapSliderProps {
	minScale?: number;
	maxScale?: number;
}
/**
 * Map Slider表示
 * @returns MapSliderコンポーネント
 */
export const MapSlider = ({
	minScale = MAP_MIN_OPERATION_SCALE,
	maxScale = MAP_MAX_OPERATION_SCALE,
}: mapSliderProps): JSX.Element => {
	const { setScale } = useAnalysisMapInfo();
	const { mapOperationScale, setMapOperationScale } =
		useAnalysisMapSliderInfo();

	/** Slider 設定初期値 */
	const incrementMagnification = 1;

	/**  Slider 操作時イベント */
	const handleChangeMapSlider = (
		_event: Event,
		newValue: number | number[],
	): void => {
		// ViewPort上のscale
		setScale(
			MAP_SCALE_TABLE[(Array.isArray(newValue) ? newValue[0] : newValue) - 1],
		);
		// Slider管理のScale
		setMapOperationScale(Array.isArray(newValue) ? newValue[0] : newValue);
	};

	/** Slider +ボタンクリック時イベント */
	const handleOnClickMapSliderAdd = (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		if (mapOperationScale >= maxScale) return;

		// ViewPort上のscale
		setScale(MAP_SCALE_TABLE[mapOperationScale + incrementMagnification - 1]);
		// Slider管理のScale
		setMapOperationScale(mapOperationScale + incrementMagnification);
	};
	/**  Slider -ボタンクリック時イベント */
	const handleOnCkickMapSliderRemove = (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		if (mapOperationScale <= minScale) return;

		// ViewPort上のscale
		setScale(MAP_SCALE_TABLE[mapOperationScale - incrementMagnification - 1]);
		// Slider管理のScale
		setMapOperationScale(mapOperationScale - incrementMagnification);
	};
	/** Sliderの表示位置とAnalysis Viewer内のコンパクトな寸法 */
	const mapSliderSx = {
		right: `${MAP_CONTROL_RIGHT_INSET}px`,
		bottom: `${MAP_SLIDER_BOTTOM_HEIGHT}px`,
		width: MAP_SLIDER_WIDTH,
		height: MAP_SLIDER_HEIGHT,
		padding: "4px",
	};

	return (
		<MagnificationSlider
			sx={mapSliderSx}
			compact
			maxValue={MAP_MAX_OPERATION_SCALE}
			minValue={minScale}
			increment={incrementMagnification}
			magnification={mapOperationScale}
			displayValueFactor={1}
			strMagnificationSymbol="x"
			handleChangeSliderEvent={handleChangeMapSlider}
			handleOnClickAddEvent={handleOnClickMapSliderAdd}
			handleOnClickRemoveEvent={handleOnCkickMapSliderRemove}
		/>
	);
};
