import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useHtmlBigImage from "~/features/s-fov-image/hooks/useHtmlBigImage";
import { useHtmlOverlay } from "~/features/segmentation-image/hooks/useHtmlOverlay";

const imgRef: React.RefObject<HTMLImageElement> = {
	current: document.createElement("img"),
};
const canvasRef: React.RefObject<HTMLCanvasElement> = {
	current: document.createElement("canvas"),
};

const GetElmImg = vi.fn();
const naturalWidth = 200;
const naturalHeight = 100;
GetElmImg.mockReturnValue({ naturalWidth, naturalHeight });

const GetContext = vi.fn();
const drawImage = vi.fn();
const testArray = {
	data: new Uint8ClampedArray([
		0x00, 0x07, 0x0c, 0x02, 0x14, 0x05, 0x01, 0x09, 0x10, 0x0b, 0x13, 0x06,
	]),
};
const getImageData = vi.fn();
getImageData.mockReturnValue(testArray);
const createImageData = vi.fn();
createImageData.mockReturnValue({
	data: new Uint8ClampedArray(testArray.data.length),
});
GetContext.mockReturnValue({
	drawImage,
	getImageData,
	createImageData,
});

const GetComplete = vi.fn();
GetComplete.mockReturnValue(true);

const SetSizeImg = vi.fn();
const SetSizeCanvas = vi.fn();
const SetImageData = vi.fn();

const useHtmlBigImageSpyDefaultParam = {
	imgRef,
	canvasRef,
	GetElmImg,
	GetContext,
	GetComplete,
	SetSizeImg,
	SetSizeCanvas,
	SetImageData,
};
const useHtmlBigImageSpy = vi.spyOn(useHtmlBigImage, "useHtmlBigImage");

// testArray について useHtmlOverlay#setColor を行った結果
const resultArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0xff, 0x9e, 0xda, 0xe5, 0xff, 0xc4, 0x9c, 0x94, 0xff,
	]),
};

describe("useHtmlOverlay", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useHtmlBigImageSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期値がセットされること", async () => {
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.overlay.imgRef.current).toStrictEqual(null);
			expect(result.current.overlay.canvasRef.current).toStrictEqual(null);
			expect(result.current.segmentation.imgRef.current).toStrictEqual(null);
			expect(result.current.segmentation.canvasRef.current).toStrictEqual(null);
		});
	});

	test("Reload GetElmImg が null の場合は何もしない", async () => {
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetElmImg: NullGetElmImg,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});

		expect(NullGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).not.toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload GetComplete が false の場合は何もしない", async () => {
		const FalseGetComplete = vi.fn().mockReturnValue(false);
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetComplete: FalseGetComplete,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(GetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(FalseGetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload GetContext が null の場合は何もしない", async () => {
		const NullGetContext = vi.fn();
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetContext: NullGetContext,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(GetElmImg).toBeCalled();
		expect(NullGetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload 読み込み画像サイズ imgWidth <= 0 の場合は何もしない", async () => {
		const InvalidWidthGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth: 0, naturalHeight });
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetElmImg: InvalidWidthGetElmImg,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(InvalidWidthGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload 読み込み画像サイズ imgHeight <= 0 の場合は何もしない", async () => {
		const InvalidHeightGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth, naturalHeight: 0 });
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetElmImg: InvalidHeightGetElmImg,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(InvalidHeightGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload SetImageData呼び出し", async () => {
		useHtmlBigImageSpy.mockReturnValue(useHtmlBigImageSpyDefaultParam);
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(GetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
		expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
		expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
		expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
		expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
		expect(SetImageData).toBeCalledWith(resultArray, "image/png");
	});

	test("Resize GetElmImg == null の場合は何もしない", async () => {
		const scale = 10;
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy.mockReturnValue({
			...useHtmlBigImageSpyDefaultParam,
			GetElmImg: NullGetElmImg,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		expect(NullGetElmImg).toBeCalled();
		expect(SetSizeImg).not.toBeCalled();
	});

	test("Resize SetSizeImg呼び出し", async () => {
		const scale = 10;
		useHtmlBigImageSpy.mockReturnValue(useHtmlBigImageSpyDefaultParam);
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		expect(GetElmImg).toBeCalled();
		expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight, scale);
	});
});
