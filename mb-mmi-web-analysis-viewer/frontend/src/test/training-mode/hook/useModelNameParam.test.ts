import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useModelNameParam } from "~/features/training-mode/hooks/useModelNameParam";

describe("useModelNameParam", () => {
	afterEach(() => {
		cleanup();
	});

	test("useTrainingTypeParam プロパティの初期値確認", () => {
		const { result } = renderHook(() => useModelNameParam(), { wrapper });

		expect(result.current.modelName).toEqual("");
		expect(result.current.isValidModelName).toBeFalsy();
		expect(result.current.baseModelName).toEqual("");
	});

	test("useTrainingTypeParam setModelNameに値をセットする", () => {
		const testModelName = "20241016_123456_RecipeName0101_D2D";
		const { result } = renderHook(() => useModelNameParam(), { wrapper });

		act(() => {
			result.current.setModelName(testModelName);
		});
		expect(result.current.modelName).toEqual(testModelName);
	});

	test("useTrainingTypeParam setIsValidModelNameにtrueをセットする", () => {
		const { result } = renderHook(() => useModelNameParam(), { wrapper });

		act(() => {
			result.current.setIsValidModelName(true);
		});

		expect(result.current.isValidModelName).toBeTruthy();
	});

	test("useTrainingTypeParam setBaseModelNameに値をセットする", () => {
		const testBaseModelName = "20241016_123456_baseModelName_D2DB";
		const { result } = renderHook(() => useModelNameParam(), { wrapper });

		act(() => {
			result.current.setBaseModelName(testBaseModelName);
		});

		expect(result.current.baseModelName).toEqual(testBaseModelName);
	});
});
