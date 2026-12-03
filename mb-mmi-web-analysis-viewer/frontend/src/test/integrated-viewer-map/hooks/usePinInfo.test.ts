import { act, cleanup, renderHook } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { scaleAtom } from "~/features/integrated-viewer-map/hooks/useMapInfo";
import {
	getPinSizeSelector,
	usePinInfo,
} from "~/features/integrated-viewer-map/hooks/usePinInfo";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const scaleAtomSpy = vi.spyOn(scaleAtom, "read");

describe("usePinInfo", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("usePinInfo pinPoint初期値確認", () => {
		const { result } = renderHook(() => usePinInfo(), {
			wrapper,
		});

		expect(result.current.pinPoint).toBeUndefined();
	});

	test("setPinPoint pinPointに値をセットする", () => {
		const testPinPoint = new Point(300, 400);

		const { result } = renderHook(() => usePinInfo(), {
			wrapper,
		});

		act(() => {
			result.current.setPinPoint(testPinPoint);
		});

		expect(result.current.pinPoint).toEqual(testPinPoint);
	});

	test("getPinSizeSelector scaleが0の場合", () => {
		const scale = 0;
		scaleAtomSpy.mockReturnValue(scale);

		const { result } = renderHook(() => useAtomValue(getPinSizeSelector), {
			wrapper,
		});

		expect(result.current).toEqual(scale);
	});

	test("getPinSizeSelector scaleが0以外の場合", () => {
		const PIN_SIZE = 50.0;
		const scale = 10;
		scaleAtomSpy.mockReturnValue(scale);

		const { result } = renderHook(() => useAtomValue(getPinSizeSelector), {
			wrapper,
		});

		expect(result.current).toEqual(PIN_SIZE / scale);
	});
});
