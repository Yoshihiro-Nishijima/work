import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import type { RefObject } from "react";
import {
	type Mock,
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import type { JobType } from "~/features/recipe/types";
import * as useHtmlBigImage from "~/features/s-fov-image/hooks/useHtmlBigImage";
import { useHtmlOverlay } from "~/features/s-fov-image/hooks/useHtmlOverlay";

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

const imgRef: RefObject<HTMLImageElement> = {
	current: document.createElement("img"),
};
const canvasRef: RefObject<HTMLCanvasElement> = {
	current: document.createElement("canvas"),
};

const testArray = {
	data: new Uint8ClampedArray([
		0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c,
	]),
};
const testDefectColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x01, 0x02, 0x03, 0x20, 0x04, 0x05, 0x06, 0x20, 0x07, 0x08, 0x09,
	]),
};
const testBoxSegmentColorArray1 = {
	data: new Uint8ClampedArray([
		0x40, 0x01, 0x02, 0x03, 0x40, 0x04, 0x05, 0x06, 0x40, 0x07, 0x08, 0x09,
	]),
};
const testBoxSegmentColorArray2 = {
	data: new Uint8ClampedArray([
		0x00, 0x01, 0x02, 0x03, 0x08, 0x04, 0x05, 0x06, 0x40, 0x07, 0x08, 0x09,
	]),
};
const testDesignReferenceColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x01, 0x02, 0x03, 0x04, 0x01, 0x02, 0x03, 0x04, 0x01, 0x02, 0x03,
	]),
};
const testDesignLowerColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x01, 0x02, 0x03, 0x02, 0x04, 0x05, 0x06, 0x02, 0x07, 0x08, 0x09,
	]),
};
const testDesignTargetColorArray = {
	data: new Uint8ClampedArray([
		0x01, 0x02, 0x03, 0x04, 0x01, 0x02, 0x03, 0x04, 0x01, 0x02, 0x03, 0x04,
	]),
};
const testNoneTargetColorArray = {
	data: new Uint8ClampedArray([
		0xd0, 0x01, 0x02, 0x03, 0xd0, 0x01, 0x02, 0x03, 0xd0, 0x01, 0x02, 0x03,
	]),
};

const GetContext = vi.fn();
const drawImage = vi.fn();
const getImageData = vi.fn();
getImageData.mockReturnValue(testArray);
// refObjectで扱うのでテストごとに新しく作る必要がある
const getCreateImageData = () =>
	vi
		.fn()
		.mockReturnValue({ data: new Uint8ClampedArray(testArray.data.length) });

const createImageData = getCreateImageData();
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

const GetComplete = vi.fn().mockReturnValue(true);
const SetSizeImg = vi.fn();
const SetSizeCanvas = vi.fn();
const SetImageData = vi.fn();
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
// defect,contour,design,boxSegment用(SetImageData,SetSizeImgしか呼ばれない)
const defectSetImageData = vi.fn();
const defectSetSizeImg = vi.fn();
const contourSetImageData = vi.fn();
const contourSetSizeImg = vi.fn();
const designSetImageData = vi.fn();
const designSetSizeImg = vi.fn();
const boxSegSetImageData = vi.fn();
const boxSegSetSizeImg = vi.fn();

const defaultUseHtmlBigImage = {
	imgRef,
	canvasRef,
	GetElmImg: vi.fn(),
	GetContext: vi.fn(),
	GetComplete: vi.fn(),
	SetSizeImg: vi.fn(),
	SetSizeCanvas: vi.fn(),
	SetImageData: vi.fn(),
};

const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
const jobType: JobType | undefined = undefined;
const hasReferences = false;
const enableDefect = false;
const enableDesign = true;
const enableBoxSegment = false;
const enableIntermediate = false;
const useResultJobTypeSpyDefault = {
	jobType,
	hasReferences,
	enableDefect,
	enableDesign,
	enableBoxSegment,
	enableIntermediate,
};

const pngType = "image/png";
// testArray について useHtmlOverlay#setxxxColor を行った結果
const resultDefectColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0x00, 0xff, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00, 0xff,
	]),
};
const resultBoxSegmentColorArray = {
	data: new Uint8ClampedArray([
		0xff, 0x33, 0x99, 0xff, 0xff, 0x33, 0x99, 0xff, 0x00, 0x00, 0x00, 0x00,
	]),
};
const resultDesignReferenceColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0x00, 0x80, 0x00, 0xff, 0xff, 0x80, 0x00, 0xff, 0xff,
	]),
};
const resultDesignLowerColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0x00, 0xff, 0xff, 0xff,
	]),
};
const resultDesignTargetColorArray = {
	data: new Uint8ClampedArray([
		0x00, 0xff, 0x80, 0xff, 0x00, 0xff, 0x80, 0xff, 0x00, 0xff, 0x80, 0xff,
	]),
};
const resultDefaultArray = {
	data: new Uint8ClampedArray([
		0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	]),
};

// useHtmlBigImageSpyが5回呼ばれる分の戻り値をセット
const setHtmlBigImageSpy = (GetContext: Mock) => {
	useHtmlBigImageSpy
		// overlay
		.mockReturnValueOnce({
			...overlayUseHtmlBigImage,
			GetContext,
		})
		// defect
		.mockReturnValueOnce({
			...defaultUseHtmlBigImage,
			SetImageData: defectSetImageData,
			SetSizeImg: defectSetSizeImg,
		})
		// contour
		.mockReturnValueOnce({
			...defaultUseHtmlBigImage,
			SetImageData: contourSetImageData,
			SetSizeImg: contourSetSizeImg,
		})
		// design
		.mockReturnValueOnce({
			...defaultUseHtmlBigImage,
			SetImageData: designSetImageData,
			SetSizeImg: designSetSizeImg,
		})
		// boxSegment
		.mockReturnValueOnce({
			...defaultUseHtmlBigImage,
			SetImageData: boxSegSetImageData,
			SetSizeImg: boxSegSetSizeImg,
		});
};

describe("useHtmlOverlay", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useHtmlBigImageSpy.mockReset();
		useResultJobTypeSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期状態は HtmlBigImage が全てnull", async () => {
		const nullHtmlBigImage = createNullHtmlBigImage();
		useHtmlBigImageSpy.mockReturnValue(nullHtmlBigImage);
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.overlay).toStrictEqual(nullHtmlBigImage);
			expect(result.current.defect).toStrictEqual(nullHtmlBigImage);
			expect(result.current.contour).toStrictEqual(nullHtmlBigImage);
			expect(result.current.design).toStrictEqual(nullHtmlBigImage);
			expect(result.current.boxSegment).toStrictEqual(nullHtmlBigImage);
		});
	});

	test("Reload overlayのImgがnullの場合は何もしない", async () => {
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy
			.mockReturnValue(defaultUseHtmlBigImage)
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetElmImg: NullGetElmImg,
			});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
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

	test("Reload overlayのGetCompleteがfalseの場合は何もしない", async () => {
		const FalseGetComplete = vi.fn().mockReturnValue(false);
		useHtmlBigImageSpy
			.mockReturnValue(defaultUseHtmlBigImage)
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetComplete: FalseGetComplete,
			});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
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

	test("Reload overlayのGetContextがnullの場合は何もしない", async () => {
		const NullGetContext = vi.fn();
		useHtmlBigImageSpy
			.mockReturnValue(defaultUseHtmlBigImage)
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetContext: NullGetContext,
			});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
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
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload overlay画像サイズ width <= 0 の場合は何もしない", async () => {
		const InvalidWidthGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth: 0, naturalHeight });
		useHtmlBigImageSpy
			.mockReturnValue(defaultUseHtmlBigImage)
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetElmImg: InvalidWidthGetElmImg,
			});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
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
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload overlay画像サイズ height <= 0 の場合は何もしない", async () => {
		const InvalidHeightGetElmImg = vi
			.fn()
			.mockReturnValue({ naturalWidth, naturalHeight: 0 });
		useHtmlBigImageSpy
			.mockReturnValue(defaultUseHtmlBigImage)
			.mockReturnValueOnce({
				...overlayUseHtmlBigImage,
				GetElmImg: InvalidHeightGetElmImg,
			});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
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
		expect(SetSizeCanvas).not.toBeCalled();
		expect(drawImage).not.toBeCalled();
		expect(getImageData).not.toBeCalled();
		expect(createImageData).not.toBeCalled();
		expect(SetImageData).not.toBeCalled();
	});

	test("Reload overlay画像ありDefectあり", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testDefectColorArray);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(
				resultDefectColorArray,
				pngType,
			);
			expect(contourSetImageData).toBeCalledWith(
				resultDefectColorArray,
				pngType,
			);
			expect(designSetImageData).toBeCalledWith(
				resultDefectColorArray,
				pngType,
			);
			expect(boxSegSetImageData).toBeCalledWith(
				resultDefectColorArray,
				pngType,
			);
		});
	});

	test("Reload overlay画像あり,Defect,BoxSegmentationなし,Segmentation色対象外", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testBoxSegmentColorArray1);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "D2D";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});

		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(contourSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(designSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(boxSegSetImageData).toBeCalledWith(resultDefaultArray, pngType);
		});
	});

	test("Reload overlay画像あり,Defect,BoxSegmentationなし,Segmentation色対象対象JobType", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testBoxSegmentColorArray1);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Trainable D2DB";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(contourSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(designSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(boxSegSetImageData).toBeCalledWith(resultDefaultArray, pngType);
		});
	});

	test("Reload overlay画像あり,BoxSegmentationあり,Segmentation色対象JobType", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testBoxSegmentColorArray2);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Trainable D2DB";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(
				resultBoxSegmentColorArray,
				pngType,
			);
			expect(contourSetImageData).toBeCalledWith(
				resultBoxSegmentColorArray,
				pngType,
			);
			expect(designSetImageData).toBeCalledWith(
				resultBoxSegmentColorArray,
				pngType,
			);
			expect(boxSegSetImageData).toBeCalledWith(
				resultBoxSegmentColorArray,
				pngType,
			);
		});
	});

	test("Reload overlay画像あり,Design Referenceあり", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testDesignReferenceColorArray);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Camera";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(
				resultDesignReferenceColorArray,
				pngType,
			);
			expect(contourSetImageData).toBeCalledWith(
				resultDesignReferenceColorArray,
				pngType,
			);
			expect(designSetImageData).toBeCalledWith(
				resultDesignReferenceColorArray,
				pngType,
			);
			expect(boxSegSetImageData).toBeCalledWith(
				resultDesignReferenceColorArray,
				pngType,
			);
		});
	});

	test("Reload overlay画像あり,Design Lowerあり", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testDesignLowerColorArray);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Matching";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(
				resultDesignLowerColorArray,
				pngType,
			);
			expect(contourSetImageData).toBeCalledWith(
				resultDesignLowerColorArray,
				pngType,
			);
			expect(designSetImageData).toBeCalledWith(
				resultDesignLowerColorArray,
				pngType,
			);
			expect(boxSegSetImageData).toBeCalledWith(
				resultDesignLowerColorArray,
				pngType,
			);
		});
	});

	test("Reload overlay画像あり,Design Targetあり", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testDesignTargetColorArray);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Matching";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(
				resultDesignTargetColorArray,
				pngType,
			);
			expect(contourSetImageData).toBeCalledWith(
				resultDesignTargetColorArray,
				pngType,
			);
			expect(designSetImageData).toBeCalledWith(
				resultDesignTargetColorArray,
				pngType,
			);
			expect(boxSegSetImageData).toBeCalledWith(
				resultDesignTargetColorArray,
				pngType,
			);
		});
	});

	test("Reload overlay画像あり,defect,BoxSegment,Design全てなし", async () => {
		const createImageData = getCreateImageData();
		const getImageData = vi.fn().mockReturnValue(testNoneTargetColorArray);
		const GetContext = vi.fn().mockReturnValue({
			drawImage,
			getImageData,
			createImageData,
		});
		setHtmlBigImageSpy(GetContext);
		const jobType: JobType | undefined = "Matching";
		useResultJobTypeSpy.mockReturnValue({
			...useResultJobTypeSpyDefault,
			jobType,
		});
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Reload();
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(GetContext).toBeCalled();
			expect(GetComplete).toBeCalled();

			expect(SetSizeImg).toBeCalledWith(naturalWidth, naturalHeight);
			expect(SetSizeCanvas).toBeCalledWith(naturalWidth, naturalHeight);
			expect(drawImage).toBeCalledWith({ naturalWidth, naturalHeight }, 0, 0);
			expect(getImageData).toBeCalledWith(0, 0, naturalWidth, naturalHeight);
			expect(createImageData).toBeCalledWith(naturalWidth, naturalHeight);
			expect(defectSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(contourSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(designSetImageData).toBeCalledWith(resultDefaultArray, pngType);
			expect(boxSegSetImageData).toBeCalledWith(resultDefaultArray, pngType);
		});
	});

	test("Resize GetElmImg == null の場合は何もしない", async () => {
		const scale = 10;
		const NullGetElmImg = vi.fn().mockReturnValue(null);
		useHtmlBigImageSpy.mockReturnValue({
			...defaultUseHtmlBigImage,
			GetElmImg: NullGetElmImg,
		});
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);
		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		await waitFor(() => {
			expect(NullGetElmImg).toBeCalled();
			expect(SetSizeImg).not.toBeCalled();
		});
	});

	test("Resize SetSizeImg呼び出し", async () => {
		const scale = 10;
		setHtmlBigImageSpy(GetContext);
		useResultJobTypeSpy.mockReturnValue(useResultJobTypeSpyDefault);

		const { result } = renderHook(() => useHtmlOverlay(), {
			wrapper,
		});

		act(() => {
			result.current.Resize(scale);
		});
		await waitFor(() => {
			expect(GetElmImg).toBeCalled();
			expect(defectSetSizeImg).toBeCalledWith(
				naturalWidth,
				naturalHeight,
				scale,
			);
			expect(contourSetSizeImg).toBeCalledWith(
				naturalWidth,
				naturalHeight,
				scale,
			);
			expect(designSetSizeImg).toBeCalledWith(
				naturalWidth,
				naturalHeight,
				scale,
			);
			expect(boxSegSetSizeImg).toBeCalledWith(
				naturalWidth,
				naturalHeight,
				scale,
			);
		});
	});
});
