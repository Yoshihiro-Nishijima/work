import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useViewport } from "~/features/training-mode/hooks/useViewport";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const viewprot = vi.fn();
const testViewport = new viewprot();
const toWorldFn = vi.fn();
testViewport.toWorld = toWorldFn;

describe("useViewport", () => {
	afterEach(() => {
		cleanup();
	});

	test("useViewport viewportの初期値確認", () => {
		const { result } = renderHook(() => useViewport(), {
			wrapper,
		});

		expect(result.current.viewport).toBeUndefined();
	});

	test("useViewport setViewportに値をセットする", () => {
		const { result } = renderHook(() => useViewport(), {
			wrapper,
		});

		act(() => {
			result.current.setViewport(testViewport);
		});
		expect(result.current.viewport).toStrictEqual(testViewport);
	});

	test("toWorld viewportがundefined以外の場合、viewport.toWorldが呼ばれること", () => {
		const { result } = renderHook(() => useViewport(), {
			wrapper,
		});

		act(() => {
			result.current.setViewport(testViewport);
		});

		act(() => {
			result.current.toWorld(1, 2);
		});

		expect(toWorldFn).toBeCalledWith(1, 2);
	});

	test("toWorld viewportがundefinedの場合、undefinedを返却する", () => {
		const { result } = renderHook(() => useViewport(), {
			wrapper,
		});

		act(() => {
			result.current.setViewport(undefined);
		});

		expect(result.current.toWorld(1, 2)).toBeUndefined();
	});
});
