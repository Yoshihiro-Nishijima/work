import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useMfovnoForSEMImage } from "~/features/map/hooks/useMfovnoForSEMImage";

describe("useMfovnoForSEMImage", () => {
	afterEach(() => {
		cleanup();
	});

	test("useMfovnoForSEMImage mfovnoForSEMImage初期値確認", () => {
		const { result } = renderHook(() => useMfovnoForSEMImage(), {
			wrapper,
		});
		expect(result.current.mfovnoForSEMImage).toBeUndefined();
	});

	test("setMfovnoForSEMImage mfovnoForSEMImageに値をセットする", () => {
		const expectMfovno = 808;
		const { result } = renderHook(() => useMfovnoForSEMImage(), {
			wrapper,
		});

		act(() => {
			result.current.setMfovnoForSEMImage(expectMfovno);
		});

		expect(result.current.mfovnoForSEMImage).toStrictEqual(expectMfovno);
	});
});
