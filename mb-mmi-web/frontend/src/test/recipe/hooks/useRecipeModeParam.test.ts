import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getRecipeModeParam from "~/features/recipe/api/getRecipeModeParam";
import { selectedAreaNoAtom } from "~/features/recipe/hooks";
import * as useSetCorrectionParam from "~/features/recipe/hooks/useCorrectionParam";
import * as useSetInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useSetMatchingParam from "~/features/recipe/hooks/useMatchingParam";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import {
	editAreaNosAtom,
	useRecipeModeParam,
} from "~/features/recipe/hooks/useRecipeModeParam";
import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
	type RecipeModeParam,
} from "~/features/recipe/types";

const selectedAreaNo = 1;
const testData: RecipeModeParam = {
	fileID: "MB-MMI-Mode",
	version: 1,
	revision: 1,
	comment: "isMatching-123456789-123456789-123456789-123456780",
	matching: {
		layerType: "All",
		searchArea: 96,
		matchingArea: "Original",
		matchingMethod: "Unique Plane",
	},
	inspection: {
		preprocessing: {
			brightnessContrastCorrection: false,
			clipLimit: 2,
			blockSize: 256,
			blur: false,
			sigmaColor: 8,
			sigmaSpace: 1,
			zoom: false,
			zoomRatio: 1.0,
		},
		detection: {
			model: "",
			threshold: 3,
			toleranceDistance: 1,
			positiveGain: 0,
			negativeGain: 0,
			searchArea: 0,
			matchingDownscaleFactor: 3,
			algorithmVersion: 2,
		},
		defectGroup: {
			grouping: true,
			distance: 10,
		},
		defectFeatureExtraction: { featureAngles: [0.0, 45.0, 90.0, 135.0] },
		defectFilters: [
			{
				abnormality: 0,
				width: { min: 0, max: 0 },
				height: { min: 0, max: 0 },
				grayscale: { min: 0, max: 0 },
				grayscaleDiff: { min: -255, max: -255 },
				layer: [],
				layerEnabled: false,
				layerCoverage: 0,
				layerOverlap: 1,
			},
		],
		clipping: {
			fov: 1.024,
		},
	},
	correction: {
		correctionMagX: 1,
		correctionMagY: 1,
		correctionRotation: 0,
		digitalABCC: {
			enabled: false,
			method: "Deep Curve Estimation",
			percentileThreshold: 0,
			downscalingFactor: 8,
			contrastGain: 1.5,
			brightnessBias: 0,
			shadows: 0,
			midtones: 128,
			highlights: 255,
		},
	},
};

const initModeBase: RecipeBase = {
	fileID: "",
	version: 1,
	revision: 1,
	comment: "",
};

describe("useRecipeModeParamカスタムフックの確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		getRecipeModeParamSpy.mockReset();
		useExecuteRecipeCommonParamSpy.mockReset();
		selectedAreaNoAtomSpy.mockReset();
		editAreaNosAtomGetSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	const useSetMatchingParamSpy = vi.spyOn(
		useSetMatchingParam,
		"useSetMatchingParam",
	);

	const setMatchingParam = vi.fn();
	const setUseSetMatchingParam = {
		setMatchingParam,
		setLayerType: vi.fn(),
		setSearchArea: vi.fn(),
		setMatchingArea: vi.fn(),
		setMatchingMethod: vi.fn(),
		setErosionMitigation: vi.fn(),
		setAlignmentMode: vi.fn(),
		setReductionRatio: vi.fn(),
	};

	useSetMatchingParamSpy.mockReturnValue(setUseSetMatchingParam);

	const useSetInspectionParamSpy = vi.spyOn(
		useSetInspectionParam,
		"useSetInspectionParam",
	);

	const setInspectionParam = vi.fn();
	const setUseSetInspectionParam = {
		setInspectionParam,
		setBrightnessContrastCorrection: vi.fn(),
		setClipLimit: vi.fn(),
		setBlockSize: vi.fn(),
		setBlur: vi.fn(),
		setSigmaColor: vi.fn(),
		setSigmaSpace: vi.fn(),
		setZoom: vi.fn(),
		setZoomRatio: vi.fn(),
		setModel: vi.fn(),
		setThreshold: vi.fn(),
		setToleranceDistance: vi.fn(),
		setPositiveGain: vi.fn(),
		setNegativeGain: vi.fn(),
		setSearchArea: vi.fn(),
		setMatchingDownscaleFactor: vi.fn(),
		setAlgolithmVersion: vi.fn(),
		setFeatureAngles: vi.fn(),
		setGrouping: vi.fn(),
		setAbnormality: vi.fn(),
		setDistance: vi.fn(),
		setWidth: vi.fn(),
		setHeight: vi.fn(),
		setGrayscale: vi.fn(),
		setGrayscaleDiff: vi.fn(),
		setClippingFov: vi.fn(),
		setLayerFilter: vi.fn(),
		setLayerEnabled: vi.fn(),
		setLayerCoverage: vi.fn(),
		setLayerOverlap: vi.fn(),
		setSegSensitivity: vi.fn(),
	};

	useSetInspectionParamSpy.mockReturnValue(setUseSetInspectionParam);

	const useSetCorrectionParamSpy = vi.spyOn(
		useSetCorrectionParam,
		"useSetCorrectionParam",
	);

	const setCorrectionParam = vi.fn();
	const setUseSetCorrectionParam = {
		setCorrectionParam,
		setCorrectionMagX: vi.fn(),
		setCorrectionMagY: vi.fn(),
		setCorrectionRotation: vi.fn(),
	};

	useSetCorrectionParamSpy.mockReturnValue(setUseSetCorrectionParam);

	const selectedAreaNoAtomSpy = vi.spyOn(selectedAreaNoAtom, "read");

	const editAreaNosAtomGetSpy = vi.spyOn(editAreaNosAtom, "read");
	const editAreaNosAtomSetSpy = vi.spyOn(editAreaNosAtom, "write");

	const getRecipeModeParamSpy = vi.spyOn(
		getRecipeModeParam,
		"getRecipeModeParam",
	);
	const useExecuteRecipeCommonParamSpy = vi.spyOn(
		useRecipeCommonParam,
		"useExecuteRecipeCommonParam",
	);

	describe("useEffectの確認 getRecipeModeParamsしない場合", () => {
		test("modeBase,editAreaNosの確認", () => {
			getRecipeModeParamSpy.mockResolvedValue(testData);
			selectedAreaNoAtomSpy.mockReturnValue(-1);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "",
				jobType: "Matching" as JobType,
				numDefects: 100,
				commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
				designType: "Imported" as DesignType,
				designEnabled: true,
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			const { result } = renderHook(() => useRecipeModeParam(), { wrapper });

			expect(getRecipeModeParamSpy).not.toBeCalled();
			expect(result.current.modeBase).toStrictEqual(initModeBase);
			expect(result.current.editAreaNos).toEqual([]);
			expect(useSetMatchingParamSpy).toBeCalledWith();
			expect(useSetInspectionParamSpy).toBeCalledWith();
			expect(useSetCorrectionParamSpy).toBeCalledWith();
		});
		test("AreaNoが取得済みであればセットしないことの確認", () => {
			getRecipeModeParamSpy.mockResolvedValue(testData);
			selectedAreaNoAtomSpy.mockReturnValue(1);
			editAreaNosAtomGetSpy.mockReturnValue([1]);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "jobName",
				jobType: "Matching" as JobType,
				numDefects: 100,
				commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
				designType: "Imported" as DesignType,
				designEnabled: true,
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			const { result } = renderHook(() => useRecipeModeParam(), { wrapper });
			expect(getRecipeModeParamSpy).not.toBeCalled();
			expect(result.current.modeBase).toStrictEqual(initModeBase);
			expect(result.current.editAreaNos).toEqual([1]);
		});
	});

	describe("useEffectの確認 getRecipeModeParamsする場合", () => {
		test("modeBase,editAreaNosの確認", async () => {
			getRecipeModeParamSpy.mockResolvedValue(testData);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "jobName",
				jobType: "Matching" as JobType,
				numDefects: 100,
				commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
				designType: "Imported" as DesignType,
				designEnabled: true,
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			selectedAreaNoAtomSpy.mockReturnValue(1);
			editAreaNosAtomGetSpy.mockReturnValue([0]);

			const { result, rerender } = renderHook(() => useRecipeModeParam(), {
				wrapper,
			});
			await waitFor(() => {
				result.current.setRecipeModeParam();
				expect(editAreaNosAtomSetSpy).toBeCalledWith(
					expect.any(Function),
					expect.any(Function),
					[0, 1],
				);
			});
			rerender();
			await waitFor(() => {
				expect(result.current.modeBase?.fileID).toBe(testData.fileID);
				expect(result.current.modeBase?.comment).toBe(
					testData.comment.substring(0, 40),
				);
				expect(result.current.modeBase?.revision).toBe(testData.revision);
				expect(result.current.modeBase?.version).toBe(testData.version);
				expect(result.current.editAreaNos).toStrictEqual([0, 1]);
			});
		});
		test("matching,inspection,correctionの確認", async () => {
			getRecipeModeParamSpy.mockResolvedValue(testData);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "jobName",
				jobType: "Matching" as JobType,
				numDefects: 100,
				commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
				designType: "Imported" as DesignType,
				designEnabled: true,
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			selectedAreaNoAtomSpy.mockReturnValue(1);
			editAreaNosAtomGetSpy.mockReturnValue([0]);

			const { result } = renderHook(() => useRecipeModeParam(), {
				wrapper,
			});
			await waitFor(() => {
				result.current.setRecipeModeParam();
				expect(editAreaNosAtomSetSpy).toBeCalledWith(
					expect.any(Function),
					expect.any(Function),
					[0, 1],
				);
				expect(setMatchingParam).toBeCalledWith(testData.matching);
				expect(setInspectionParam).toBeCalledWith(testData.inspection);
				expect(setCorrectionParam).toBeCalledWith(testData.correction);
			});
		});
	});

	test("選択中エリアNoリセット確認", async () => {
		getRecipeModeParamSpy.mockResolvedValue(testData);
		useExecuteRecipeCommonParamSpy.mockReturnValue({
			jobName: "jobName",
			jobType: "Matching" as JobType,
			numDefects: 100,
			commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
			designType: "Imported" as DesignType,
			designEnabled: true,
			outputDesignBasedDefectCoords: false,
			uploadParam0: DefaultUploadParam(),
			uploadParam1: DefaultUploadParam(),
		});
		selectedAreaNoAtomSpy.mockReturnValue(1);
		const expectEditAresNos = [1, 3, 5, 7];
		editAreaNosAtomGetSpy.mockReturnValue(expectEditAresNos);
		const { result, rerender } = renderHook(() => useRecipeModeParam(), {
			wrapper,
		});
		await waitFor(() => {
			result.current.setRecipeModeParam();
		});
		await waitFor(() => {
			expect(result.current.editAreaNos).toStrictEqual(expectEditAresNos);
		});
		await waitFor(() => {
			// エリアNoリセット
			result.current.resetEditAreaNos();
		});
		rerender();
		await waitFor(() => {
			expect(result.current.editAreaNos).toStrictEqual([]);
		});
	});

	test("getRecipeModeParam実行時のエラー確認", async () => {
		getRecipeModeParamSpy.mockResolvedValue(testData);
		useExecuteRecipeCommonParamSpy.mockReturnValue({
			jobName: "jobName",
			jobType: "Matching" as JobType,
			numDefects: 100,
			commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
			designType: "Imported" as DesignType,
			designEnabled: true,
			outputDesignBasedDefectCoords: false,
			uploadParam0: DefaultUploadParam(),
			uploadParam1: DefaultUploadParam(),
		});
		selectedAreaNoAtomSpy.mockReturnValue(1);
		editAreaNosAtomGetSpy.mockReturnValue([0]);
		const { result, rerender } = renderHook(() => useRecipeModeParam(), {
			wrapper,
		});
		getRecipeModeParamSpy.mockRejectedValue(new Error("fail"));
		await waitFor(() => {
			result.current.setRecipeModeParam();
		});
		rerender();
		await waitFor(() => {
			expect(result.current.modeBase).toStrictEqual(initModeBase);
			expect(result.current.editAreaNos).toEqual([0]);
		});
	});
});
