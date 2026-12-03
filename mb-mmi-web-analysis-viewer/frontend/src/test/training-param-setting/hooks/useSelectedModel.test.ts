import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import type { TrainableModelData } from "~/features/job-manager-info/types";
import { useSelectedModel } from "~/features/training-param-setting/hooks/useSelectedModel";

const testSelectedModel: TrainableModelData = {
	type: "D2D",
	status: 0,
	modelName: "D2D_Model",
	executionDate: 1234,
	processTime: 5678,
	error: "",
	imageNum: 2,
	recipe: "test_recipe",
	resultName: "test_resultName",
};

describe("useSelectedModel", () => {
	afterEach(() => {
		cleanup();
	});

	test("useSelectedModel 初期値(undefined)確認", () => {
		const { result } = renderHook(() => useSelectedModel(), { wrapper });

		expect(result.current.selectedModel).toBeUndefined();
	});

	test("setSelectedModel testSelectedModelをセット", () => {
		const { result } = renderHook(() => useSelectedModel(), { wrapper });

		act(() => {
			result.current.setSelectedModel(testSelectedModel);
		});

		expect(result.current.selectedModel).toStrictEqual(testSelectedModel);
	});
});
