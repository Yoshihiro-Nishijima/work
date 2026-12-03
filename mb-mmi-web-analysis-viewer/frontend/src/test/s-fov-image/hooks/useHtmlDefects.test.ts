import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { DefectRecord } from "~/features/defect-list/types";
import * as useHtmlBigImage from "~/features/s-fov-image/hooks/useHtmlBigImage";
import { useHtmlDefects } from "~/features/s-fov-image/hooks/useHtmlDefects";
import * as setDefectColor from "~/features/s-fov-image/hooks/useHtmlOverlay";

/**
 * テストデータ生成
 * @param count
 * @returns
 */
function generateTestDataList(startNum: number, count: number): DefectRecord[] {
	const datalist: DefectRecord[] = [];
	for (let i = startNum; i < count + 1; i++) {
		datalist.push({
			defectId: i,
			topLeftX: i,
			topLeftY: i,
			bottomRightX: i,
			bottomRightY: i,
			abnormality: i,
			defectClass: i,
			gray: i * 100,
			grayDiff: i,
			width: i,
			height: i,
			layers: [i, i + 1],
			caughtBy: 1,
			src: `/api/capture-rate-calculator/clipping-defects-row/${i}.png`,
			coordX: 254524,
			coordY: 3689585,
			chipX: i,
			chipY: i,
			mFOVno: i,
			sFOVno: i,
			defectNo: i,
			area: i,
		});
	}
	return datalist;
}
const defectList: DefectRecord[] = generateTestDataList(1, 12);
const defectImageDataList: DefectRecord[] = generateTestDataList(13, 24);

const imgRef: React.RefObject<HTMLImageElement> = {
	current: document.createElement("img"),
};
const canvasRef: React.RefObject<HTMLCanvasElement> = {
	current: document.createElement("canvas"),
};

const testArray = {
	data: new Uint8ClampedArray([
		0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
	]),
};

const GetContext = vi.fn();
const drawImage = vi.fn();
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

// overlay用(SetImageDataは呼ばれない)
const GetElmImg = vi.fn();
const naturalWidth = 200;
const naturalHeight = 100;
GetElmImg.mockReturnValue({ naturalWidth, naturalHeight });

const GetComplete = vi.fn();
GetComplete.mockReturnValue(true);
const SetSizeImg = vi.fn();
const SetSizeCanvas = vi.fn();
const overlayUseHtmlBigImage = {
	imgRef,
	canvasRef,
	GetElmImg,
	GetContext,
	GetComplete,
	SetSizeImg,
	SetSizeCanvas,
	SetImageData: vi.fn(),
};

// defect用(SetImageData,SetSizeImgしか呼ばれない)
const defectSetImageData = vi.fn();
const defectSetSizeImg = vi.fn();
const defectUseHtmlBigImage = {
	imgRef,
	canvasRef,
	GetElmImg: vi.fn(),
	GetContext: vi.fn(),
	GetComplete: vi.fn(),
	SetSizeImg: defectSetSizeImg,
	SetSizeCanvas: vi.fn(),
	SetImageData: defectSetImageData,
};

const useHtmlBigImageSpy = vi.spyOn(useHtmlBigImage, "useHtmlBigImage");
const createNullHtmlBigImage = () => {
	return {
		imgRef: { current: null },
		canvasRef: { current: null },
		GetElmImg: vi.fn(() => null),
		GetContext: vi.fn(() => null),
		GetComplete: vi.fn(() => false),
		SetSizeImg: vi.fn(),
		SetSizeCanvas: vi.fn(),
		SetImageData: vi.fn(),
	};
};
const resultDefaultArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	]),
};
// testArray について useHtmlOverlay#setDefectColor を行った結果
const resultArray = {
	data: new Uint8ClampedArray([
		0xff, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00, 0xff,
	]),
};

const setDefectColorSpy = vi.spyOn(setDefectColor, "setDefectColor");

describe("useHtmlDefects", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useHtmlBigImageSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期状態は HtmlBigImage が全てnull", async () => {
		const nullHtmlBigImage = createNullHtmlBigImage();
		useHtmlBigImageSpy.mockReturnValue(nullHtmlBigImage);
		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.overlay).toStrictEqual(nullHtmlBigImage);
			expect(result.current.defect).toStrictEqual(nullHtmlBigImage);
		});
	});

	test("Reload overlayのImgがnullの場合は何もしない", async () => {
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetElmImg: NullGetElmImg,
			})
			.mockReturnValueOnce(defectUseHtmlBigImage);

		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});

		expect(NullGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).not.toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).not.toBeCalled();
	});

	test("Reload overlayのGetCompleteがfalseの場合は何もしない", async () => {
		const FalseGetComplete = vi.fn().mockReturnValue(false);
		useHtmlBigImageSpy
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetComplete: FalseGetComplete,
			})
			.mockReturnValueOnce(defectUseHtmlBigImage);

		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(GetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(FalseGetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).not.toBeCalled();
	});

	test("Reload overlayのGetContextがnullの場合は何もしない", async () => {
		const NullGetContext = vi.fn();
		useHtmlBigImageSpy
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetContext: NullGetContext,
			})
			.mockReturnValueOnce(defectUseHtmlBigImage);
		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(GetElmImg).toBeCalled();
		expect(NullGetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).not.toBeCalled();
	});

	test("Reload overlay画像サイズ width <= 0 の場合は何もしない", async () => {
		const InvalidWidthGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth: 0, naturalHeight });
		useHtmlBigImageSpy.mockReturnValue({
			...overlayUseHtmlBigImage,
			GetElmImg: InvalidWidthGetElmImg,
		});
		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(InvalidWidthGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).not.toBeCalled();
	});

	test("Reload overlay画像サイズ height <= 0 の場合は何もしない", async () => {
		const InvalidHeightGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth, naturalHeight: 0 });
		useHtmlBigImageSpy.mockReturnValue({
			...overlayUseHtmlBigImage,
			GetElmImg: InvalidHeightGetElmImg,
		});
		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		expect(InvalidHeightGetElmImg).toBeCalled();
		expect(GetContext).toBeCalled();
		expect(GetComplete).toBeCalled();

		expect(SetSizeImg).not.toBeCalled();
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).not.toBeCalled();
	});

	test("Reload 該当するdefect.indexが存在しない場合、setDefectColor呼び出しなし", async () => {
		useHtmlBigImageSpy
			.mockReturnValueOnce(overlayUseHtmlBigImage)
			.mockReturnValueOnce(defectUseHtmlBigImage);

		const { result } = renderHook(() => useHtmlDefects(defectImageDataList), {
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
		expect(setDefectColorSpy).not.toBeCalled();
		expect(defectSetImageData).toBeCalledWith(resultDefaultArray, "image/png");
	});

	test("Reload 該当するdefect.indexが存在する場合、setDefectColor呼び出しあり", async () => {
		useHtmlBigImageSpy
			.mockReturnValueOnce(overlayUseHtmlBigImage)
			.mockReturnValueOnce(defectUseHtmlBigImage);
		const { result } = renderHook(() => useHtmlDefects(defectList), {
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
		expect(setDefectColorSpy).toHaveBeenNthCalledWith(3, resultArray.data, 8);
		expect(defectSetImageData).toBeCalledWith(resultArray, "image/png");
	});

	test("Resize GetElmImg == null の場合は何もしない", async () => {
		const scale = 10;
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetElmImg: NullGetElmImg,
			})
			.mockReturnValueOnce(defectUseHtmlBigImage);

		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		expect(NullGetElmImg).toBeCalled();
		expect(defectSetSizeImg).not.toBeCalled();
	});

	test("Resize SetSizeImg呼び出し", async () => {
		const scale = 10;
		useHtmlBigImageSpy
			.mockReturnValueOnce(overlayUseHtmlBigImage)
			.mockReturnValueOnce(defectUseHtmlBigImage);

		const { result } = renderHook(() => useHtmlDefects(defectList), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		expect(GetElmImg).toBeCalled();
		expect(defectSetSizeImg).toBeCalledWith(naturalWidth, naturalHeight, scale);
	});
});
