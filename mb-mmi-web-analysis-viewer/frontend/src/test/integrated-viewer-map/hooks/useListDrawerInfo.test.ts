import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useListDrawerInfo } from "~/features/integrated-viewer-map/hooks/useListDrawerInfo";

const LIST_DRAWER_WIDTH = 380;

describe("useListDrawerInfo", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値確認", () => {
		const { result } = renderHook(() => useListDrawerInfo(), {
			wrapper,
		});
		expect(result.current.isListDrawerOpen).toBeFalsy();
		expect(result.current.listDrawerWidth).toEqual(LIST_DRAWER_WIDTH);
	});

	test("isListDrawerOpen true設定", () => {
		const { result } = renderHook(() => useListDrawerInfo(), {
			wrapper,
		});

		act(() => {
			result.current.setListDrawerOpen(true);
		});
		expect(result.current.isListDrawerOpen).toBeTruthy();
	});

	test("listDrawerWidth 0設定", () => {
		const drawerClosedWidth = 0;
		const { result } = renderHook(() => useListDrawerInfo(), {
			wrapper,
		});

		act(() => {
			result.current.setListDrawerWidth(drawerClosedWidth);
		});
		expect(result.current.listDrawerWidth).toEqual(drawerClosedWidth);
	});
});
