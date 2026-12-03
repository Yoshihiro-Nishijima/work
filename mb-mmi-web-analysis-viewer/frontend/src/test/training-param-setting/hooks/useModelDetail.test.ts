import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { TrainableModelData } from "~/features/job-manager-info/types";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import type { DesignType, JobType } from "~/features/recipe/types";
import * as useModelNameParam from "~/features/training-mode/hooks/useModelNameParam";
import * as useTrainingTypeParam from "~/features/training-mode/hooks/useTrainingTypeParam";
import type {
	ExecuteTrainingParam,
	TrainingType,
} from "~/features/training-mode/type";
import * as getTrainingDetail from "~/features/training-param-setting/api/getTrainingDetail";
import { useModelDetail } from "~/features/training-param-setting/hooks/useModelDetail";
import * as useSelectedModel from "~/features/training-param-setting/hooks/useSelectedModel";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type {
	GetTrainingDetailParam,
	ModelDetailItem,
	TrainingDetail,
} from "~/features/training-param-setting/types";

import * as useModelData from "~/features/training-param-setting/hooks/useModelData";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import * as useTrainingParameterD2DB from "~/features/training-param-setting/hooks/useTrainingParametersD2DB";

const useSelectedModelSpy = vi.spyOn(useSelectedModel, "useSelectedModel");
const selectedModel: TrainableModelData = {
	type: "D2D",
	status: 0,
	modelName: "D2D_Model",
	executionDate: 1,
	processTime: 2,
	error: "error",
	imageNum: 3,
	recipe: "recipe",
	resultName: "resultName",
};
const setSelectedModel = vi.fn();
const useSelectedModelSpyDefault = {
	selectedModel,
	setSelectedModel,
};

const setModelNameFn = vi.fn();
const setBaseModelNameFn = vi.fn();
const setIsValidModelNameFn = vi.fn();
const useModelNameParamSpy = vi.spyOn(useModelNameParam, "useModelNameParam");
const useModelNameParamSpyDefault = {
	modelName: "",
	setModelName: setModelNameFn,
	isValidModelName: false,
	setIsValidModelName: setIsValidModelNameFn,
	baseModelName: "",
	setBaseModelName: setBaseModelNameFn,
};
useModelNameParamSpy.mockReturnValue(useModelNameParamSpyDefault);

const jobType: JobType = "Matching";
const designType: DesignType = "Imported";
const setJobTypeFn = vi.fn();
const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);
const useRecipeCommonParamsSpyDefault = {
	jobType,
	numDefects: 100,
	designType,
	outputDesignBasedDefectCoords: false,
	uploadParam0: {
		enabled: false,
		server: "",
		defectImages: false,
		umMarker: false,
	},
	uploadParam1: {
		enabled: false,
		server: "",
		defectImages: false,
		umMarker: false,
	},
	comment: "",
	commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
	jobName: "",
	enableImported: false,
	modeTabIdxes: [],
	setJobType: setJobTypeFn,
	setNumDefects: vi.fn(),
	setOutputDesignBasedDefectCoords: vi.fn(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
};
useRecipeCommonParamsSpy.mockReturnValue(useRecipeCommonParamsSpyDefault);

const trainingType: TrainingType = "D2D";
const setTrainingTypeFn = vi.fn();
const useTrainingTypeParamSpy = vi.spyOn(
	useTrainingTypeParam,
	"useTrainingTypeParam",
);
const useTrainingTypeParamSpyDefault = {
	trainingType,
	setTrainingType: setTrainingTypeFn,
};
useTrainingTypeParamSpy.mockReturnValue(useTrainingTypeParamSpyDefault);

const trainingDetail: TrainingDetail = {
	type: selectedModel.type,
	modelName: selectedModel.modelName,
	executionDate: 1668580200,
	jobType: "Matching",
	processTime: 1220,
	images: 49500,
	class: "Test-training0101",
	idw: "test-idw",
	idp: "test-idp",
	recipe: "Recipe001-10kv-40ns",
	comment: "test-comment",
	resultName: "20221116_153000_yamasaki_Unique001_matching",
	trainingCountType: "Iteration",
	segmentsTrainingCountType: "Iteration",
	trainingCount: 4,
	segmentsTrainingCount: 25,
	clipLimit: 2,
	blockSize: 100,
	sigmaColor: 5,
	sigmaSpace: 2,
	ratio: 3.0,
	numberOfSegments: 3,
	dummyRatio: 2,
	brightness: false,
	blur: true,
	zoom: true,
	segmentation: true,
	iteration: 500,
	shadingCorrection: true,
	shadingLevel: 3,
	gaussFilter: true,
	gaussFilterLevel: 3,
	dyadic: true,
};

const controller = new AbortController();
const param: GetTrainingDetailParam = {
	type: selectedModel.type,
	modelName: selectedModel.modelName,
};
const getTrainingDetailSpy = vi.spyOn(getTrainingDetail, "getTrainingDetail");

const trainingDataList: ModelDetailItem[] = [
	{ item: "Execution Date", value: trainingDetail.executionDate },
	{ item: "JobType", value: trainingDetail.jobType },
	{ item: "Process Time", value: trainingDetail.processTime },
	{ item: "Images", value: trainingDetail.images },
	{ item: "Class", value: trainingDetail.class },
	{ item: "IDW", value: trainingDetail.idw },
	{ item: "IDP", value: trainingDetail.idp },
	{ item: "Recipe", value: trainingDetail.recipe },
	{ item: "Comment", value: trainingDetail.comment },
	{ item: "Result Name", value: trainingDetail.resultName },
];

const useModelDataSpy = vi.spyOn(useModelData, "useModelData");
const setModelDetailList = vi.fn();
const setMinValueModelData = vi.fn();
useModelDataSpy.mockReturnValue({
	modelDetailList: [],
	setModelDetailList,
	setMinValueModelData,
});

const useTrainingParameterD2DBSpy = vi.spyOn(
	useTrainingParameterD2DB,
	"useTrainingParameterD2DB",
);

const setMinValueTrainingParameterD2DB = vi.fn();
const setDefaultValueTrainingParameterD2DB = vi.fn();
const setIterationValue = vi.fn();
const setIsShadingCorrection = vi.fn();
const setShadingLevelType = vi.fn();
const setIsGaussFilter = vi.fn();
const setGaussFilterLevelType = vi.fn();
const setIsDyadic = vi.fn();
const useTrainingParameterD2DBMockValue = {
	iterationValue: 1000,
	isShadingCorrection: false,
	shadingLevelType: 1,
	isGaussFilter: false,
	gaussFilterLevelType: 1,
	isDyadic: false,
	setIterationValue,
	setIsShadingCorrection,
	setShadingLevelType,
	setIsGaussFilter,
	setGaussFilterLevelType,
	setIsDyadic,
	setDefaultValueTrainingParameterD2DB,
	setMinValueTrainingParameterD2DB,
};
useTrainingParameterD2DBSpy.mockReturnValue(useTrainingParameterD2DBMockValue);

const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);

const setDefaultValueTrainingParameterD2D = vi.fn();
const setMinValueTrainingParameterD2D = vi.fn();
const setTrainingCountType = vi.fn();
const setSegmentsTrainingCountType = vi.fn();
const setTrainingCount = vi.fn();
const setSegmentsTrainingCount = vi.fn();
const setClipLimitValue = vi.fn();
const setBlockSizeValue = vi.fn();
const setSigmaColorValue = vi.fn();
const setSigmaSpaceValue = vi.fn();
const setRatioValue = vi.fn();
const setNumberOfSegmentsValue = vi.fn();
const setDummyRatioValue = vi.fn();
const setIsBrightness = vi.fn();
const setIsBlur = vi.fn();
const setIsZoom = vi.fn();
const setIsSegmentation = vi.fn();
const useTrainingParameterD2DMockValue = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 0,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 100,
	sigmaColorValue: 5,
	sigmaSpaceValue: 2,
	ratioValue: 0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: false,
	isBlur: true,
	isZoom: false,
	isSegmentation: false,
	setTrainingCountType,
	setSegmentsTrainingCountType,
	setTrainingCount,
	setSegmentsTrainingCount,
	setClipLimitValue,
	setBlockSizeValue,
	setSigmaColorValue,
	setSigmaSpaceValue,
	setRatioValue,
	setNumberOfSegmentsValue,
	setDummyRatioValue,
	setIsBrightness,
	setIsBlur,
	setIsZoom,
	setIsSegmentation,
	setDefaultValueTrainingParameterD2D,
	setMinValueTrainingParameterD2D,
};
useTrainingParameterD2DSpy.mockReturnValue(useTrainingParameterD2DMockValue);

interface UseModelDetail {
	// Training実行用パラメータ取得
	getExecuteTrainingParam: () => ExecuteTrainingParam;
}

type CalledType =
	| "init"
	| "min"
	| "getExecuteTrainingParam"
	| "success"
	| "fail";

const assertModelDetail = (
	result: {
		current: UseModelDetail;
	},
	calledType: CalledType,
) => {
	if (calledType === "init") {
		expect(setModelDetailList).not.toBeCalled();
		expect(setTrainingCountType).not.toBeCalled();
		expect(setSegmentsTrainingCountType).not.toBeCalled();
		expect(setTrainingCount).not.toBeCalled();
		expect(setSegmentsTrainingCount).not.toBeCalled();
		expect(setClipLimitValue).not.toBeCalled();
		expect(setBlockSizeValue).not.toBeCalled();
		expect(setSigmaColorValue).not.toBeCalled();
		expect(setSigmaSpaceValue).not.toBeCalled();
		expect(setRatioValue).not.toBeCalled();
		expect(setNumberOfSegmentsValue).not.toBeCalled();
		expect(setDummyRatioValue).not.toBeCalled();
		expect(setIsBrightness).not.toBeCalled();
		expect(setIsBlur).not.toBeCalled();
		expect(setIsZoom).not.toBeCalled();
		expect(setIsSegmentation).not.toBeCalled();
		expect(setIterationValue).not.toBeCalled();
		expect(setIsShadingCorrection).not.toBeCalled();
		expect(setShadingLevelType).not.toBeCalled();
		expect(setIsGaussFilter).not.toBeCalled();
		expect(setGaussFilterLevelType).not.toBeCalled();
		expect(setIsDyadic).not.toBeCalled();
	} else if (calledType === "min") {
		expect(setModelNameFn).toBeCalledWith("");
		expect(setIsValidModelNameFn).toBeCalledWith(false);
		expect(setBaseModelNameFn).toBeCalledWith("");
		expect(setMinValueModelData).toBeCalled();
		expect(setMinValueTrainingParameterD2D).toBeCalled();
		expect(setMinValueTrainingParameterD2DB).toBeCalled();
	} else if (calledType === "getExecuteTrainingParam") {
		expect(result.current.getExecuteTrainingParam()).toStrictEqual({
			trainingType: "D2D",
			modelName: "",
			baseTrainingType: "",
			baseModelName: "",
			resultName: "",

			trainingCountType: useTrainingParameterD2DMockValue.trainingCountType,
			segmentsTrainingCountType:
				useTrainingParameterD2DMockValue.segmentsTrainingCountType,
			trainingCount: useTrainingParameterD2DMockValue.trainingCount,
			segmentsTrainingCount:
				useTrainingParameterD2DMockValue.segmentsTrainingCount,
			clipLimit: useTrainingParameterD2DMockValue.clipLimitValue,
			blockSize: useTrainingParameterD2DMockValue.blockSizeValue,
			sigmaColor: useTrainingParameterD2DMockValue.sigmaColorValue,
			sigmaSpace: useTrainingParameterD2DMockValue.sigmaSpaceValue,
			ratio: useTrainingParameterD2DMockValue.ratioValue,
			numberOfSegments: useTrainingParameterD2DMockValue.numberOfSegmentsValue,
			dummyRatio: useTrainingParameterD2DMockValue.dummyRatioValue,
			brightness: useTrainingParameterD2DMockValue.isBrightness,
			blur: useTrainingParameterD2DMockValue.isBlur,
			zoom: useTrainingParameterD2DMockValue.isZoom,
			segmentation: useTrainingParameterD2DMockValue.isSegmentation,

			iteration: useTrainingParameterD2DBMockValue.iterationValue,
			shadingCorrection: useTrainingParameterD2DBMockValue.isShadingCorrection,
			shadingLevel: useTrainingParameterD2DBMockValue.shadingLevelType,
			gaussFilter: useTrainingParameterD2DBMockValue.isGaussFilter,
			gaussFilterLevel: useTrainingParameterD2DBMockValue.gaussFilterLevelType,
			dyadic: useTrainingParameterD2DBMockValue.isDyadic,

			imageIdList: [],
		});
	} else if (calledType === "fail") {
		expect(getTrainingDetailSpy).toBeCalledWith(param, controller.signal);

		expect(setModelNameFn).not.toBeCalled();
		expect(setIsValidModelNameFn).not.toBeCalled();
		expect(setBaseModelNameFn).not.toBeCalled();
		expect(setJobTypeFn).not.toBeCalled();

		expect(setModelDetailList).not.toBeCalled();
		expect(setTrainingCountType).not.toBeCalled();
		expect(setSegmentsTrainingCountType).not.toBeCalled();
		expect(setTrainingCount).not.toBeCalled();
		expect(setSegmentsTrainingCount).not.toBeCalled();
		expect(setClipLimitValue).not.toBeCalled();
		expect(setBlockSizeValue).not.toBeCalled();
		expect(setSigmaColorValue).not.toBeCalled();
		expect(setSigmaSpaceValue).not.toBeCalled();
		expect(setRatioValue).not.toBeCalled();
		expect(setNumberOfSegmentsValue).not.toBeCalled();
		expect(setDummyRatioValue).not.toBeCalled();
		expect(setIsBrightness).not.toBeCalled();
		expect(setIsBlur).not.toBeCalled();
		expect(setIsZoom).not.toBeCalled();
		expect(setIsSegmentation).not.toBeCalled();
		expect(setIterationValue).not.toBeCalled();
		expect(setIsShadingCorrection).not.toBeCalled();
		expect(setShadingLevelType).not.toBeCalled();
		expect(setIsGaussFilter).not.toBeCalled();
		expect(setGaussFilterLevelType).not.toBeCalled();
		expect(setIsDyadic).not.toBeCalled();
	} else {
		expect(getTrainingDetailSpy).toBeCalledWith(param, controller.signal);

		expect(setModelNameFn).toBeCalledWith(trainingDetail.modelName);
		expect(setIsValidModelNameFn).toBeCalledWith(true);
		expect(setBaseModelNameFn).toBeCalledWith(trainingDetail.modelName);
		expect(setJobTypeFn).toBeCalledWith(trainingDetail.jobType);

		expect(setModelDetailList).toBeCalledWith(trainingDataList);
		expect(setTrainingCountType).toBeCalledWith(
			<TrainingCountType>trainingDetail.trainingCountType,
		);
		expect(setSegmentsTrainingCountType).toBeCalledWith(
			<TrainingCountType>trainingDetail.segmentsTrainingCountType,
		);
		expect(setTrainingCount).toBeCalledWith(trainingDetail.trainingCount);
		expect(setSegmentsTrainingCount).toBeCalledWith(
			trainingDetail.segmentsTrainingCount,
		);
		expect(setClipLimitValue).toBeCalledWith(trainingDetail.clipLimit);
		expect(setBlockSizeValue).toBeCalledWith(trainingDetail.blockSize);
		expect(setSigmaColorValue).toBeCalledWith(trainingDetail.sigmaColor);
		expect(setSigmaSpaceValue).toBeCalledWith(trainingDetail.sigmaSpace);
		expect(setRatioValue).toBeCalledWith(trainingDetail.ratio);
		expect(setNumberOfSegmentsValue).toBeCalledWith(
			trainingDetail.numberOfSegments,
		);
		expect(setDummyRatioValue).toBeCalledWith(trainingDetail.dummyRatio);
		expect(setIsBrightness).toBeCalledWith(trainingDetail.brightness);
		expect(setIsBlur).toBeCalledWith(trainingDetail.blur);
		expect(setIsZoom).toBeCalledWith(trainingDetail.zoom);
		expect(setIsSegmentation).toBeCalledWith(trainingDetail.segmentation);
		expect(setIterationValue).toBeCalledWith(trainingDetail.iteration);
		expect(setIsShadingCorrection).toBeCalledWith(
			trainingDetail.shadingCorrection,
		);
		expect(setShadingLevelType).toBeCalledWith(trainingDetail.shadingLevel);
		expect(setIsGaussFilter).toBeCalledWith(trainingDetail.gaussFilter);
		expect(setGaussFilterLevelType).toBeCalledWith(
			trainingDetail.gaussFilterLevel,
		);
		expect(setIsDyadic).toBeCalledWith(trainingDetail.dyadic);
	}
};

describe("useModelDetail", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useSelectedModelSpy.mockReset();
		getTrainingDetailSpy.mockReset();
	});

	test("useModelDetail 各プロパティの初期値確認", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);

		const { result } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		assertModelDetail(result, "init");
	});

	test("useModelDetail モデルが選択されている場合、Training詳細取得APIを実行し、取得結果をセットする", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getTrainingDetailSpy.mockResolvedValue(trainingDetail);

		const { result } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		await waitFor(() => {
			assertModelDetail(result, "success");
		});
	});

	test("useModelDetail モデルが未選択の場合、最小値を設定する", async () => {
		// 最初はモデルが選択されている状態
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getTrainingDetailSpy.mockResolvedValue(trainingDetail);

		const { rerender } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getTrainingDetailSpy).toHaveBeenCalled();
		});

		// モックをクリア
		vi.clearAllMocks();

		// モデルを未選択に変更
		useSelectedModelSpy.mockReturnValue({
			...useSelectedModelSpyDefault,
			selectedModel: undefined,
		});

		rerender();

		await waitFor(() => {
			// 最小値設定処理が呼ばれることを確認
			expect(setModelNameFn).toBeCalledWith("");
			expect(setIsValidModelNameFn).toBeCalledWith(false);
			expect(setBaseModelNameFn).toBeCalledWith("");
			expect(setMinValueModelData).toBeCalled();
			expect(setMinValueTrainingParameterD2D).toBeCalled();
			expect(setMinValueTrainingParameterD2DB).toBeCalled();
		});
	});

	test("useModelDetail getTrainingDetailがエラーの場合、初期値のままであること", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getTrainingDetailSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		await waitFor(() => {
			assertModelDetail(result, "fail");
		});
	});

	test("useModelDetail Training詳細取得API実行後に同じモデルが再選択された場合、APIリクエストしないこと", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getTrainingDetailSpy.mockResolvedValue(trainingDetail);

		const { result, rerender } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		await waitFor(() => {
			assertModelDetail(result, "success");
		});

		getTrainingDetailSpy.mockClear();
		setModelNameFn.mockClear();
		setBaseModelNameFn.mockClear();
		setIsValidModelNameFn.mockClear();

		rerender();

		// rerender 時にgetTrainingDetailが動作しないこと
		expect(getTrainingDetailSpy).toBeCalledTimes(0);
		expect(setModelNameFn).not.toBeCalled();
		expect(setBaseModelNameFn).not.toBeCalled();
		expect(setIsValidModelNameFn).not.toBeCalled();
	});

	test("getExecuteTrainingParam Training実行用パラメータ取得確認", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getTrainingDetailSpy.mockResolvedValue(trainingDetail);
		const { result } = renderHook(() => useModelDetail(), {
			wrapper,
		});

		await waitFor(() => {
			assertModelDetail(result, "getExecuteTrainingParam");
		});
	});
});
