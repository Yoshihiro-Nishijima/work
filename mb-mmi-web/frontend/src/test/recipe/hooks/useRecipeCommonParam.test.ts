import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getRecipeCommon from "~/features/recipe/api/getRecipeCommon";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";
import type { UseCustomParam } from "~/features/recipe/hooks/useCustomParam";
import * as useImportedParam from "~/features/recipe/hooks/useImportedParam";
import {
	useInitRecipeCommonParam,
	useRecipeCommonParams,
} from "~/features/recipe/hooks/useRecipeCommonParam";
import type {
	DesignType,
	JobType,
	RecipeCommonParam,
} from "~/features/recipe/types";

const getRecipeCommonSpy = vi.spyOn(getRecipeCommon, "getRecipeCommon");

const testdata: RecipeCommonParam = {
	fileID: "MB-MMI-Common",
	version: 1,
	revision: 1,
	comment: "isMatching-123456789-123456789-123456789-123456780",
	jobType: "Matching",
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

const initCommonBase = {
	fileID: "",
	version: 0,
	revision: 0,
	comment: "",
};

const useImportedParamSpy = vi.spyOn(useImportedParam, "useImportedParam");
const defaultImportedParam = {
	designData: "designTest1",
	cellName: "cellNameTest1",
	offsetX: 0,
	offsetY: 0,
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: [],
	setDesignData: vi.fn(),
	setCellName: vi.fn(),
	setOffsetX: vi.fn(),
	setOffsetY: vi.fn(),
	setDesignLayers: vi.fn(),
};
useImportedParamSpy.mockReturnValue(defaultImportedParam);

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const customParams: UseCustomParam = {
	category: "H-Line",
	tone: "Clear",
	sizeX: 1,
	sizeY: 2,
	pitchX: 3,
	pitchY: 4,
	shiftX: 5,
	shiftY: 6,
	enableLayoutX: true,
	enableLayoutY: true,
	setCategory: vi.fn(),
	setTone: vi.fn(),
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: {
		designType: "Custom",
		manualLayout: {
			tone: "Clear",
			category: "H-Line",
			sizeX: 1,
			sizeY: 2,
			pitchX: 3,
			pitchY: 4,
			shiftX: 5,
			shiftY: 6,
		},
	},
};
useCustomParamSpy.mockReturnValue(customParams);

describe("useRecipeCommonParam", () => {
	afterEach(() => {
		cleanup();
		getRecipeCommonSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	describe("useRecipeCommonParamカスタムフックの確認", () => {
		test("各初期値の確認", () => {
			const { result } = renderHook(() => useRecipeCommonParams(), {
				wrapper,
			});
			expect(result.current.commonBase).toEqual(initCommonBase);
			expect(result.current.jobType).toEqual("Matching" as JobType);
			expect(result.current.designType).toEqual("Imported" as DesignType);
			expect(result.current.comment).toBe(initCommonBase.comment);
			expect(result.current.jobName).toBe("");
			expect(result.current.enableImported).toBe(true);
			expect(result.current.modeTabIdxes).toEqual([0, 1]);
			expect(result.current.uploadParam0).toEqual({
				enabled: false,
				server: "",
				defectImages: false,
				umMarker: false,
			});
			expect(result.current.uploadParam1).toEqual({
				enabled: false,
				server: "",
				defectImages: false,
				umMarker: false,
			});
		});

		test("各setterの確認", () => {
			const { result } = renderHook(() => useRecipeCommonParams(), {
				wrapper,
			});
			const expctJobType = "Trainable D2DB";
			const expctComment = "comment";
			const expctDesignType = "Custom";
			const expctUploadParam0 = {
				enabled: true,
				server: "test",
				defectImages: true,
				umMarker: true,
			};
			const expctUploadParam1 = {
				enabled: true,
				server: "test",
				defectImages: true,
				umMarker: true,
			};

			act(() => {
				result.current.setJobType(expctJobType);
				result.current.setComment(expctComment);
				result.current.setDesignType(expctDesignType);
				result.current.setUploadParam0(expctUploadParam0);
				result.current.setUploadParam1(expctUploadParam1);
			});
			expect(result.current.jobType).toEqual(expctJobType);
			expect(result.current.comment).toEqual(expctComment);
			expect(result.current.designType).toEqual(expctDesignType);
			expect(result.current.uploadParam0).toEqual(expctUploadParam0);
			expect(result.current.uploadParam1).toEqual(expctUploadParam1);
		});
	});

	describe("useInitRecipeCommonParam", () => {
		test("resultName(JobName)なしの場合はgetRecipeCommonが呼ばれないこと", () => {
			getRecipeCommonSpy.mockResolvedValue(testdata);
			const { result } = renderHook(
				() => {
					const init = useInitRecipeCommonParam();
					const { commonBase } = useRecipeCommonParams();
					return { init, commonBase };
				},
				{
					wrapper,
				},
			);
			result.current.init("");
			// getRecipeCommon呼ばれない
			expect(getRecipeCommonSpy).not.toBeCalled();
			// commonBaseはDefault値
			expect(result.current.commonBase).toEqual(initCommonBase);
		});

		test("resultName(JobName)ありの場合はgetRecipeCommonが呼ばれること", async () => {
			getRecipeCommonSpy.mockResolvedValue(testdata);
			const paramSelectedJobName = "testJob";
			const { result } = renderHook(
				() => {
					const init = useInitRecipeCommonParam();
					const { commonBase, jobType, jobName, designType } =
						useRecipeCommonParams();
					return { init, commonBase, jobType, jobName, designType };
				},
				{
					wrapper,
				},
			);
			result.current.init(paramSelectedJobName);

			//  getRecipeCommon呼ばれる
			expect(getRecipeCommonSpy).toBeCalled();
			// commonBaseの確認
			await waitFor(() => {
				expect(result.current.commonBase.fileID).toEqual(testdata.fileID);
				expect(result.current.commonBase.version).toEqual(testdata.version);
				expect(result.current.commonBase.revision).toEqual(testdata.revision);
				expect(result.current.commonBase.comment).toEqual(
					testdata.comment.substring(0, 40),
				);
				expect(result.current.jobType).toEqual(testdata.jobType);
				expect(result.current.jobName).toEqual(paramSelectedJobName);
				expect(result.current.designType).toEqual(testdata.design.designType);
			});
		});
		test("getRecipeCommon実施時のエラー処理確認", async () => {
			getRecipeCommonSpy.mockRejectedValue(new Error("fail"));
			const paramSelectedJobName = "testJob";
			const { result } = renderHook(
				() => {
					const init = useInitRecipeCommonParam();
					const { commonBase, jobType, jobName, designType } =
						useRecipeCommonParams();
					return { init, commonBase, jobType, jobName, designType };
				},
				{
					wrapper,
				},
			);
			result.current.init(paramSelectedJobName);

			//  getRecipeCommon呼ばれる
			expect(getRecipeCommonSpy).toBeCalled();
			// commonBaseの確認
			expect(result.current.commonBase).toEqual(initCommonBase);
		});
	});

	describe("JobTypeとDesignTypeによる項目マスクフラグ確認", () => {
		test("DesignType が Imported の場合は enableImported が true", async () => {
			const { result } = renderHook(() => useRecipeCommonParams(), {
				wrapper,
			});
			result.current.setDesignType("Imported");
			await waitFor(() => expect(result.current.enableImported).toBeTruthy);
			result.current.setDesignType("Custom");
			await waitFor(() => expect(result.current.enableImported).toBeFalsy);
		});
	});
});
