import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useRecipeVisible } from "~/features/misc/hooks/useRecipeVisible";

describe("useJobProgressInfo", () => {
	afterEach(() => {
		cleanup();
	});

	test("useJobProgressInfo recipeVisible初期値確認", () => {
		const { result } = renderHook(() => useRecipeVisible(), { wrapper });

		expect(result.current.recipeVisible).toBeFalsy();
	});

	test("useJobProgressInfo recipeVisibleに true をセットする", () => {
		const { result } = renderHook(() => useRecipeVisible(), { wrapper });

		act(() => {
			result.current.setRecipeVisible(true);
		});

		expect(result.current.recipeVisible).toBeTruthy();
	});
});
