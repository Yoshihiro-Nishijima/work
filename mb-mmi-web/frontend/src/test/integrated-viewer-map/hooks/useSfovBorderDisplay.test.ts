import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useSfovBorderDisplay } from "~/features/integrated-viewer-map/hooks/useSfovBorderDisplay";

describe("useSfovBorderDisplayProp", () => {
	afterEach(() => {
		cleanup();
	});

	test("useSfovBorderDisplay isSfovBorderDisplay初期値確認", () => {
		const { result } = renderHook(() => useSfovBorderDisplay(), {
			wrapper,
		});

		expect(result.current.isSfovBorderDisplay).toBeFalsy();
	});

	test("setIsSfovBorderDisplay isSfovBorderDisplayに true をセットする", () => {
		const { result } = renderHook(() => useSfovBorderDisplay(), {
			wrapper,
		});

		act(() => {
			result.current.setIsSfovBorderDisplay(true);
		});

		expect(result.current.isSfovBorderDisplay).toBeTruthy();
	});
});
