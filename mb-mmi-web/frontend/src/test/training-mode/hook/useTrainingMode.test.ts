import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useWaferMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useMapSliderInfo from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";
import {
	MAP_SCALE_TABLE,
	TRAINING_MODE_MAP_MIN_OPERATION_SCALE,
} from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";

import { useTrainingMode } from "~/features/training-mode/hooks/useTrainingMode";

const useMapSliderInfoSpy = vi.spyOn(useMapSliderInfo, "useMapSliderInfo");
const setMapOperationScale = vi.fn();
useMapSliderInfoSpy.mockReturnValue({
	mapOperationScale: 0,
	setMapOperationScale,
});

const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const setScale = vi.fn();
useMapInfoSpy.mockReturnValue({
	scale: 0,
	setScale,
	displayViewArea: {
		leftTopPoint: new Point(0, 0),
		rightBottomPoint: new Point(1, 1),
	},
	setMapDisplayPoint: vi.fn(),
	mFovDrawInfoForSFovMap: new Map(),
	updateDrawMFovPointInfos: vi.fn(),
});

const useWaferMapInfoSpy = vi.spyOn(useWaferMapInfo, "useWaferMapInfo");
const waferMapInfo = {
	chipLineThickness: 0,
	enabledWaferColorMap: true,
};

describe("useTrainingMode", () => {
	afterEach(() => {
		vi.clearAllMocks();
		useWaferMapInfoSpy.mockReset();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("TrainingMode ではない場合は何もしない ", () => {
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);
		renderHook(() => useTrainingMode(), { wrapper });
		expect(setScale).not.toBeCalled();
		expect(setMapOperationScale).not.toBeCalled();
	});

	test("WaferMap ではない場合は何もしない ", () => {
		useWaferMapInfoSpy.mockReturnValue({
			...waferMapInfo,
			enabledWaferColorMap: false,
		});

		const { result, rerender } = renderHook(() => useTrainingMode(), {
			wrapper,
		});
		result.current.setTrainingMode(true);
		rerender();
		expect(setScale).not.toBeCalled();
		expect(setMapOperationScale).not.toBeCalled();
	});

	test("TrainingMode で WaferMap 表示の場合はScaleを設定 ", () => {
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);
		const { result, rerender } = renderHook(() => useTrainingMode(), {
			wrapper,
		});
		result.current.setTrainingMode(true);
		rerender();
		expect(setScale).toBeCalledWith(
			MAP_SCALE_TABLE[TRAINING_MODE_MAP_MIN_OPERATION_SCALE - 1],
		);
		expect(setMapOperationScale).toBeCalledWith(
			TRAINING_MODE_MAP_MIN_OPERATION_SCALE,
		);
	});

	test("setTrainingModeの確認", () => {
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);
		const { result } = renderHook(() => useTrainingMode(), { wrapper });
		act(() => {
			result.current.setTrainingMode(true);
		});
		expect(result.current.isTrainingMode).toStrictEqual(true);
	});
});
