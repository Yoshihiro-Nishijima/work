import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DOMAIN_API } from "~/config";
import type { Pagination } from "~/features/job-manager-info/types";
import * as useModel from "~/features/misc/hooks/useModel";
import * as useScroll from "~/features/misc/hooks/useScroll";
import * as useSegmentationImageList from "~/features/segmentation-image-list/hooks/useSegmentationImageList";
import type { SegmentationImage } from "~/features/segmentation-image-list/types";
import { SegmentationSEMImage } from "~/features/segmentation-image/components/SegmentationSEMImage";
import classes from "~/features/segmentation-image/css/style.module.css";
import * as useHtmlOverlay from "~/features/segmentation-image/hooks/useHtmlOverlay";
import * as useSegmentationImageViewProp from "~/features/segmentation-image/hooks/useSegmentationImageViewProp";
import {
	type Scroll,
	type SegmentationImageViewProps,
	defaultImageView,
} from "~/features/segmentation-image/types";

const useModelSpy = vi.spyOn(useModel, "useModel");
const model = "testModel";

const useScrollSpy = vi.spyOn(useScroll, "useScroll");
const scroll: Scroll = {
	x: 0,
	y: 0,
	smooth: false,
};
const setScroll = vi.fn();

const useSegmentationImageListSpy = vi.spyOn(
	useSegmentationImageList,
	"useSegmentationImageList",
);
const modelName = "testModel";
const imageList: SegmentationImage[] = [
	{
		trainingImageNo: 1,
		resultNo: 1,
		areaNo: 1,
		mfovNo: 1,
		sfovNo: 1,
	},
	{
		trainingImageNo: 2,
		resultNo: 1,
		areaNo: 1,
		mfovNo: 1,
		sfovNo: 2,
	},
	{
		trainingImageNo: 3,
		resultNo: 1,
		areaNo: 1,
		mfovNo: 2,
		sfovNo: 1,
	},
];
const total = 3;
const pagination: Pagination = {
	pageSize: 100000,
	page: 0,
};
const selectedFov: SegmentationImage = {
	trainingImageNo: 1,
	resultNo: 1,
	areaNo: 1,
	mfovNo: 1,
	sfovNo: 1,
};
const setPagination = vi.fn();
const setSelectedFovNo = vi.fn();

const useSegmentationImageViewPropSpy = vi.spyOn(
	useSegmentationImageViewProp,
	"useSegmentationImageViewProp",
);
const setMagnification = vi.fn();
const setCenterXY = vi.fn();
const overlayReload = vi.fn();
const overlayResize = vi.fn();
const setViewWH = vi.fn();

const useHtmlOverlaySpy = vi.spyOn(useHtmlOverlay, "useHtmlOverlay");
const overlayObj = {
	overlay: {
		imgRef: { current: document.createElement("img") },
		GetComplete: () => true,
		GetElmImg: () => null,
		GetContext: () => null,
	} as ReturnType<typeof useHtmlOverlay.useHtmlOverlay>["overlay"],
	segmentation: {} as ReturnType<
		typeof useHtmlOverlay.useHtmlOverlay
	>["segmentation"],
	Reload: overlayReload,
	Resize: overlayResize,
};
useHtmlOverlaySpy.mockReturnValue(
	overlayObj as ReturnType<typeof useHtmlOverlay.useHtmlOverlay>,
);

const segmentationChangedImageView: SegmentationImageViewProps = {
	showSegmentation: false,
	segmentationAlpha: defaultImageView.segmentationAlpha + 10,
	magnification: defaultImageView.magnification * 1.1,
	showScale: !defaultImageView.showScale,
	centerX: defaultImageView.centerX + 10,
	centerY: defaultImageView.centerY + 10,
	viewW: defaultImageView.viewW + 10,
	viewH: defaultImageView.viewH + 10,
};

// selectedFov=undefined時のデフォルト画像src
const defaultSemImageSrc = `${DOMAIN_API}/models/${model}/1-1-1-1-sem.bmp`;
const defaultOverlaySrc = `${DOMAIN_API}/models/${model}/1-1-1-1-segmentation.png`;
// selectedFovの画像src
const semImageSrc = `${DOMAIN_API}/models/${model}/${selectedFov.resultNo}-${selectedFov.areaNo}-${selectedFov.mfovNo}-${selectedFov.sfovNo}-sem.bmp`;
const overlayImageSrc = `${DOMAIN_API}/models/${model}/${selectedFov.resultNo}-${selectedFov.areaNo}-${selectedFov.mfovNo}-${selectedFov.sfovNo}-segmentation.png`;

const defaultUseModelReturn = { model, setModel: vi.fn() };
useModelSpy.mockReturnValue(defaultUseModelReturn);

const defaultUseSegmentationImageListReturn = {
	modelName,
	imageList,
	total,
	pagination,
	selectedFov,
	setPagination,
	setSelectedFovNo,
};
useSegmentationImageListSpy.mockReturnValue(
	defaultUseSegmentationImageListReturn,
);

const defaultUseScrollReturn = { scroll, setScroll };
useScrollSpy.mockReturnValue(defaultUseScrollReturn);

const defaultUseSegmentationImageViewPropReturn = {
	imageViewProp: segmentationChangedImageView,
	setShowSegmentation: vi.fn(),
	setSegmentationAlpha: vi.fn(),
	setMagnification,
	setViewWH,
	setCenterXY,
	setShowScale: vi.fn(),
};
useSegmentationImageViewPropSpy.mockReturnValue(
	defaultUseSegmentationImageViewPropReturn,
);

describe("SegmentationSEMImage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("imageViewPropがdefaultのとき SEM画像、セグメンテーション画像が正しいsrcで表示される", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});

			// Act
			render(<SegmentationSEMImage />);

			// Assert
			const imgElement = screen.getAllByRole("img");
			expect(imgElement[0]?.getAttribute("src")).toBe(semImageSrc);
			expect(getComputedStyle(imgElement[0]).zIndex).toBe("1");

			expect(imgElement[1]?.getAttribute("src")).toBe(overlayImageSrc);
			expect(getComputedStyle(imgElement[1]).zIndex).toBe("2");
		});

		test("showSegmentation=true の場合 セグメンテーション画像が表示される", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, showSegmentation: true },
			});

			// Act
			const { container } = render(<SegmentationSEMImage />);

			// Assert
			const imgs = container.querySelectorAll("img");
			expect((imgs[1] as HTMLImageElement).hidden).toBe(false);
		});

		test("showSegmentation=false の場合 セグメンテーション画像が非表示になる", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, showSegmentation: false },
			});

			// Act
			const { container } = render(<SegmentationSEMImage />);

			// Assert
			const imgs = container.querySelectorAll("img");
			expect((imgs[1] as HTMLImageElement).hidden).toBe(true);
		});

		test("selectedFovがundefinedの場合 デフォルト値で画像が表示される", () => {
			// Arrange
			useSegmentationImageListSpy.mockReturnValue({
				...defaultUseSegmentationImageListReturn,
				selectedFov: undefined,
			});
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});

			// Act
			render(<SegmentationSEMImage />);

			// Assert
			const imgElement = screen.getAllByRole("img");
			expect(imgElement[0]?.getAttribute("src")).toBe(defaultSemImageSrc);
			expect(imgElement[1]?.getAttribute("src")).toBe(defaultOverlaySrc);
		});

		test("magnification < 1 のとき semImage の className が auto になる", () => {
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, magnification: 0.5 },
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;
			// テストで安定した期待値を出すためパネルサイズを固定
			Object.defineProperty(panel, "offsetWidth", {
				value: 1024,
				configurable: true,
			});
			Object.defineProperty(panel, "offsetHeight", {
				value: 768,
				configurable: true,
			});

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 400,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 300,
				configurable: true,
			});

			fireEvent.load(img);

			expect(img.className).toBe(classes.auto);
		});

		test("magnification >= 1 のとき semImage の className が pixelated になる", () => {
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, magnification: 1.5 },
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;
			// テストで安定した期待値を出すためパネルサイズを固定
			Object.defineProperty(panel, "offsetWidth", {
				value: 1024,
				configurable: true,
			});
			Object.defineProperty(panel, "offsetHeight", {
				value: 768,
				configurable: true,
			});

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 400,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 300,
				configurable: true,
			});

			fireEvent.load(img);

			expect(img.className).toBe(classes.pixelated);
		});
	});

	describe("画像ロード時(onLoadImage)", () => {
		test("complete=true, scMax.x=0, scMax.y=0, panel が大きい場合", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;
			Object.defineProperty(panel, "offsetWidth", {
				value: 1024,
				configurable: true,
			});
			Object.defineProperty(panel, "offsetHeight", {
				value: 768,
				configurable: true,
			});

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			// 画像が既に読み込み完了済みであるように見せる
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});

			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});

			// Act
			fireEvent.load(img);

			// Assert
			expect(setMagnification).toHaveBeenCalledWith(0.2);
			expect(overlayReload).toHaveBeenCalled();
			expect(overlayResize).toHaveBeenCalledWith(
				defaultImageView.magnification,
			);

			// setCenterXY が呼ばれる
			const centerX = img.naturalWidth / 2;
			const centerY = img.naturalHeight / 2;
			expect(setCenterXY).toHaveBeenCalledWith(centerX, centerY);

			// setViewWH が呼ばれる
			const expectedViewW = img.naturalWidth;
			const expectedViewH = img.naturalHeight;
			expect(setViewWH).toHaveBeenCalledWith(expectedViewW, expectedViewH);

			// overlay.imgRef のサイズが semImage.width/height に設定される
			const expectedWidth = img.naturalWidth * defaultImageView.magnification;
			const expectedHeight = img.naturalHeight * defaultImageView.magnification;
			expect(overlayObj.overlay.imgRef.current?.width).toBe(expectedWidth);
			expect(overlayObj.overlay.imgRef.current?.height).toBe(expectedHeight);
		});

		test("complete=true , scMax.x!=0, scMax.y!=0, panel が小さい場合", () => {
			// Arrange: imageViewProp の viewW/viewH を非ゼロにして、panel の scrollWidth/Height と scrollLeft/Top を設定
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, viewW: 400, viewH: 300 },
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;

			// パネルを小さくする
			Object.defineProperty(panel, "offsetWidth", {
				value: 300,
				configurable: true,
			});
			Object.defineProperty(panel, "offsetHeight", {
				value: 200,
				configurable: true,
			});
			// scroll 最大値と現在値を設定
			Object.defineProperty(panel, "scrollWidth", {
				value: 2000,
				configurable: true,
			});
			Object.defineProperty(panel, "scrollHeight", {
				value: 1500,
				configurable: true,
			});
			Object.defineProperty(panel, "scrollLeft", {
				value: 400,
				configurable: true,
			});
			Object.defineProperty(panel, "scrollTop", {
				value: 300,
				configurable: true,
			});

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			// 画像が既に読み込み完了済みであるように見せる
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});

			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});

			// Act
			fireEvent.load(img);

			// Assert: setMagnification は呼ばれる
			expect(setMagnification).toHaveBeenCalledWith(0.2);
			expect(overlayReload).toHaveBeenCalled();
			expect(overlayResize).toHaveBeenCalledWith(
				defaultImageView.magnification,
			);

			// setCenterXY が呼ばれる
			// sc.x = panel.scrollLeft = 400, scMax.x = panel.scrollWidth = 2000
			const naturalPw = 400; // viewW
			const naturalPh = 300; // viewH
			const expectedCenterX =
				naturalPw / 2 + (img.naturalWidth - naturalPw) * (400 / 2000);
			const expectedCenterY =
				naturalPh / 2 + (img.naturalHeight - naturalPh) * (300 / 1500);
			expect(setCenterXY).toHaveBeenCalledWith(
				expectedCenterX,
				expectedCenterY,
			);

			// setViewWH が呼ばれる
			const expectedViewW = panel.offsetWidth / defaultImageView.magnification;
			const expectedViewH = panel.offsetHeight / defaultImageView.magnification;
			expect(setViewWH).toHaveBeenCalledWith(expectedViewW, expectedViewH);

			// overlay.imgRef のサイズが semImage.width/height に設定される
			const expectedWidth = img.naturalWidth * defaultImageView.magnification;
			const expectedHeight = img.naturalHeight * defaultImageView.magnification;
			expect(overlayObj.overlay.imgRef.current?.width).toBe(expectedWidth);
			expect(overlayObj.overlay.imgRef.current?.height).toBe(expectedHeight);
		});

		test("complete=false の場合 setMagnificationが呼ばれない", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			render(<SegmentationSEMImage />);
			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			// complete が false であることを保証する
			Object.defineProperty(img, "complete", {
				value: false,
				configurable: true,
			});

			// naturalWidth/Height を設定（complete=false の場合でも Resize は overlay.imgRef に値を設定する）
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});

			// Act
			fireEvent.load(img);

			// Assert: setMagnification が呼ばれていないことを検証
			expect(setMagnification).not.toHaveBeenCalled();
			expect(overlayReload).toHaveBeenCalled();
			expect(overlayResize).toHaveBeenCalled();
			// complete=false場合、updateSFOVDispInfo 内の setCenterXY は呼ばれない
			expect(setCenterXY).not.toHaveBeenCalled();
			// Resize 内で setViewWH が呼ばれることを検証
			expect(setViewWH).toHaveBeenCalled();
			// complete=false の場合 semImage.width は更新されないため overlay.imgRef.current.width は 0
			expect(overlayObj.overlay.imgRef.current?.width).toBe(0);
			expect(overlayObj.overlay.imgRef.current?.height).toBe(0);
		});

		test("overlay.GetComplete=false の場合 overlay.Resize が呼ばれない", () => {
			// Arrange: overlay.GetComplete が false を返すモック
			const mockReload = vi.fn();
			const mockResize = vi.fn();
			const overlayImg = document.createElement("img");
			const overlayObjGetCompleteFalse = {
				overlay: {
					imgRef: { current: overlayImg },
					GetComplete: () => false,
					GetElmImg: () => null,
					GetContext: () => null,
				},
				segmentation: {},
				Reload: mockReload,
				Resize: mockResize,
			};
			useHtmlOverlaySpy.mockReset();
			useHtmlOverlaySpy.mockReturnValue(
				overlayObjGetCompleteFalse as unknown as ReturnType<
					typeof useHtmlOverlay.useHtmlOverlay
				>,
			);

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});

			// Act
			render(<SegmentationSEMImage />);
			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;

			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});

			mockReload.mockClear();
			mockResize.mockClear();
			setViewWH.mockClear();

			fireEvent.load(img);

			// Assert
			expect(mockReload).toHaveBeenCalled();
			expect(mockResize).not.toHaveBeenCalled();
		});
	});

	describe("マウス操作", () => {
		test("マウスホイールイベントで magnification, scroll, setCenterXY が期待通り呼ばれる", () => {
			// Arrange: 初期拡大率を0.2に設定
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: { ...defaultImageView, magnification: 0.2 },
			});
			render(<SegmentationSEMImage />);
			const imgElement = screen.getAllByRole("img");

			// Act
			Object.defineProperty(imgElement[0], "complete", {
				value: true,
				configurable: true,
			});
			fireEvent.wheel(imgElement[0]);
			fireEvent.wheel(imgElement[0]);
			fireEvent.wheel(imgElement[0]);

			// Assert
			expect(setMagnification).toHaveBeenCalledTimes(3);
			expect(setScroll).toHaveBeenCalledTimes(3);
			expect(setCenterXY).toHaveBeenCalledTimes(3);
		});

		test("isdown=false のとき mousemove では setScroll が呼ばれない", () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const divElem = container.querySelector(
				'div[style*="background-color: black"]',
			) as HTMLElement;

			// Act
			fireEvent.mouseMove(divElem, { screenX: 100, screenY: 100 });

			// Assert
			expect(setScroll).not.toHaveBeenCalled();
		});

		test("panel の overflow が両方 hidden のとき scroll リスナは登録されない", async () => {
			// Arrange
			// overflow に対して 'hidden' を返すように getComputedStyle をモックする
			const originalGetComputedStyle = window.getComputedStyle;
			window.getComputedStyle = vi.fn((element) => {
				const style = originalGetComputedStyle(element);
				if (element.classList?.contains("MuiBox-root")) {
					return {
						...style,
						overflowY: "hidden",
						overflowX: "hidden",
					} as CSSStyleDeclaration;
				}
				return style;
			});

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});
			fireEvent.load(img);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalled();
			const initialCalls = setCenterXY.mock.calls.length;

			// Act
			fireEvent.scroll(panel);
			await Promise.resolve();

			// Assert
			expect(setCenterXY.mock.calls.length).toBe(initialCalls);

			window.getComputedStyle = originalGetComputedStyle;
		});

		test("panel の overflow が両方 auto のとき scroll リスナは登録される", async () => {
			// Arrange
			// overflow に対して 'auto' を返すように getComputedStyle をモックする
			const originalGetComputedStyle = window.getComputedStyle;
			window.getComputedStyle = vi.fn((element) => {
				const style = originalGetComputedStyle(element);
				if (element.classList?.contains("MuiBox-root")) {
					return {
						...style,
						overflowY: "auto",
						overflowX: "auto",
					} as CSSStyleDeclaration;
				}
				return style;
			});

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});
			fireEvent.load(img);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalled();
			const initialCalls = setCenterXY.mock.calls.length;

			// Act
			fireEvent.scroll(panel);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalledTimes(initialCalls + 1);

			window.getComputedStyle = originalGetComputedStyle;
		});

		test("overflowY が hidden で overflowX が auto のとき scroll リスナは登録される", async () => {
			// overflowY='hidden', overflowX='auto'
			const originalGetComputedStyle = window.getComputedStyle;
			window.getComputedStyle = vi.fn((element) => {
				const style = originalGetComputedStyle(element);
				if (element.classList?.contains("MuiBox-root")) {
					return {
						...style,
						overflowY: "hidden",
						overflowX: "auto",
					} as CSSStyleDeclaration;
				}
				return style;
			});

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});
			fireEvent.load(img);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalled();
			const initialCalls = setCenterXY.mock.calls.length;

			// Act
			fireEvent.scroll(panel);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalledTimes(initialCalls + 1);

			window.getComputedStyle = originalGetComputedStyle;
		});

		test("overflowY が auto で overflowX が hidden のとき scroll リスナは登録される", async () => {
			// overflowY='auto', overflowX='hidden'
			const originalGetComputedStyle = window.getComputedStyle;
			window.getComputedStyle = vi.fn((element) => {
				const style = originalGetComputedStyle(element);
				if (element.classList?.contains("MuiBox-root")) {
					return {
						...style,
						overflowY: "auto",
						overflowX: "hidden",
					} as CSSStyleDeclaration;
				}
				return style;
			});

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const panel = container.querySelector(".MuiBox-root") as HTMLElement;

			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});
			fireEvent.load(img);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalled();
			const initialCalls = setCenterXY.mock.calls.length;

			// Act
			fireEvent.scroll(panel);
			await Promise.resolve();

			expect(setCenterXY).toHaveBeenCalledTimes(initialCalls + 1);

			window.getComputedStyle = originalGetComputedStyle;
		});

		test("mousedown 後に mousemove すると setScroll が呼ばれる", async () => {
			// Arrange
			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});
			const { container } = render(<SegmentationSEMImage />);
			const divElem = container.querySelector(
				'div[style*="background-color: black"]',
			) as HTMLElement;
			// Act
			fireEvent.mouseDown(divElem, { button: 0, screenX: 200, screenY: 200 });
			await Promise.resolve();
			fireEvent.mouseMove(divElem, { screenX: 190, screenY: 190 });

			// Assert
			await waitFor(() => expect(setScroll).toHaveBeenCalled());
		});
	});

	describe("アンマウント後", () => {
		test("外部非同期で overlay.Resize がアンマウント後に呼ばれても setters に影響しない", async () => {
			// 非同期コールバックを制御するためにフェイクタイマーを使用
			vi.useFakeTimers();

			const mockResize = vi.fn();
			const mockReload = vi.fn(() => {
				setTimeout(() => {
					mockResize(1.0);
				}, 100);
			});

			// Reload が後で Resize をスケジュールする overlay を提供
			useHtmlOverlaySpy.mockReturnValue({
				overlay: {
					imgRef: { current: document.createElement("img") },
					GetComplete: () => true,
					GetElmImg: () => null,
					GetContext: () => null,
				},
				segmentation: {},
				Reload: mockReload,
				Resize: mockResize,
			} as unknown as ReturnType<typeof useHtmlOverlay.useHtmlOverlay>);

			useSegmentationImageViewPropSpy.mockReturnValue({
				...defaultUseSegmentationImageViewPropReturn,
				imageViewProp: defaultImageView,
			});

			const { unmount } = render(<SegmentationSEMImage />);
			const imgs = screen.getAllByRole("img");
			const img = imgs[0] as HTMLImageElement;
			Object.defineProperty(img, "complete", {
				value: true,
				configurable: true,
			});
			Object.defineProperty(img, "naturalWidth", {
				value: 800,
				configurable: true,
			});
			Object.defineProperty(img, "naturalHeight", {
				value: 600,
				configurable: true,
			});

			// load を発火 -> overlay.Reload が遅延した overlay.Resize をスケジュール
			fireEvent.load(img);

			// アンマウント後の呼び出しを検出できるよう setter のモックをクリア
			setViewWH.mockClear();
			setCenterXY.mockClear();
			setMagnification.mockClear();

			// 直ちにアンマウント
			unmount();

			// タイマーを進めて遅延した Resize を発火
			vi.runAllTimers();

			// スケジュールされたコールバックにより overlay.Resize が呼ばれているはず
			expect(mockResize).toHaveBeenCalled();
			// コンポーネントの setter はアンマウント後に呼ばれていないはず
			expect(setViewWH).not.toHaveBeenCalled();
			expect(setCenterXY).not.toHaveBeenCalled();
			expect(setMagnification).not.toHaveBeenCalled();

			// 実タイマーを復元
			vi.useRealTimers();
		});
	});
});
