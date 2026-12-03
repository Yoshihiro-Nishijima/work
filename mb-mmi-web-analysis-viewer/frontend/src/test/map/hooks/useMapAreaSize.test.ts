import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useMapAreaSize } from "~/features/map/hooks/useMapAreaSize";

describe("useMapAreaSize", () => {
	afterEach(() => {
		cleanup();
	});

	test("useMapAreaSize プロパティ初期値確認", () => {
		const { result } = renderHook(() => useMapAreaSize(), {
			wrapper,
		});

		expect(result.current.mapAreaWidth).toEqual(300);
		expect(result.current.mapAreaHeight).toEqual(0);
	});

	test("setMapAreaWidth mapAreaWidthに値をセットする", () => {
		const expectAreaWidth = 150;

		const { result } = renderHook(() => useMapAreaSize(), {
			wrapper,
		});

		act(() => {
			result.current.setMapAreaWidth(expectAreaWidth);
		});

		expect(result.current.mapAreaWidth).toEqual(expectAreaWidth);
	});

	test("setMapAreaHeight mapAreaHeightに値をセットする", () => {
		const expectAreaHeight = 150;

		const { result } = renderHook(() => useMapAreaSize(), {
			wrapper,
		});

		act(() => {
			result.current.setMapAreaHeight(expectAreaHeight);
		});

		expect(result.current.mapAreaHeight).toEqual(expectAreaHeight);
	});

	test("calcAndSetMapAreaHeight mapAreaHeightに値がセットされること", () => {
		const testHeight = 1080;
		const testMargin = 24 * 4;
		const dispMapNum = 4;
		const expectAreaHeight = (testHeight - testMargin) / dispMapNum;

		const { result } = renderHook(() => useMapAreaSize(), {
			wrapper,
		});

		act(() => {
			result.current.calcAndSetMapAreaHeight(
				testHeight,
				testMargin,
				dispMapNum,
			);
		});

		expect(result.current.mapAreaHeight).toEqual(expectAreaHeight);
	});
});
