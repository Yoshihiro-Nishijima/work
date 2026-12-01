import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import type { TrainableModelData } from "~/features/job-manager-info/types";
import * as getSelectedFovListForTrainingModel from "~/features/training-mode/api/getSelectedSFovListForTrainingModel";
import { useSelectedSFovListForTrainingModel } from "~/features/training-mode/hooks/useSelectedSFovListForTrainingModel";
import * as useSelectedModel from "~/features/training-param-setting/hooks/useSelectedModel";
import type { GetTrainingDetailParam } from "~/features/training-param-setting/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const imageIdList = [4, 6, 10];

const useSelectedModelSpy = vi.spyOn(useSelectedModel, "useSelectedModel");
const selectedModel: TrainableModelData = {
	type: "D2D",
	status: 0,
	modelName: "D2D_Model",
	executionDate: 0,
	processTime: 0,
	error: "",
	imageNum: 0,
	recipe: "",
	resultName: "resultName",
};
const useSelectedModelSpyDefault = {
	selectedModel,
	setSelectedModel: vi.fn(),
};

const getSelectedFovListForTrainingModelSpy = vi.spyOn(
	getSelectedFovListForTrainingModel,
	"getSelectedFovListForTrainingModel",
);
const controller = new AbortController();
const param: GetTrainingDetailParam = {
	type: selectedModel.type,
	modelName: selectedModel.modelName,
};

describe("useSelectedSFovListForTrainingModel", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useSelectedModelSpy.mockReset();
		getSelectedFovListForTrainingModelSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSelectedSFovListForTrainingModel selectedSFovListForTrainingModel初期値確認", async () => {
		const { result } = renderHook(() => useSelectedSFovListForTrainingModel(), {
			wrapper,
		});

		expect(result.current.selectedSFovListForTrainingModel).toEqual([]);
	});

	test("useSelectedSFovListForTrainingModel selectedModelがundefinedの場合、何もしない", async () => {
		useSelectedModelSpy.mockReturnValue({
			...useSelectedModelSpyDefault,
			selectedModel: undefined,
		});

		const { result } = renderHook(() => useSelectedSFovListForTrainingModel(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSelectedFovListForTrainingModelSpy).not.toBeCalled();
			expect(result.current.selectedSFovListForTrainingModel).toEqual([]);
		});
	});

	test("useSelectedSFovListForTrainingModel getSelectedFovListForTrainingModelがエラーの場合、取得結果をセットしない", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getSelectedFovListForTrainingModelSpy.mockReturnValue(
			Promise.reject(new Error("fail")),
		);

		const { result } = renderHook(() => useSelectedSFovListForTrainingModel(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSelectedFovListForTrainingModelSpy).toBeCalledWith(
				param,
				controller.signal,
			);
			expect(result.current.selectedSFovListForTrainingModel).toEqual([]);
		});
	});

	test("useSelectedSFovListForTrainingModel getSelectedFovListForTrainingModelが正常の場合、取得結果をセットする", async () => {
		useSelectedModelSpy.mockReturnValue(useSelectedModelSpyDefault);
		getSelectedFovListForTrainingModelSpy.mockReturnValue(
			Promise.resolve(imageIdList),
		);

		const { result } = renderHook(() => useSelectedSFovListForTrainingModel(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSelectedFovListForTrainingModelSpy).toBeCalledWith(
				param,
				controller.signal,
			);
			expect(result.current.selectedSFovListForTrainingModel).toEqual(
				imageIdList,
			);
		});
	});
});
