import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { RefObject } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { useHtmlBigImage } from "~/features/s-fov-image/hooks/useHtmlBigImage";

const initWidth = 200;
const initHeight = 100;
const newWidth = initWidth + 100;
const newHeight = initHeight + 300;
const scale = 10;

const resultDataURLTypeJpeg = "data:image/jpeg;base64,00";
const resultDataURLTypePng = "data:image/png;base64,00";

const nullRefObjImg: RefObject<HTMLImageElement> = { current: null };
const nullRefObjCanvas: RefObject<HTMLCanvasElement> = { current: null };
// refObjectで扱うのでテストごとに新しく作る必要がある
const getInitImg = () => new Image(initWidth, initHeight);
const getInitCanvas = () => {
	const canvas = document.createElement("canvas");
	canvas.width = initWidth;
	canvas.height = initHeight;
	return canvas;
};
const newImageData = new ImageData(newWidth, newHeight);

describe("useHtmlBigImage", () => {
	afterEach(() => {
		cleanup();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("値確認 引数がそれぞれnullの場合", () => {
		const { result } = renderHook(() => useHtmlBigImage(null, null));
		expect(result.current.imgRef).toStrictEqual(nullRefObjImg);
		expect(result.current.canvasRef).toStrictEqual(nullRefObjCanvas);
		expect(result.current.GetElmImg()).toBeNull();
		expect(result.current.GetContext()).toBeNull();
		expect(result.current.GetComplete()).toBeFalsy();
	});

	test("値確認 引数がそれぞれnull以外の場合", () => {
		const initImg = getInitImg();
		const initCanvas = getInitCanvas();
		const { result } = renderHook(() => useHtmlBigImage(initImg, initCanvas));

		expect(result.current.imgRef).toStrictEqual({ current: initImg });
		expect(result.current.canvasRef).toStrictEqual({ current: initCanvas });
		expect(result.current.GetElmImg()).toStrictEqual(initImg);
		expect(result.current.GetContext()).toStrictEqual(
			initCanvas.getContext("2d"),
		);

		expect(result.current.GetComplete()).toStrictEqual(initImg.complete);
	});

	test("SetSizeImg 引数Imgがnullの場合、何もしない", () => {
		const { result } = renderHook(() => useHtmlBigImage(null, null));

		expect(result.current.imgRef).toStrictEqual(nullRefObjImg);
		act(() => {
			result.current.SetSizeImg(initWidth, initHeight, scale);
		});
		expect(result.current.imgRef).toStrictEqual(nullRefObjImg);
	});

	test("SetSizeImg 引数Imgがnull以外でscale未指定の場合、引数Imgのwidth,heightを設定", () => {
		const initImg = getInitImg();
		const { result } = renderHook(() => useHtmlBigImage(initImg, null));

		act(() => {
			result.current.SetSizeImg(initWidth, initHeight);
		});

		expect(result.current.imgRef.current?.width).toEqual(initWidth);
		expect(result.current.imgRef.current?.height).toEqual(initHeight);
	});

	test("SetSizeImg 引数Imgがnull以外でscale指定ありの場合、引数Imgのwidth,height * scaleを設定", () => {
		const initImg = getInitImg();
		const { result } = renderHook(() => useHtmlBigImage(initImg, null));

		act(() => {
			result.current.SetSizeImg(initWidth, initHeight, scale);
		});

		expect(result.current.imgRef.current?.width).toEqual(initWidth * scale);
		expect(result.current.imgRef.current?.height).toEqual(initHeight * scale);
	});

	test("SetSizeCanvas 引数canvasがnullの場合、何もしない", () => {
		const { result } = renderHook(() => useHtmlBigImage(null, null));

		expect(result.current.canvasRef).toStrictEqual(nullRefObjCanvas);
		act(() => {
			result.current.SetSizeCanvas(newWidth, newHeight);
		});
		expect(result.current.canvasRef).toStrictEqual(nullRefObjCanvas);
	});

	test("SetSizeCanvas 引数canvasがnull以外の場合、引数canvasのwidth,heightを設定", () => {
		const initCanvas = getInitCanvas();
		const { result } = renderHook(() => useHtmlBigImage(null, initCanvas));

		act(() => {
			result.current.SetSizeCanvas(newWidth, newHeight);
		});

		expect(result.current.canvasRef.current?.width).toEqual(newWidth);
		expect(result.current.canvasRef.current?.height).toEqual(newHeight);
	});

	test("SetImageData 引数imgがnullの場合、何もしない", () => {
		const initCanvas = getInitCanvas();
		const { result } = renderHook(() => useHtmlBigImage(null, initCanvas));

		act(() => {
			result.current.SetImageData(newImageData, "image/jpeg");
		});

		expect(result.current.imgRef).toStrictEqual(nullRefObjImg);
		expect(result.current.canvasRef.current?.width).toEqual(initWidth);
		expect(result.current.canvasRef.current?.height).toEqual(initHeight);
	});

	test("SetImageData 引数imgがnull以外,引数canvasがnullの場合、何もしない", () => {
		const initImg = getInitImg();

		const { result } = renderHook(() => useHtmlBigImage(initImg, null));

		act(() => {
			result.current.SetImageData(newImageData, "image/jpeg");
		});

		expect(result.current.imgRef).toStrictEqual({ current: initImg });
		expect(result.current.canvasRef).toStrictEqual(nullRefObjCanvas);
	});

	test("SetImageData 引数がnull以外,引数canvasのcontextがnullの場合、何もしない", () => {
		vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
		const initImg = getInitImg();
		const initCanvas = getInitCanvas();

		const { result } = renderHook(() => useHtmlBigImage(initImg, initCanvas));

		act(() => {
			result.current.SetImageData(newImageData, "image/jpeg");
		});

		expect(result.current.imgRef).toStrictEqual({ current: initImg });
		expect(result.current.canvasRef.current).toStrictEqual(initCanvas);
		vi.restoreAllMocks();
	});

	test("SetImageData 引数がnull以外,type指定ありの場合、img,canvasサイズおよびimg.src(type)更新", async () => {
		const initImg = getInitImg();
		const initCanvas = getInitCanvas();
		const { result } = renderHook(() => useHtmlBigImage(initImg, initCanvas));

		act(() => {
			result.current.SetImageData(newImageData, "image/jpeg");
		});

		await waitFor(() => {
			expect(result.current.imgRef.current?.width).toEqual(newWidth);
			expect(result.current.imgRef.current?.height).toEqual(newHeight);
			expect(result.current.imgRef.current?.src).toEqual(resultDataURLTypeJpeg);
			expect(result.current.canvasRef.current?.width).toEqual(newWidth);
			expect(result.current.canvasRef.current?.height).toEqual(newHeight);
			expect(
				result.current.GetContext()?.getImageData(0, 0, newWidth, newHeight)
					.data,
			).toStrictEqual(newImageData.data);
		});
	});

	test("SetImageData 引数がnull以外,type指定なしの場合、img,canvasサイズおよびimg.src(png)更新", async () => {
		const initImg = getInitImg();
		const initCanvas = getInitCanvas();
		const { result } = renderHook(() => useHtmlBigImage(initImg, initCanvas));

		act(() => {
			result.current.SetImageData(newImageData);
		});
		await waitFor(() => {
			expect(result.current.imgRef.current?.width).toEqual(newWidth);
			expect(result.current.imgRef.current?.height).toEqual(newHeight);
			expect(result.current.imgRef.current?.src).toEqual(resultDataURLTypePng);
			expect(result.current.canvasRef.current?.width).toEqual(newWidth);
			expect(result.current.canvasRef.current?.height).toEqual(newHeight);
			expect(
				result.current.GetContext()?.getImageData(0, 0, newWidth, newHeight)
					.data,
			).toStrictEqual(newImageData.data);
		});
	});
});
