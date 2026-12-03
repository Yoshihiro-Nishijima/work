import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as getRecipeCommon from "~/features/recipe/api";
import type { RecipeCommonParam } from "~/features/recipe/types";
import { useInitResultViewerCommonParam } from "~/features/s-fov-image/hooks/useResultViewerCommonParam";

const testdata: RecipeCommonParam = {
	fileID: "MB-MMI-Common",
	version: 1,
	revision: 1,
	comment: "isMatching-123456789-123456789-123456789-123456780",
	jobType: "Matching",
	numDefects: 100,
	design: {
		enabled: true,
		designType: "Imported",
		designData: "dd",
		cellName: "cell",
		offsetX: 10,
		offsetY: 20,
		designLayer: [
			{
				layerID: 1,
				type: "Target",
				tone: "Clear",
				process: "Normal",
				layers: [
					{
						layerNo: 1,
						dataType: 1,
						filterDilationX: 1,
						filterDilationY: 1,
					},
					{
						layerNo: 2,
						dataType: 2,
						filterDilationX: 2,
						filterDilationY: 2,
					},
				],
			},
			{
				layerID: 2,
				type: "Target",
				tone: "Dark",
				process: "Normal",
				layers: [
					{
						layerNo: 1,
						dataType: 1,
						filterDilationX: 1,
						filterDilationY: 1,
					},
				],
			},
		],
	},
	outputDesignBasedDefectCoords: false,
	upload: [],
};

// getRecipeCommonSpy
const controller = new AbortController();
const getRecipeCommonSpy = vi.spyOn(getRecipeCommon, "getRecipeCommon");
getRecipeCommonSpy.mockResolvedValue(testdata);

describe("useFovList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		getRecipeCommonSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useInitResultViewerCommonParam resultName.length === 0 の場合は何もしない", async () => {
		const resultName = "";
		const { result } = renderHook(() => useInitResultViewerCommonParam());

		act(() => {
			result.current(resultName);
		});

		expect(getRecipeCommonSpy).not.toBeCalled();
	});

	test("useInitResultViewerCommonParam getRecipeCommon エラー発生", async () => {
		const resultName = "Error";
		getRecipeCommonSpy.mockRejectedValue(new Error("AbortError"));
		const { result } = renderHook(() => useInitResultViewerCommonParam());

		act(() => {
			result.current(resultName);
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
		});
	});

	test("useInitResultViewerCommonParam getRecipeCommon 正常終了確認", async () => {
		const resultName = "Success";
		getRecipeCommonSpy.mockResolvedValue(testdata);
		const { result } = renderHook(() => useInitResultViewerCommonParam());

		act(() => {
			result.current(resultName);
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
		});
	});
});
