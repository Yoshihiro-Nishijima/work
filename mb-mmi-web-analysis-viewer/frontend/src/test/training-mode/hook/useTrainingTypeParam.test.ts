import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useTrainingTypeParam } from "~/features/training-mode/hooks/useTrainingTypeParam";

describe("useTrainingTypeParam", () => {
	afterEach(() => {
		cleanup();
	});

	test("useTrainingTypeParam useTrainingTypeParamの初期値確認", () => {
		const { result } = renderHook(() => useTrainingTypeParam(), { wrapper });

		expect(result.current.trainingType).toEqual("D2D");
	});

	test("useTrainingTypeParam setTrainingTypeに値をセットする", () => {
		const trainingTypeD2DB = "D2DB";
		const { result } = renderHook(() => useTrainingTypeParam(), { wrapper });

		act(() => {
			result.current.setTrainingType(trainingTypeD2DB);
		});

		expect(result.current.trainingType).toEqual(trainingTypeD2DB);
	});
});
