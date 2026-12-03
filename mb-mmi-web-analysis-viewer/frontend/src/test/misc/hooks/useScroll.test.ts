import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useScroll } from "~/features/misc/hooks/useScroll";

const initScroll = { x: 0, y: 0, smooth: false };
const expectScroll = { x: 11, y: 12, smooth: true };

describe("useScroll", () => {
	afterEach(() => {
		cleanup();
	});

	test("useScroll scroll初期値確認", () => {
		const { result } = renderHook(() => useScroll(), {
			wrapper,
		});

		expect(result.current.scroll).toEqual(initScroll);
	});

	test("useScroll scrollに値をセットする", () => {
		const { result } = renderHook(() => useScroll(), {
			wrapper,
		});

		act(() => {
			result.current.setScroll(expectScroll);
		});

		expect(result.current.scroll).toEqual(expectScroll);
	});
});
