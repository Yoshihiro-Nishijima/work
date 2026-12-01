import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useMapClickedStatus } from "~/features/misc/hooks/useMapClickedStatus";

describe("useMapClickedStatus", () => {
	afterEach(() => {
		cleanup();
	});

	test("useMapClickedStatus clickedPoint初期値確認", () => {
		const { result } = renderHook(() => useMapClickedStatus(), {
			wrapper,
		});

		expect(result.current.clickedPoint).toBeUndefined();
	});

	test("clickedPointに値をセットする", () => {
		const testClickedPoint = new Point(1, 2);

		const { result } = renderHook(() => useMapClickedStatus(), {
			wrapper,
		});

		act(() => {
			result.current.setClickedPoint(testClickedPoint);
		});

		expect(result.current.clickedPoint).toEqual(testClickedPoint);
	});

	test("クリック時のclient座標を保持する", () => {
		const { result } = renderHook(() => useMapClickedStatus(), { wrapper });
		act(() => {
			result.current.setClickedPoint(new Point(1, 2), 0, "", {
				x: 120,
				y: 240,
			});
		});

		expect(result.current.clientPosition).toEqual({ x: 120, y: 240 });
	});

	test("undefinedを設定すると現在イベントをクリアする", () => {
		const { result } = renderHook(() => useMapClickedStatus(), { wrapper });
		act(() => result.current.setClickedPoint(new Point(1, 2)));

		act(() => result.current.setClickedPoint(undefined));

		expect(result.current.clickedPoint).toBeUndefined();
	});
});
