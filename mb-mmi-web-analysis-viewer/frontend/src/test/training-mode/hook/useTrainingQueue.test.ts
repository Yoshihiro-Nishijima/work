import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as deleteADCModel from "~/features/adc/api/deleteADCModel";
import type { TrainableModelData } from "~/features/job-manager-info/types";
import * as useResultName from "~/features/misc/hooks/useResultName";
import { selectedSFovImageIdSetReadAtom } from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as addSegmentationTrainingJob from "~/features/training-mode/api/addSegmentationTrainingJob";
import * as addTrainingJob from "~/features/training-mode/api/addTrainingJob";
import * as useModelNameParam from "~/features/training-mode/hooks/useModelNameParam";
import { useTrainingQueue } from "~/features/training-mode/hooks/useTrainingQueue";
import * as useTrainingTypeParam from "~/features/training-mode/hooks/useTrainingTypeParam";
import type {
	ExecuteTrainingParam,
	TrainingType,
} from "~/features/training-mode/type";
import * as deleteTrainingModel from "~/features/training-param-setting/api/deleteTrainingModel";
import * as useModelDetail from "~/features/training-param-setting/hooks/useModelDetail";

import * as useSelectedModel from "~/features/training-param-setting/hooks/useSelectedModel";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingModelDeleteParam } from "~/features/training-param-setting/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	selectedSFovImageIdSetReadAtom,
	"read",
);
selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([2, 4, 8]));

const useTrainingTypeParamSpy = vi.spyOn(
	useTrainingTypeParam,
	"useTrainingTypeParam",
);
const trainingType: TrainingType = "D2D";
const useTrainingTypeParamSpyDefault = {
	trainingType,
	setTrainingType: vi.fn(),
};
useTrainingTypeParamSpy.mockReturnValue(useTrainingTypeParamSpyDefault);

const useModelNameParamSpy = vi.spyOn(useModelNameParam, "useModelNameParam");
const useModelNameParamSpyDefault = {
	modelName: "model_00001",
	setModelName: vi.fn(),
	baseModelName: "model_00002",
	setBaseModelName: vi.fn(),
	isValidModelName: true,
	setIsValidModelName: vi.fn(),
};
useModelNameParamSpy.mockReturnValue(useModelNameParamSpyDefault);

const useModelDetailSpy = vi.spyOn(useModelDetail, "useModelDetail");
const trainingCountType: TrainingCountType = "Epoch";
const initSegmentsTrainingCountType: TrainingCountType = "Epoch";
const segmentsTrainingCountType: TrainingCountType = "Iteration";
const baseTrainingType = "D2D";
const baseModelName = "model_00002";
const executeTrainingParamDefault = {
	trainingType,
	modelName: "model_00001",
	baseTrainingType,
	baseModelName,
	resultName: "",
	trainingCountType,
	segmentsTrainingCountType,
	trainingCount: 4,
	segmentsTrainingCount: 25,
	clipLimit: 2,
	blockSize: 256,
	sigmaColor: 8,
	sigmaSpace: 1,
	ratio: 1.0,
	numberOfSegments: 5,
	dummyRatio: 1,
	brightness: true,
	blur: false,
	zoom: false,
	segmentation: true,
	iteration: 500,
	shadingCorrection: true,
	shadingLevel: 3,
	gaussFilter: true,
	gaussFilterLevel: 3,
	dyadic: true,
	imageIdList: [],
};
const useModelDetailSpyDefault = {
	isGotModelDetail: false,
	isRegetDisabled: false,
	setIsGotTrainingDetail: vi.fn(),
	getExecuteTrainingParam: vi.fn().mockReturnValue(executeTrainingParamDefault),
	setIsRegetDisabled: vi.fn(),
};

const useSelectedModelSpy = vi.spyOn(useSelectedModel, "useSelectedModel");
const selectedModel: TrainableModelData = {
	type: "D2D",
	status: 0,
	modelName: "model_name",
	executionDate: 0,
	processTime: 0,
	error: "",
	imageNum: 1,
	recipe: "recipe_name",
	resultName: "result_test",
};
const useSelectedModelSpyDefault = {
	selectedModel,
	setSelectedModel: vi.fn(),
};
useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);

const controller = new AbortController();

const paramManagementGUIExecute = {
	trainingType: "D2D",
	modelName: "model_00001",
	baseTrainingType: "D2D",
	baseModelName: "model_00002",
	resultName: "result_test",
	trainingCountType: "Epoch",
	segmentsTrainingCountType: "Iteration",
	trainingCount: 4,
	segmentsTrainingCount: 25,
	clipLimit: 2,
	blockSize: 256,
	sigmaColor: 8,
	sigmaSpace: 1,
	ratio: 1.0,
	numberOfSegments: 5,
	dummyRatio: 1,
	brightness: true,
	blur: false,
	zoom: false,
	segmentation: true,
	iteration: 500,
	shadingCorrection: true,
	shadingLevel: 3,
	gaussFilter: true,
	gaussFilterLevel: 3,
	dyadic: true,
	imageIdList: [],
} satisfies ExecuteTrainingParam;

const paramIntegratedViewerExecute = {
	trainingType: "D2D",
	modelName: "model_00001",
	baseTrainingType: "",
	baseModelName: "",
	resultName: "result_test2",
	trainingCountType: "Epoch",
	segmentsTrainingCountType: "Iteration",
	trainingCount: 4,
	segmentsTrainingCount: 25,
	clipLimit: 2,
	blockSize: 256,
	sigmaColor: 8,
	sigmaSpace: 1,
	ratio: 1.0,
	numberOfSegments: 5,
	dummyRatio: 1,
	brightness: true,
	blur: false,
	zoom: false,
	segmentation: true,
	iteration: 500,
	shadingCorrection: true,
	shadingLevel: 3,
	gaussFilter: true,
	gaussFilterLevel: 3,
	dyadic: true,
	imageIdList: [2, 4, 8],
} satisfies ExecuteTrainingParam;

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const useResultNameSpyDefault = {
	resultName: "result_test",
	toolData: "",
	setResultName: vi.fn(),
};

const paramDelete: TrainingModelDeleteParam = {
	trainingType: "D2D",
	modelName: "sample_trainingData2",
};

const addTrainingJobSpy = vi.spyOn(addTrainingJob, "addTrainingJob");
const addTrainingJobSpyDefault = {
	status: "OK",
	details: "Training successful.",
};

const addSegmentationTrainingJobSpy = vi.spyOn(
	addSegmentationTrainingJob,
	"addSegmentationTrainingJob",
);
const deleteTrainingModelSpy = vi.spyOn(
	deleteTrainingModel,
	"deleteTrainingModel",
);
const deleteADCModelSpy = vi.spyOn(deleteADCModel, "deleteADCModel");

describe("useTrainingQueue", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useModelDetailSpy.mockReset();
		useResultNameSpy.mockReset();
		addTrainingJobSpy.mockReset();
		addSegmentationTrainingJobSpy.mockReset();
		deleteTrainingModelSpy.mockReset();
		deleteADCModelSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useTrainingQueue 各プロパティの初期値確認", () => {
		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		expect(result.current.isRequesting).toBeFalsy();
		expect(result.current.isSegmentation).toBeUndefined();
		expect(result.current.informationMessage).toBeUndefined();
		expect(result.current.errorMessage).toBeUndefined();
		expect(result.current.isTrainingJobQueued).toBeFalsy();
		expect(result.current.isDeleted).toBeUndefined();
	});

	test("doStartTraining addTrainingJobがエラーの場合、取得結果をセットしない", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		addTrainingJobSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartTraining(true);
		});

		await waitFor(() => {
			expect(addTrainingJobSpy).toBeCalledWith(
				paramManagementGUIExecute,
				controller.signal,
			);

			expect(result.current.informationMessage).toBeUndefined();
			expect(result.current.errorMessage).toStrictEqual([
				{ loc: [], msg: "Fail queued training Job.", type: "" },
			]);
			expect(result.current.isSegmentation).toBeFalsy();
			expect(result.current.isRequesting).toBeFalsy();
			expect(result.current.isTrainingJobQueued).toBeFalsy();
		});
	});

	test("doStartTraining 管理GUIでの実行かつaddTrainingJobが正常の場合、取得結果をセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		addTrainingJobSpy.mockReturnValue(
			Promise.resolve(addTrainingJobSpyDefault),
		);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartTraining(true);
		});

		await waitFor(() => {
			expect(addTrainingJobSpy).toBeCalledWith(
				paramManagementGUIExecute,
				controller.signal,
			);
			expect(result.current.informationMessage).toEqual([
				"Success queued training Job.",
			]);
			expect(result.current.errorMessage).toBeUndefined();
			expect(result.current.isSegmentation).toBeFalsy();
			expect(result.current.isRequesting).toBeFalsy();
			expect(result.current.isTrainingJobQueued).toBeTruthy();
		});
	});

	test("doStartTraining 統合Viewerでの実行かつaddTrainingJobが正常の場合、取得結果をセットする", async () => {
		useModelDetailSpy.mockReturnValue({
			...useModelDetailSpyDefault,
			getExecuteTrainingParam: vi.fn().mockReturnValue({
				...executeTrainingParamDefault,
				baseModelName: "",
				baseTrainingType: "",
			}),
		});
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "result_test2",
		});
		addTrainingJobSpy.mockReturnValue(
			Promise.resolve(addTrainingJobSpyDefault),
		);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartTraining();
		});

		await waitFor(() => {
			expect(addTrainingJobSpy).toBeCalledWith(
				paramIntegratedViewerExecute,
				controller.signal,
			);
			expect(result.current.informationMessage).toEqual([
				"Success queued training Job.",
			]);
			expect(result.current.errorMessage).toBeUndefined();
			expect(result.current.isSegmentation).toBeFalsy();
			expect(result.current.isRequesting).toBeFalsy();
			expect(result.current.isTrainingJobQueued).toBeTruthy();
		});
	});

	test("doStartSegmentationTraining addSegmentationTrainingJobがエラーの場合、取得結果をセットしない", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		addSegmentationTrainingJobSpy.mockReturnValue(
			Promise.reject(new Error("fail")),
		);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartSegmentationTraining(true);
		});

		await waitFor(() => {
			expect(addSegmentationTrainingJobSpy).toBeCalledWith(
				paramManagementGUIExecute,
				controller.signal,
			);

			expect(result.current.informationMessage).toBeUndefined();
			expect(result.current.errorMessage).toStrictEqual([
				{ loc: [], msg: "Fail queued segmentation training Job.", type: "" },
			]);
			expect(result.current.isSegmentation).toBeTruthy();
			expect(result.current.isRequesting).toBeFalsy();
		});
	});

	test("doStartSegmentationTraining 管理GUIでの実行かつaddSegmentationTrainingJobが正常の場合、取得結果をセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		addSegmentationTrainingJobSpy.mockReturnValue(
			Promise.resolve(addTrainingJobSpyDefault),
		);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartSegmentationTraining(true);
		});

		await waitFor(() => {
			expect(addSegmentationTrainingJobSpy).toBeCalledWith(
				paramManagementGUIExecute,
				controller.signal,
			);
			expect(result.current.informationMessage).toEqual([
				"Success queued segmentation training Job",
			]);
			expect(result.current.errorMessage).toBeUndefined();
			expect(result.current.isSegmentation).toBeTruthy();
			expect(result.current.isRequesting).toBeFalsy();
		});
	});

	test("doStartSegmentationTraining 統合Viewerでの実行かつaddSegmentationTrainingJobが正常の場合、取得結果をセットする", async () => {
		useModelDetailSpy.mockReturnValue({
			...useModelDetailSpyDefault,
			getExecuteTrainingParam: vi.fn().mockReturnValue({
				...executeTrainingParamDefault,
				baseModelName: "",
				baseTrainingType: "",
			}),
		});
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "result_test2",
		});
		addSegmentationTrainingJobSpy.mockReturnValue(
			Promise.resolve(addTrainingJobSpyDefault),
		);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doStartSegmentationTraining();
		});

		await waitFor(() => {
			expect(addSegmentationTrainingJobSpy).toBeCalledWith(
				paramIntegratedViewerExecute,
				controller.signal,
			);
			expect(result.current.informationMessage).toEqual([
				"Success queued segmentation training Job",
			]);
			expect(result.current.errorMessage).toBeUndefined();
			expect(result.current.isSegmentation).toBeTruthy();
			expect(result.current.isRequesting).toBeFalsy();
		});
	});

	test("doDeleteTrainingModel 引数:deleteTargetModelNameが空の場合、何もしない", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteTrainingModelSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteTrainingModel(paramDelete.trainingType, "");
		});

		await waitFor(() => {
			expect(deleteTrainingModelSpy).not.toBeCalled();
			expect(result.current.isDeleted).toBeUndefined();
		});
	});

	test("doDeleteTrainingModel deleteTrainingModelがエラーの場合、setIsDeletedにfalseをセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteTrainingModelSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteTrainingModel(
				paramDelete.trainingType,
				paramDelete.modelName,
			);
		});

		await waitFor(() => {
			expect(deleteTrainingModelSpy).toBeCalledWith(
				paramDelete,
				controller.signal,
			);
			expect(result.current.isDeleted).toBeFalsy();
		});
	});

	test("doDeleteTrainingModel deleteTrainingModelが正常の場合、setIsDeletedにtrueをセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteTrainingModelSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteTrainingModel(
				paramDelete.trainingType,
				paramDelete.modelName,
			);
		});

		await waitFor(() => {
			expect(deleteTrainingModelSpy).toBeCalledWith(
				paramDelete,
				controller.signal,
			);
			expect(result.current.isDeleted).toBeTruthy();
		});
	});

	test("doDeleteADCModel 引数:deleteTargetResultNameが空の場合、何もしない", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteADCModelSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteADCModel("");
		});

		await waitFor(() => {
			expect(deleteADCModelSpy).not.toBeCalled();
			expect(result.current.isDeleted).toBeUndefined();
		});
	});

	test("doDeleteADCModel deleteADCModelがエラーの場合、setIsDeletedにfalseをセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteADCModelSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteADCModel(paramDelete.modelName);
		});

		await waitFor(() => {
			expect(deleteADCModelSpy).toBeCalledWith(
				paramDelete.modelName,
				controller.signal,
			);
			expect(result.current.isDeleted).toBeFalsy();
		});
	});

	test("doDeleteADCModel deleteADCModelが正常の場合、setIsDeletedにtrueをセットする", async () => {
		useModelDetailSpy.mockReturnValue(useModelDetailSpyDefault);
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		deleteADCModelSpy.mockResolvedValue(undefined);

		const { result } = renderHook(() => useTrainingQueue(), { wrapper });

		act(() => {
			result.current.doDeleteADCModel(paramDelete.modelName);
		});

		await waitFor(() => {
			expect(deleteADCModelSpy).toBeCalledWith(
				paramDelete.modelName,
				controller.signal,
			);
			expect(result.current.isDeleted).toBeTruthy();
		});
	});
});
