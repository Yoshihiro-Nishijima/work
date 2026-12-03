import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useTrainingParamVisible } from "~/features/training-param-setting/hooks/useTrainingParamVisible";

describe("useJobProgressInfo", () => {
	afterEach(() => {
		cleanup();
	});

	test("useJobProgressInfo 初期値(false)確認", () => {
		const { result } = renderHook(() => useTrainingParamVisible(), { wrapper });

		expect(result.current.trainingParamVisible).toBeFalsy();
	});

	test("setTrainingParamVisible trueをセット", () => {
		const { result } = renderHook(() => useTrainingParamVisible(), { wrapper });

		act(() => {
			result.current.setTrainingParamVisible(true);
		});

		expect(result.current.trainingParamVisible).toBeTruthy();
	});
});
