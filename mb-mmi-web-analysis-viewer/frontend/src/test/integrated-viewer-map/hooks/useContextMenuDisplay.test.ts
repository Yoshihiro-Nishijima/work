import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	DEFAULT_CONTEXT_MENU_POINT,
	useContextMenuDisplay,
} from "~/features/integrated-viewer-map/hooks/useContextMenuDisplay";

describe("useContextMenuDisplayProp", () => {
	afterEach(() => {
		cleanup();
	});
	test("useContextMenuDisplay プロパティ初期値確認", () => {
		const { result } = renderHook(() => useContextMenuDisplay(), {
			wrapper,
		});

		expect(result.current.isContextMenuDisplay).toBeFalsy();
		expect(result.current.contextMenuPoint).toEqual(DEFAULT_CONTEXT_MENU_POINT);
	});

	test("setIsContextMenuDisplay isContextMenuDisplayに true を設定する", () => {
		const { result } = renderHook(() => useContextMenuDisplay(), {
			wrapper,
		});

		act(() => {
			result.current.setIsContextMenuDisplay(true);
		});

		expect(result.current.isContextMenuDisplay).toBeTruthy();
	});

	test("setContextMenuPoint contextMenuPointに値をセットする", () => {
		const contextMenuPoint = new Point(1, 2);

		const { result } = renderHook(() => useContextMenuDisplay(), {
			wrapper,
		});

		act(() => {
			result.current.setContextMenuPoint(contextMenuPoint);
		});

		expect(result.current.contextMenuPoint).toEqual(contextMenuPoint);
	});
});
