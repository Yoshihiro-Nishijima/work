import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as MagnificationSlider from "~/components/elements/MagnificationSlider";
import {
	MapSlider,
	SCALE_SLIDER_BOTTOM_HEIGHT,
	SCALE_SLIDER_RIGHT_WIDTH,
} from "~/features/integrated-viewer-map/components/MapSlider";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useMapSliderInfo from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";
import {
	MAP_MAX_OPERATION_SCALE,
	MAP_MIN_OPERATION_SCALE,
	MAP_SCALE_TABLE,
} from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";

const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const setScale = vi.fn();
useMapInfoSpy.mockReturnValue({
	scale: 1,
	setScale,
	displayViewArea: {
		leftTopPoint: new Point(0, 0),
		rightBottomPoint: new Point(1, 1),
	},
	setMapDisplayPoint: vi.fn(),
	mFovDrawInfoForSFovMap: new Map(),
	updateDrawMFovPointInfos: vi.fn(),
});

const useMapSliderInfoSpy = vi.spyOn(useMapSliderInfo, "useMapSliderInfo");
const setMapOperationScale = vi.fn();
const overMapOperationScale = MAP_MAX_OPERATION_SCALE + 10;
const withinMapOperationScale = MAP_MAX_OPERATION_SCALE - 10;
const withinMinMapOperationScale = MAP_MIN_OPERATION_SCALE - 10;

const magnificationSliderSpy = vi.spyOn(
	MagnificationSlider,
	"MagnificationSlider",
);
magnificationSliderSpy.mockReturnValue(<div>MagnificationSlider</div>);

//MapSliderのプライベート変数
const mpaSliderSx = {
	right: `${SCALE_SLIDER_RIGHT_WIDTH}px`,
	bottom: `${SCALE_SLIDER_BOTTOM_HEIGHT}px`,
};
const incrementMagnification = 1;

const expectHandleChangeSliderEvent = (
	handler: (event: Event, newValue: number | number[]) => void,
) => {
	// handleChangeMapSlider の検証
	const newValue = 10;
	const newValueArray = [10];
	handler(new Event(""), newValue);
	expect(setScale).toBeCalledWith(MAP_SCALE_TABLE[newValue - 1]);
	expect(setMapOperationScale).toBeCalled();
	expect(setMapOperationScale).toBeCalledWith(newValue);

	handler(new Event(""), newValueArray);
	expect(setScale).toBeCalledWith(MAP_SCALE_TABLE[newValueArray[0] - 1]);
	expect(setMapOperationScale).toBeCalled();
	expect(setMapOperationScale).toBeCalledWith(newValueArray[0]);
};

const expectHandleOnClickAddEvent = (
	handler: (e: React.MouseEvent<HTMLElement, MouseEvent>) => void,
	mapOperationScale: number,
	isOver: boolean,
) => {
	// handleOnClickMapSliderAdd の検証
	const e = new MouseEvent("click") as unknown as React.MouseEvent<
		HTMLButtonElement,
		MouseEvent
	>;
	handler(e);
	if (isOver) {
		expect(setScale).not.toBeCalled();
		expect(setMapOperationScale).not.toBeCalled();
		return;
	}
	expect(setScale).toBeCalledWith(
		MAP_SCALE_TABLE[mapOperationScale + incrementMagnification - 1],
	);
	expect(setMapOperationScale).toBeCalledWith(
		mapOperationScale + incrementMagnification,
	);
};

const expectHandleOnClickRemoveEvent = (
	handler: (e: React.MouseEvent<HTMLElement, MouseEvent>) => void,
	mapOperationScale: number,
	isUnder: boolean,
) => {
	// handleOnClickMapSliderRemove の検証
	const e = new MouseEvent("click") as unknown as React.MouseEvent<
		HTMLButtonElement,
		MouseEvent
	>;
	handler(e);
	if (isUnder) {
		expect(setScale).not.toBeCalled();
		expect(setMapOperationScale).not.toBeCalled();
		return;
	}
	expect(setScale).toBeCalledWith(
		MAP_SCALE_TABLE[mapOperationScale - incrementMagnification - 1],
	);
	expect(setMapOperationScale).toBeCalledWith(
		mapOperationScale - incrementMagnification,
	);
};

describe("MapSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useMapSliderInfoSpy.mockReset();
	});

	test("MapSlider表示 パラメータ指定省略", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: withinMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component with mocked MagnificationSlider
		const { queryByText } = render(<MapSlider />);
		// Assert: mocked MagnificationSlider is rendered
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expect(childMagnificationSlider.sx).toStrictEqual(mpaSliderSx);
		expect(childMagnificationSlider.minValue).toEqual(MAP_MIN_OPERATION_SCALE);
		expect(childMagnificationSlider.maxValue).toEqual(MAP_MAX_OPERATION_SCALE);
		expect(childMagnificationSlider.magnification).toEqual(
			withinMapOperationScale,
		);
		expect(childMagnificationSlider.increment).toEqual(incrementMagnification);
		expect(childMagnificationSlider.displayValueFactor).toEqual(1);
		expect(childMagnificationSlider.strMagnificationSymbol).toEqual("x");
		// handler関連は別のテストで検証
	});

	test("MapSlider表示 パラメータ指定あり", () => {
		const minValue = 10;
		const maxValue = 50;
		const mapOperationScale = 30;
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component with explicit props and mocked MagnificationSlider
		const { queryByText } = render(
			<MapSlider minScale={minValue} maxScale={maxValue} />,
		);
		// Assert: mocked MagnificationSlider is rendered
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expect(childMagnificationSlider.sx).toStrictEqual(mpaSliderSx);
		expect(childMagnificationSlider.minValue).toEqual(minValue);
		//Maxは実装上、固定値
		expect(childMagnificationSlider.maxValue).toEqual(MAP_MAX_OPERATION_SCALE);
		expect(childMagnificationSlider.increment).toEqual(incrementMagnification);
		expect(childMagnificationSlider.magnification).toEqual(mapOperationScale);
		expect(childMagnificationSlider.displayValueFactor).toEqual(1);
		expect(childMagnificationSlider.strMagnificationSymbol).toEqual("x");
		// handler関連は別のテストで検証
	});

	test("MapSlider Slider操作", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: withinMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleChangeSliderEvent(
			childMagnificationSlider.handleChangeSliderEvent,
		);
	});

	test("MapSlider Slider操作(+ボタン. 範囲内)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: withinMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickAddEvent(
			childMagnificationSlider.handleOnClickAddEvent,
			withinMapOperationScale,
			false,
		);
	});

	test("MapSlider Slider操作(+ボタン. 上限)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: MAP_MAX_OPERATION_SCALE,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickAddEvent(
			childMagnificationSlider.handleOnClickAddEvent,
			MAP_MAX_OPERATION_SCALE,
			true,
		);
	});

	test("MapSlider Slider操作(+ボタン. 上限より大きい)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: overMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickAddEvent(
			childMagnificationSlider.handleOnClickAddEvent,
			overMapOperationScale,
			true,
		);
	});

	test("MapSlider Slider操作(-ボタン. 範囲内)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: withinMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickRemoveEvent(
			childMagnificationSlider.handleOnClickRemoveEvent,
			withinMapOperationScale,
			false,
		);
	});

	test("MapSlider Slider操作(-ボタン. 下限)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: MAP_MIN_OPERATION_SCALE,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickRemoveEvent(
			childMagnificationSlider.handleOnClickRemoveEvent,
			MAP_MIN_OPERATION_SCALE,
			true,
		);
	});

	test("MapSlider Slider操作(-ボタン. 下限未満)", () => {
		useMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: withinMinMapOperationScale,
			setMapOperationScale,
		});
		// Arrange: render component and assert mocked child exists
		const { queryByText } = render(<MapSlider />);
		expect(queryByText("MagnificationSlider")).not.toBeNull();

		const childMagnificationSlider = magnificationSliderSpy.mock.calls[0][0];
		expectHandleOnClickRemoveEvent(
			childMagnificationSlider.handleOnClickRemoveEvent,
			withinMinMapOperationScale,
			true,
		);
	});
});
