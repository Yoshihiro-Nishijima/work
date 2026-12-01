import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import {
	setDefectColor,
	setTransparent,
	useOverlayImage,
} from "~/features/s-fov-image/hooks/useOverlayImage";

const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
useResultJobTypeSpy.mockReturnValue({
	jobType: "Trainable D2D",
	hasReferences: false,
	enableDefect: false,
	enableDesign: true,
	enableBoxSegment: false,
	enableIntermediate: false,
});

describe("useOverlayImage", () => {
	/**
	 * useOverlayImageでは 内部で HTMLImageElementを扱っているが
	 * 外部から 内部の onLoad イベントを発火させることはできないので
	 * それ以外のケースのみ確認する
	 */

	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useOverlayImage defectImageURL なし)", async () => {
		const { result } = renderHook(() => useOverlayImage(""), {});
		await waitFor(() => {
			expect(result.current.defectImgURL).toBeUndefined();
			expect(result.current.designImgURL).toBeUndefined();
			expect(result.current.boxSegmentImgURL).toBeUndefined();
			expect(result.current.size).toStrictEqual({ width: 0, height: 0 });
		});
	});

	test("setTransparent", () => {
		const data = new Uint8ClampedArray([
			0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
		]);
		setTransparent(data, 4);
		expect(data).toStrictEqual(
			new Uint8ClampedArray([
				0x01, 0x02, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00, 0x09, 0x0a, 0x0b, 0x0c,
			]),
		);
	});

	test("setTransparent data不正", () => {
		const data = new Uint8ClampedArray([0x01, 0x02, 0x03]);
		setTransparent(data, 2);
		expect(data).toStrictEqual(data);
	});

	test("setTransparent index不正", () => {
		const data = new Uint8ClampedArray([
			0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
		]);
		setTransparent(data, data.length);
		expect(data).toStrictEqual(data);
	});

	test("setDefectColor", () => {
		const data = new Uint8ClampedArray([
			0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
		]);
		setDefectColor(data, 4);
		expect(data).toStrictEqual(
			new Uint8ClampedArray([
				0x01, 0x02, 0x03, 0x04, 0xff, 0x00, 0x00, 0xff, 0x09, 0x0a, 0x0b, 0x0c,
			]),
		);
	});

	test("setDefectColor data不正", () => {
		const data = new Uint8ClampedArray([0x01, 0x02, 0x03]);
		setDefectColor(data, 2);
		expect(data).toStrictEqual(data);
	});

	test("setDefectColor index不正", () => {
		const data = new Uint8ClampedArray([
			0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
		]);
		setDefectColor(data, data.length);
		expect(data).toStrictEqual(data);
	});
});
