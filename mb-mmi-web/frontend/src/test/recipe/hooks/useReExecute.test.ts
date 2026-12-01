import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { HTTPError } from "ky";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";
import * as postReExecute from "~/features/recipe/api/postReExecute";
import * as useADCModels from "~/features/recipe/hooks/useADCModels";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";
import type { UseCustomParam } from "~/features/recipe/hooks/useCustomParam";
import * as useImportedDesign from "~/features/recipe/hooks/useImportedParam";
import * as useDesignDataList from "~/features/recipe/hooks/useImportedParam";
import * as useModels from "~/features/recipe/hooks/useModels";
import {
	formatErrorLocation,
	useReExecute,
} from "~/features/recipe/hooks/useReExecute";
import * as useExecuteRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useRecipeModeParam from "~/features/recipe/hooks/useRecipeModeParam";
import * as useUploadServers from "~/features/recipe/hooks/useUploadServers";
import { DefaultUploadParam } from "~/features/recipe/types";
import type { ReExecuteParam, RecipeBase } from "~/features/recipe/types";
import type {
	Design,
	DesignType,
	JobType,
} from "~/features/recipe/types/CommonParam";
import * as fetchAndValidateReExecuteParam from "~/features/recipe/validators/validateReExecuteParam";
import * as extractApiErrorMessage from "~/lib/extractApiErrorMessage";

const useImportedDesignSpy = vi.spyOn(useImportedDesign, "useImportedDesign");
const useUploadServersSpy = vi.spyOn(useUploadServers, "useUploadServers");
const useDesignDataListSpy = vi.spyOn(useDesignDataList, "useDesignDataList");
const useModelsSpy = vi.spyOn(useModels, "useModels");
const useADCModelsSpy = vi.spyOn(useADCModels, "useADCModels");
const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");

const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);

const importedDesign: Design = {
	enabled: true,
	designType: "Imported",
	designData: undefined,
	cellName: undefined,
	offsetX: undefined,
	offsetY: undefined,
	designLayer: undefined,
};

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");

const customParam: UseCustomParam = {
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

const defaultReExecuteParam: ReExecuteParam = {
	common: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
		jobType: "Matching",
		numDefects: 0,
		design: {
			enabled: false,
			designType: "Imported",
			manualLayout: {
				category: "V-Line",
				tone: "Clear",
				sizeX: 0,
				pitchX: 0,
				shiftX: 0,
				sizeY: 0,
				pitchY: 0,
				shiftY: 0,
			},
			designData: "",
			cellName: "",
			offsetX: 0,
			offsetY: 0,
			designLayer: [
				{
					layerID: 0,
					type: "Target",
					tone: "Clear",
					process: "Normal",
					layers: [
						{
							layerNo: 0,
							dataType: 0,
							filterDilationX: 0,
							filterDilationY: 0,
						},
					],
				},
			],
		},
		outputDesignBasedDefectCoords: false,
		upload: [
			{
				enabled: false,
				server: "",
				defectImages: false,
				umMarker: false,
			},
		],
	},
	modes: [
		{
			no: 1,
			mode: {
				fileID: "",
				version: 0,
				revision: 0,
				comment: "",
				matching: {
					layerType: "All",
					searchArea: 0,
					matchingArea: "Original",
					matchingMethod: "Grad-DL",
					erosionMitigation: "Off",
					alignmentMode: "Auto",
					reductionRatio: "1/1",
				},
				inspection: {
					preprocessing: {
						brightnessContrastCorrection: false,
						clipLimit: 0,
						blockSize: 0,
						blur: false,
						sigmaColor: 0,
						sigmaSpace: 0,
						zoom: false,
						zoomRatio: 0,
					},
					detection: {
						model: "",
						threshold: 0,
						toleranceDistance: 0,
						positiveGain: 0,
						negativeGain: 0,
						searchArea: 0,
						algorithmVersion: 2,
						matchingDownscaleFactor: 3,
					},
					defectGroup: {
						grouping: false,
						distance: 0,
					},
					defectFeatureExtraction: { featureAngles: [0.0, 45.0, 90.0, 135.0] },
					clipping: { fov: 0 },
					defectFilters: [
						{
							abnormality: 0,
							width: { min: 0, max: 100 },
							height: { min: 0, max: 100 },
							grayscale: { min: 0, max: 100 },
							grayscaleDiff: { min: 0, max: 100 },
							layer: [0],
							layerEnabled: true,
							layerCoverage: 0,
							layerOverlap: 1,
						},
					],
					segSensitivity: [0],
				},
				adc: { enabled: false, model: "", uploadClasses: [0] },
				correction: {
					correctionMagX: 0,
					correctionMagY: 0,
					correctionRotation: 0,
					digitalABCC: {
						enabled: false,
						method: "Deep Curve Estimation",
						percentileThreshold: 0,
						downscalingFactor: 0,
						contrastGain: 0,
						brightnessBias: 0,
						shadows: 0,
						midtones: 0,
						highlights: 0,
					},
				},
			},
		},
	],
};

const defaultRecipeCommonParams = {
	commonBase: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	} satisfies RecipeBase,
	jobType: "Matching" as JobType,
	numDefects: 0,
	designType: "Imported" as DesignType,
	comment: "",
	jobName: "",
	enableDesignType: true,
	enableImported: true,
	modeTabIdxes: [],
	enableLayerID: true,
	enableCorrectionMag: true,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	outputDesignBasedDefectCoords: false,
	setOutputDesignBasedDefectCoords: vi.fn(),
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
};

const useRecipeModeParamSpy = vi.spyOn(
	useRecipeModeParam,
	"useRecipeModeParam",
);
const modeBase: RecipeBase = {
	fileID: "",
	version: 0,
	revision: 0,
	comment: "",
};
const editAreaNos: number[] = [1];
const resetEditAreaNos = vi.fn();
const setRecipeModeParam = vi.fn();

const fetchAndValidateReExecuteParamSpy = vi.spyOn(
	fetchAndValidateReExecuteParam,
	"fetchAndValidateReExecuteParam",
);
const postReExecutespy = vi.spyOn(postReExecute, "postReExecute");

const useExecuteRecipeCommonParamSpy = vi.spyOn(
	useExecuteRecipeCommonParam,
	"useExecuteRecipeCommonParam",
);

describe("useReExecute", () => {
	beforeEach(() => {
		useImportedDesignSpy.mockReturnValue(importedDesign);
		useCustomParamSpy.mockReturnValue(customParam);
		useRecipeModeParamSpy.mockReturnValue({
			modeBase,
			editAreaNos,
			resetEditAreaNos,
			setRecipeModeParam,
		});

		useUploadServersSpy.mockReturnValue({
			uploadServers: [],
			fetchUploadServers: vi.fn(),
		});
		useDesignDataListSpy.mockReturnValue({
			designDataList: [],
			fetchDesignDataList: vi.fn(),
		});
		useModelsSpy.mockReturnValue({ models: [], fetchModels: vi.fn() });
		useADCModelsSpy.mockReturnValue({ adcModels: [], fetchAdcModels: vi.fn() });
		useRecipeCommonParamsSpy.mockReturnValue(defaultRecipeCommonParams);
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList: [],
			selectedDefectDisplayNo: 0,
			setSelectedDefectDisplayNo: vi.fn(),
			formatCaughtBy: vi.fn(),
		});
	});
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("各stateの初期値の確認", () => {
		const { result } = renderHook(() => useReExecute(), { wrapper });
		expect(result.current.isExecuting).toBe(false);
		expect(result.current.isSuccess).toBe(false);
		expect(result.current.errorMessage).toBe(undefined);
	});

	describe("doRecExecuteの確認", () => {
		test("validateReExecuteParam 正常終了の場合", async () => {
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 0,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			postReExecutespy.mockResolvedValue(undefined);
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const { result } = renderHook(() => useReExecute(), { wrapper });

			expect(result.current.isExecuting).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(postReExecutespy).toBeCalled();
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(true);
				expect(result.current.errorMessage).toBe(undefined);
			});
		});

		test("validateReExecuteParam 異常終了の場合", async () => {
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 0,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			postReExecutespy.mockResolvedValue(undefined);
			const errors = [{ type: "value_error", msg: "error", loc: ["common"] }];
			fetchAndValidateReExecuteParamSpy.mockReturnValue(
				Promise.resolve(errors),
			);

			const { result } = renderHook(() => useReExecute(), { wrapper });

			expect(result.current.isExecuting).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(postReExecutespy).not.toBeCalled();
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).not.toBeNull();
			});
		});
		test("postReExecute 正常終了の場合", async () => {
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 0,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			postReExecutespy.mockResolvedValue(undefined);
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const { result } = renderHook(() => useReExecute(), { wrapper });

			expect(result.current.isExecuting).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(postReExecutespy).toBeCalledWith(
					"test",
					{
						common: {
							fileID: "",
							version: 0,
							revision: 0,
							comment: "",
							jobType: "Matching",
							numDefects: 0,
							design: {
								enabled: true,
								designType: importedDesign.designType,
								designData: importedDesign.designData,
								cellName: importedDesign.cellName,
								offsetX: importedDesign.offsetX,
								offsetY: importedDesign.offsetY,
								designLayer: importedDesign.designLayer,
								manualLayout: customParam.customDesign.manualLayout,
							},
							outputDesignBasedDefectCoords: false,
							upload: [
								{
									enabled: false,
									server: "",
									defectImages: false,
									umMarker: false,
								},
								{
									enabled: false,
									server: "",
									defectImages: false,
									umMarker: false,
								},
							],
						},
						modes: [
							{
								no: 1,
								mode: {
									fileID: modeBase.fileID,
									version: modeBase.version,
									revision: modeBase.revision,
									comment: modeBase.comment,
									correction: undefined,
									matching: undefined,
									inspection: undefined,
									adc: undefined,
								},
							},
						],
					},
					new AbortController().signal,
				);
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(true);
				expect(result.current.errorMessage).toBe(undefined);
			});
		});
		test("postReExecute エラーの場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: false,
				message: "server error",
			});
			postReExecutespy.mockRejectedValue(new Error("fail"));

			const { result } = renderHook(() => useReExecute(), { wrapper });

			expect(result.current.isExecuting).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBeUndefined();

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).toBe("server error");
			});
		});

		test("postReExecute エラー: AbortError の場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: true,
			});
			const abortError = new DOMException("AbortError", "AbortError");
			postReExecutespy.mockRejectedValue(abortError);

			const { result } = renderHook(() => useReExecute(), { wrapper });

			expect(result.current.isExecuting).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBeUndefined();

			await result.current.doReExecute()();

			// Abort時は errorMessage が設定されない
			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).toBeUndefined();
			});
		});

		test("postReExecute エラー: バリデーションエラー (ErrorMessage 型) の場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const validationError: ErrorMessage = [
				{
					loc: ["common", "upload", 0, "server"],
					msg: "Server not found",
					type: "value_error",
				},
			];
			const errorResponse = new Response(JSON.stringify(validationError), {
				status: 422,
			});
			const errorRequest = new Request("http://test/reexecute");
			const httpError = new HTTPError(errorResponse, errorRequest, {
				method: "POST",
				retry: { limit: 0 },
				prefixUrl: "",
				onDownloadProgress: undefined,
			});

			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: false,
				status: 422,
				message: JSON.stringify(validationError),
			});

			postReExecutespy.mockRejectedValue(httpError);

			const { result } = renderHook(() => useReExecute(), { wrapper });

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				// formatErrorLocation が適用されたエラーメッセージが設定される
				expect(result.current.errorMessage).toBeDefined();
				if (
					result.current.errorMessage &&
					typeof result.current.errorMessage !== "string"
				) {
					expect(result.current.errorMessage).toHaveLength(1);
					// formatErrorLocation により loc が変換される
					expect(result.current.errorMessage[0].msg).toBe("Server not found");
				}
			});
		});

		test("postReExecute エラー: バリデーションエラー以外 (JSON だが ErrorMessage 型でない) の場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const otherJsonError = { error: "Internal Server Error", code: 500 };
			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: false,
				status: 500,
				message: JSON.stringify(otherJsonError),
			});

			postReExecutespy.mockRejectedValue(new Error("Internal Server Error"));

			const { result } = renderHook(() => useReExecute(), { wrapper });

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				// JSON文字列がそのまま設定される
				expect(result.current.errorMessage).toBe(
					JSON.stringify(otherJsonError),
				);
			});
		});

		test("postReExecute エラー: JSON パースエラーの場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: false,
				status: 500,
				message: "Not a JSON error message",
			});

			postReExecutespy.mockRejectedValue(new Error("Server error"));

			const { result } = renderHook(() => useReExecute(), { wrapper });

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				// JSON パースできないので、メッセージがそのまま設定される
				expect(result.current.errorMessage).toBe("Not a JSON error message");
			});
		});

		test("postReExecute エラー: message が null の場合", async () => {
			const useExecuteRecipeCommonParamSpy = vi.spyOn(
				useExecuteRecipeCommonParam,
				"useExecuteRecipeCommonParam",
			);
			useExecuteRecipeCommonParamSpy.mockReturnValue({
				jobName: "test",
				jobType: "Matching",
				numDefects: 100,
				commonBase: {
					fileID: "",
					version: 0,
					revision: 0,
					comment: "",
				},
				designEnabled: true,
				designType: "Imported",
				outputDesignBasedDefectCoords: false,
				uploadParam0: DefaultUploadParam(),
				uploadParam1: DefaultUploadParam(),
			});
			fetchAndValidateReExecuteParamSpy.mockResolvedValue([]);

			const extractApiErrorInfoSpy = vi.spyOn(
				extractApiErrorMessage,
				"extractApiErrorInfo",
			);
			extractApiErrorInfoSpy.mockResolvedValue({
				aborted: false,
				message: undefined,
			});

			const consoleErrorSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});
			postReExecutespy.mockRejectedValue(new Error("Unknown error"));

			const { result } = renderHook(() => useReExecute(), { wrapper });

			await result.current.doReExecute()();

			await waitFor(() => {
				expect(result.current.isExecuting).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).toBe("postReExecute fail.");
				expect(consoleErrorSpy).toHaveBeenCalledWith(
					"postReExecute fail.",
					expect.anything(),
				);
			});

			consoleErrorSpy.mockRestore();
		});
	});
	describe("formatErrorLocationの確認", () => {
		describe("convertIndexToKeyの確認", () => {
			test("AreaNo", () => {
				const errorMessage: ErrorMessage = [
					{ loc: ["modes", 0], msg: "error", type: "" },
				];
				const postData = {
					...defaultReExecuteParam,
					modes: [{ no: 123, mode: defaultReExecuteParam.modes[0].mode }],
				};
				const defectDisplayRowList: DefectDisplayRow[] = [];
				const result = formatErrorLocation(
					errorMessage,
					postData,
					defectDisplayRowList,
				);
				expect(result[0].loc[1]).toEqual("123");
			});

			test("Upload1/2", () => {
				const errorMessage: ErrorMessage = [
					{ loc: ["upload", 0], msg: "error", type: "" },
				];
				const postData = defaultReExecuteParam;
				const defectDisplayRowList: DefectDisplayRow[] = [];
				const result = formatErrorLocation(
					errorMessage,
					postData,
					defectDisplayRowList,
				);
				expect(result[0].loc[1]).toEqual("1");
			});

			test("LayerID", () => {
				const errorMessage: ErrorMessage = [
					{ loc: ["designLayer", 0], msg: "error", type: "" },
				];

				const postData: ReExecuteParam = JSON.parse(
					JSON.stringify(defaultReExecuteParam),
				);
				const layer = postData.common?.design?.designLayer?.[0];
				if (layer) layer.layerID = 999;

				const defectDisplayRowList: DefectDisplayRow[] = [];
				const result = formatErrorLocation(
					errorMessage,
					postData,
					defectDisplayRowList,
				);
				expect(result[0].loc[1]).toEqual("(Layer ID:999)");
			});

			test("defectFilters", () => {
				const errorMessage: ErrorMessage = [
					{ loc: ["defectFilters", 0], msg: "error", type: "" },
				];
				const result = formatErrorLocation(
					errorMessage,
					defaultReExecuteParam,
					[{ name: "Red", color: "#####", filterNo: 0 }],
				);
				expect(result[0].loc[1]).toEqual("Red");
			});

			test("LayerNo", () => {
				const errorMessage: ErrorMessage = [
					{ loc: [0, "layers", 0], msg: "error", type: "" },
				];

				const postData: ReExecuteParam = JSON.parse(
					JSON.stringify(defaultReExecuteParam),
				);
				const layer = postData.common?.design?.designLayer?.[0];
				if (layer) layer.layers[0].layerNo = 888;

				const result = formatErrorLocation(errorMessage, postData, []);
				expect(result[0].loc[2]).toEqual("(Layer No:888)");
			});
		});
		describe("convertNameの確認", () => {
			test("body", () => {
				const errorMessage: ErrorMessage = [
					{ loc: ["body"], msg: "error", type: "" },
				];
				const postData = defaultReExecuteParam;
				const defectDisplayRowList: DefectDisplayRow[] = [];
				const result = formatErrorLocation(
					errorMessage,
					postData,
					defectDisplayRowList,
				);
				expect(result[0].loc).toEqual([""]);
			});
		});
	});
});
