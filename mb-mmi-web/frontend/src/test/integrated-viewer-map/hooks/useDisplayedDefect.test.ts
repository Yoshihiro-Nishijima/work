import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useDisplayedDefect } from "~/features/integrated-viewer-map/hooks/useDisplayedDefect";

describe("useDefectDisplayProp", () => {
	afterEach(() => {
		cleanup();
	});

	test("useDisplayedDefect isDisplayedDefect初期値確認", () => {
		const { result } = renderHook(() => useDisplayedDefect(), {
			wrapper,
		});

		expect(result.current.isDisplayedDefect).toBeTruthy();
	});

	test("setIsDisplayedDefect isDisplayedDefectに false を設定する", () => {
		const { result } = renderHook(() => useDisplayedDefect(), {
			wrapper,
		});

		act(() => {
			result.current.setIsDisplayedDefect(false);
		});

		expect(result.current.isDisplayedDefect).toBeFalsy();
	});
});
