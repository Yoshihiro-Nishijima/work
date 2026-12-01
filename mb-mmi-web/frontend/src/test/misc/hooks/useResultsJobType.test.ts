import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { useResultJobType } from "~/features/misc/hooks/useResultsJobType";
import * as getRecipeCommon from "~/features/recipe/api";
import * as hasDesign from "~/features/recipe/api";
import type { RecipeCommonParam } from "~/features/recipe/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const jobType = "Matching";
const testRecipeCommonParam: RecipeCommonParam = {
	fileID: "MB-MMI-Common",
	version: 1,
	revision: 1,
	comment: "isMatching-123456789-123456789-123456789-123456780",
	jobType,
	numDefects: 100,
	design: {
		enabled: false,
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

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";

const getRecipeCommonSpy = vi.spyOn(getRecipeCommon, "getRecipeCommon");
const controller = new AbortController();

const hasDesignSpy = vi.spyOn(hasDesign, "hasDesign");

describe("useResultsJobType", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useResultsJobType プロパティの初期値確認", async () => {
		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.jobType).toBeUndefined();
			expect(result.current.enableDefect).toBeFalsy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeFalsy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("useResultsJobType resultNameが空の場合、getRecipeCommonSpyが呼ばれず初期値がセットされること", async () => {
		resultNameAtomSpy.mockReturnValue("");

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).not.toBeCalled();
			expect(result.current.jobType).toBeUndefined();
			expect(result.current.enableDefect).toBeFalsy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeFalsy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("useResultsJobType getRecipeCommonがエラーの場合、初期値がセットされること", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		getRecipeCommonSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.jobType).toBeUndefined();
			expect(result.current.enableDefect).toBeFalsy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeFalsy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("getRecipeCommonが正常の場合、API取得値がセットされること(jobType:Matching)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		getRecipeCommonSpy.mockResolvedValue(testRecipeCommonParam);
		hasDesignSpy.mockReturnValue(true);

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(hasDesignSpy).toBeCalledWith(testRecipeCommonParam);
			expect(result.current.jobType).toEqual(testRecipeCommonParam.jobType);
			expect(result.current.enableDefect).toBeFalsy();
			expect(result.current.enableDesign).toBeTruthy();
			expect(result.current.enableBoxSegment).toBeFalsy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("getRecipeCommonが正常の場合、API取得値がセットされること(jobType:Camera)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		const testCameraData = { ...testRecipeCommonParam, jobType: "Camera" };
		getRecipeCommonSpy.mockReturnValue(
			Promise.resolve({ ...testRecipeCommonParam, jobType: "Camera" }),
		);
		hasDesignSpy.mockReturnValue(false);

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(hasDesignSpy).toBeCalledWith(testCameraData);
			expect(result.current.jobType).toEqual(testCameraData.jobType);
			expect(result.current.enableDefect).toBeFalsy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeFalsy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("getRecipeCommonが正常の場合、API取得値がセットされること(jobType:D2D)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		const testD2DData = { ...testRecipeCommonParam, jobType: "D2D" };
		getRecipeCommonSpy.mockReturnValue(
			Promise.resolve({ ...testRecipeCommonParam, jobType: "D2D" }),
		);
		hasDesignSpy.mockReturnValue(false);

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(hasDesignSpy).toBeCalledWith(testD2DData);
			expect(result.current.jobType).toEqual(testD2DData.jobType);
			expect(result.current.enableDefect).toBeTruthy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeTruthy();
			expect(result.current.enableIntermediate).toBeFalsy();
			expect(result.current.hasReferences).toBeTruthy();
		});
	});

	test("getRecipeCommonが正常の場合、API取得値がセットされること(jobType:Trainable D2D)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		const testTrainableD2DData = {
			...testRecipeCommonParam,
			jobType: "Trainable D2D",
		};
		getRecipeCommonSpy.mockReturnValue(
			Promise.resolve({ ...testRecipeCommonParam, jobType: "Trainable D2D" }),
		);
		hasDesignSpy.mockReturnValue(false);

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(hasDesignSpy).toBeCalledWith(testTrainableD2DData);
			expect(result.current.jobType).toEqual(testTrainableD2DData.jobType);
			expect(result.current.enableDefect).toBeTruthy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeTruthy();
			expect(result.current.enableIntermediate).toBeTruthy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});

	test("getRecipeCommonが正常の場合、API取得値がセットされること(jobType:C2C)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		const testC2CData = { ...testRecipeCommonParam, jobType: "C2C" };
		getRecipeCommonSpy.mockReturnValue(
			Promise.resolve({ ...testRecipeCommonParam, jobType: "C2C" }),
		);
		hasDesignSpy.mockReturnValue(false);

		const { result } = renderHook(() => useResultJobType(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getRecipeCommonSpy).toBeCalledWith(resultName, controller.signal);
			expect(hasDesignSpy).toBeCalledWith(testC2CData);
			expect(result.current.jobType).toEqual(testC2CData.jobType);
			expect(result.current.enableDefect).toBeTruthy();
			expect(result.current.enableDesign).toBeFalsy();
			expect(result.current.enableBoxSegment).toBeTruthy();
			expect(result.current.enableIntermediate).toBeTruthy();
			expect(result.current.hasReferences).toBeFalsy();
		});
	});
});
