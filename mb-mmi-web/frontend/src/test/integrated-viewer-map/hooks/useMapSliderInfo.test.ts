import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import {
	MAP_MAX_OPERATION_SCALE,
	MAP_SCALE_TABLE,
	useMapSliderInfo,
} from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";

const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");

const testUseMapInfo = {
	scale: 1,
	displayViewArea: {
		leftTopPoint: new Point(),
		rightBottomPoint: new Point(),
	},
	setMapDisplayPoint: vi.fn(),
	setScale: vi.fn(),
	mFovDrawInfoForSFovMap: new Map(),
	updateDrawMFovPointInfos: vi.fn(),
	chipLineThickness: 1,
	mFovHexLineThickness: 1,
	isDrawWaferMap: true,
};

describe("useMapSlider", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("setMapOperationScale mapOperationScaleに値をセットすること", async () => {
		const scale = 2;
		const exceptMapOperationScale = 6;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		act(() => {
			result.current.setMapOperationScale(exceptMapOperationScale);
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleがMAP_SCALE_TABLE[mapOperationScale]と同じ値の場合", async () => {
		const scale = 1.15;
		const exceptMapOperationScale = 1;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });
		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleが1.05の場合(前回値の方が近似値に近い場合)", async () => {
		const scale = 1.05;
		const exceptMapOperationScale = 1;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleが1.16の場合(今回値の方が近似値に近い場合)", async () => {
		const scale = 1.16;
		const exceptMapOperationScale = 2;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleが1.075の場合(前回値と今回値の近似値が等しい場合)", async () => {
		const scale = 1.075;
		const exceptMapOperationScale = 2;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleがMAP_SCALE_TABLEの最小値未満", async () => {
		const scale = 0.5;
		const exceptMapOperationScale = 1;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});

	test("mapOperationScale scaleがMAP_SCALE_TABLEの最大値より大きい", async () => {
		const scale = MAP_SCALE_TABLE[MAP_MAX_OPERATION_SCALE - 1] + 5000;
		const exceptMapOperationScale = MAP_MAX_OPERATION_SCALE;
		useMapInfoSpy.mockReturnValue({ ...testUseMapInfo, scale });

		const { result } = renderHook(() => useMapSliderInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.mapOperationScale).toEqual(exceptMapOperationScale);
		});
	});
});
