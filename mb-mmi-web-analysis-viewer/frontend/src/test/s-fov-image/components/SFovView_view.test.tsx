import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as MagnificationSlider from "~/components/elements/MagnificationSlider";
import * as useDefect from "~/features/info-and-defect/hooks/useDefect";
import * as Cross from "~/features/integrated-viewer-map/components/Cross";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useIdw from "~/features/map/hooks";
import type { Idw } from "~/features/map/types";
import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import * as useSelectedChipValue from "~/features/misc/hooks/useMapSelectionStatus";
import * as useResultName from "~/features/misc/hooks/useResultName";
import type { ImageViewProps } from "~/features/misc/types";
import * as OverlayImage from "~/features/s-fov-image/components/OverlayImage";
import * as Roi from "~/features/s-fov-image/components/Roi";
import * as SEMImage from "~/features/s-fov-image/components/SEMImage";
import { SFovView } from "~/features/s-fov-image/components/SFovView";
import * as useSFovView from "~/features/s-fov-image/hooks/useSFovView";
import * as ReviewControlButtons from "~/features/training-mode-sfov-view/components/ReviewControlButtons";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";

// Resize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

const mfovno = 1;
const sfovno = 2;
const testRunId = "1";
const testRunProcessedCount = 0;

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "result";
const toolData = "toolData";
const setResultName = vi.fn();
useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });

const useImageViewPropSpy = vi.spyOn(useImageViewProp, "useImageViewProp");
// misc/types/index.ts の defaultImageView とは別内容
const defaultImageView: ImageViewProps = {
	showRoi: true,
	showDefect: true,
	defectAlpha: 0,
	semAlpha: 0,
	showDesignData: true,
	magnification: 0.2,
	showScale: true,
	showBoxSegmentData: true,
	centerX: 0,
	centerY: 0,
	viewW: 0,
	viewH: 0,
	imageType: "target",
	showCrossData: true,
};
const defaultImageViewProp = {
	imageViewProp: defaultImageView,
	setMagnification: vi.fn(),
	setViewWH: vi.fn(),
	setCenterXY: vi.fn(),
	setShowRoi: vi.fn(),
	setShowDefect: vi.fn(),
	setDefectAlpha: vi.fn(),
	setSemAlpha: vi.fn(),
	setShowDesignData: vi.fn(),
	setShowScale: vi.fn(),
	setShowBoxSegmentData: vi.fn(),
	setImageType: vi.fn(),
	setShowCrossData: vi.fn(),
};

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const idw: Idw = {
	waferSize: 0,
	chipArray: { x: 15, y: 15 },
	chipPitch: { x: 0, y: 0 },
	mapOffset: { x: 0, y: 0 },
	mapOrigin: { x: 7, y: 7 },
	chipExist: [],
	inspectionArea: [
		{
			no: 1,
			chips: [new Point(0, 0)],
			coordinate: [],
			pixSize: 2,
			mFOVSize: { x: 0, y: 0 },
			sFOVSize: { x: 0, y: 0 },
		},
	],
};
const sFovSizeX = 10;
const sFovSizeY = 10;
const getSFovSize = vi.fn().mockReturnValue({ x: sFovSizeX, y: sFovSizeY });
const defaultUseIdw = {
	idw,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize,
};

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const defaultSFovViewModal = {
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen: vi.fn(),
};

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const defaultUseReviewModal = {
	isReviewModalOpen: false,
	setReviewModalOpen: vi.fn(),
	isReviewModalDisabled: false,
};

const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const selectedDefect = {
	defectId: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	abnormality: 8.482,
	defectClass: 0,
	gray: 211,
	grayDiff: 67,
	layers: [],
	width: 42,
	height: 168,
	caughtBy: 1,
	src: "sfov-thumbnail-clip.png",
	coordX: 254524,
	coordY: 3689585,
	chipX: 4,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: 1,
	area: 1,
};
const defaultUseDefect = {
	total: 0,
	defectList: [],
	selectedDefect: undefined,
	filteredDefects: [],
	setSelectedDefect: vi.fn(),
	setFilteredDefects: vi.fn(),
	updateTestRunDefect: vi.fn(),
	setDefect: vi.fn(),
};

const useSelectedChipValueSpy = vi.spyOn(
	useSelectedChipValue,
	"useSelectedChipValue",
);
const selectedChip = new Point(10, 10);
useSelectedChipValueSpy.mockReturnValue(selectedChip);

const useSFovViewSpy = vi.spyOn(useSFovView, "useSFovView");
const updateScaleAndPosition = vi.fn();
const setSFovSize = vi.fn();
const setPosition = vi.fn();
const defaultUseSFovView = {
	scale: 0.2,
	position: { top: 10, left: 10 },
	containerSize: { width: 0, height: 0 },
	sFovSize: { width: 10, height: 10 },
	setContainerRef: vi.fn(),
	setContainerSize: vi.fn(),
	setSFovSize,
	updateScaleAndPosition,
	setPosition,
};
useSFovViewSpy.mockReturnValue(defaultUseSFovView);

const SEMImageSpy = vi.spyOn(SEMImage, "SEMImage");
SEMImageSpy.mockReturnValue(<div>SEMImage</div>);
const defaultSEMImageProp = {
	resultName,
	toolData,
	mfovno,
	sfovno,
	testRunId,
	testRunProcessedCount,
	onload: expect.anything(),
	setErrorMsg: expect.anything(),
	zIndex: 2,
};

const OverlayImageSpy = vi.spyOn(OverlayImage, "OverlayImage");
OverlayImageSpy.mockReturnValue(<div>OverlayImage</div>);
const defaultOverlayImageProp = {
	resultName,
	mFovNo: mfovno,
	sFovNo: sfovno,
	testRunId,
	testRunProcessedCount,
	defectIndex: 4,
	boxSegmentIndex: 6,
	designIndex: 10,
};

const RoiSpy = vi.spyOn(Roi, "Roi");
RoiSpy.mockReturnValue(<div>Roi</div>);
const defaultRoiProp = {
	top: defaultUseSFovView.position.top,
	left: defaultUseSFovView.position.left,
	width: defaultUseSFovView.sFovSize.width,
	height: defaultUseSFovView.sFovSize.height,
	scale: defaultUseSFovView.scale,
	zIndex: 12,
};

const CrossSpy = vi.spyOn(Cross, "Cross");
CrossSpy.mockReturnValue(<div>Cross</div>);
const defaultCrossProp = {
	semSize: defaultUseSFovView.sFovSize,
	top: defaultUseSFovView.position.top,
	left: defaultUseSFovView.position.left,
	scale: defaultUseSFovView.scale,
	zIndex: 11,
};

const ReviewControlButtonsSpy = vi.spyOn(
	ReviewControlButtons,
	"ReviewControlButtons",
);
ReviewControlButtonsSpy.mockReturnValue(<div>ReviewControlButtons</div>);

const MagnificationSliderSpy = vi.spyOn(
	MagnificationSlider,
	"MagnificationSlider",
);
MagnificationSliderSpy.mockReturnValue(<div>MagnificationSlider</div>);

describe("SFovView Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useImageViewPropSpy.mockReset();
		useIdwSpy.mockReset();
		useSFovViewModalSpy.mockReset();
		useReviewModalSpy.mockReset();
		useDefectSpy.mockReset();

		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);
	});

	test("fovNo不正時、画像コンポーネントが表示されない", () => {
		// Arrange: fovNo=0の状態をセットアップ
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue({ ...defaultUseDefect, selectedDefect });

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={0}
				sfovno={0}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: 画像関連コンポーネントが呼ばれないことを検証
		expect(SEMImageSpy).not.toHaveBeenCalled();
		expect(OverlayImageSpy).not.toHaveBeenCalled();
	});

	test("通常表示時、画像関連コンポーネントが表示され、ReviewControlButtonsは表示されない", () => {
		// Arrange: 通常表示の状態をセットアップ
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: defectが未選択の場合、位置設定が呼ばれないことを検証
		expect(setPosition).not.toHaveBeenCalled();

		// Assert: 画像関連コンポーネントが正しい引数で呼ばれることを検証
		expect(SEMImageSpy).toHaveBeenCalledWith(defaultSEMImageProp, {});
		expect(OverlayImageSpy).toHaveBeenCalledWith(defaultOverlayImageProp, {});
		expect(RoiSpy).toHaveBeenCalledWith(defaultRoiProp, {});
		expect(CrossSpy).toHaveBeenCalledWith(defaultCrossProp, {});

		// Assert: ReviewControlButtonsが表示されないことを検証
		expect(ReviewControlButtonsSpy).not.toHaveBeenCalled();
	});

	test("defect選択時、選択に応じて位置が自動調整される", () => {
		// Arrange: defectが選択された状態をセットアップ
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue({ ...defaultUseDefect, selectedDefect });

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: defectが選択されているため位置設定が呼ばれることを検証
		expect(setPosition).toHaveBeenCalled();

		// Assert: 画像関連コンポーネントが正しい引数で呼ばれることを検証
		expect(SEMImageSpy).toHaveBeenCalledWith(defaultSEMImageProp, {});
		expect(OverlayImageSpy).toHaveBeenCalledWith(defaultOverlayImageProp, {});
		expect(RoiSpy).toHaveBeenCalledWith(defaultRoiProp, {});
		expect(CrossSpy).toHaveBeenCalledWith(defaultCrossProp, {});

		// Assert: ReviewControlButtonsが表示されないことを検証
		expect(ReviewControlButtonsSpy).not.toHaveBeenCalled();
	});

	test("showCrossData:trueのとき、Crossコンポーネントが呼ばれる", () => {
		// Arrange: showCrossDataが有効の状態をセットアップ
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: {
				...defaultImageViewProp.imageViewProp,
				showCrossData: true,
			},
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: showCrossDataがtrueのためCrossが呼ばれることを検証
		expect(CrossSpy).toHaveBeenCalledWith(defaultCrossProp, {});
	});

	test("showCrossData:falseのとき、Crossコンポーネントは呼ばれない", () => {
		// Arrange: showCrossDataが無効の状態をセットアップ
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: {
				...defaultImageViewProp.imageViewProp,
				showCrossData: false,
			},
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: showCrossDataがfalseのためCrossが呼ばれないことを検証
		expect(CrossSpy).not.toHaveBeenCalled();
	});

	test("showScale:true isSFovViewModalOpen:true のとき semscale が存在することを検証", () => {
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: { ...defaultImageViewProp.imageViewProp, showScale: true },
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: true,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		const { container, rerender } = render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		rerender(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);
		const scaleElement = container.querySelector(".semscale");
		expect(scaleElement).not.toBeNull();
	});

	test("showScale:true isSFovViewModalOpen:false のとき semscale が存在することを検証", () => {
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: { ...defaultImageViewProp.imageViewProp, showScale: true },
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: false,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		const { container, rerender } = render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		rerender(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);
		const scaleElement = container.querySelector(".semscale");
		expect(scaleElement).not.toBeNull();
	});

	test("showScale:false isSFovViewModalOpen:true のとき semscale が存在することを検証", () => {
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: {
				...defaultImageViewProp.imageViewProp,
				showScale: false,
			},
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: true,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		const { container, rerender } = render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		rerender(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);
		const scaleElement = container.querySelector(".semscale");
		expect(scaleElement).not.toBeNull();
	});

	test("showScale:false isSFovViewModalOpen:false のとき semscale は存在しないことを検証", () => {
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: {
				...defaultImageViewProp.imageViewProp,
				showScale: false,
			},
		});
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: false,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		const { container, rerender } = render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		rerender(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);
		const scaleElement = container.querySelector(".semscale");
		expect(scaleElement).toBeNull();
	});

	test("showScale:trueかつidw未定義のとき、semscale は存在しないことを検証", () => {
		// Arrange: showScaleは有効だがidwが未定義の状態をセットアップ
		useImageViewPropSpy.mockReturnValue({
			...defaultImageViewProp,
			imageViewProp: {
				...defaultImageViewProp.imageViewProp,
				showScale: true,
			},
		});
		useIdwSpy.mockReturnValue({ ...defaultUseIdw, idw: undefined });
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: false,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		const { container, rerender } = render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		rerender(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: idwが未定義のためスケール表示要素が存在しないことを検証
		const scaleElement = container.querySelector(".semscale");
		expect(scaleElement).toBeNull();
	});

	test("isReviewModalOpen:falseのとき、ReviewControlButtonsは表示されない", () => {
		// Arrange: ReviewModalが無効の状態をセットアップ
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModal,
			isReviewModalOpen: false,
		});
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: ReviewControlButtonsが描画されないことを検証
		expect(ReviewControlButtonsSpy).not.toHaveBeenCalled();
	});

	test("isReviewModalOpen:trueのとき、ReviewControlButtonsは表示される", () => {
		// Arrange: ReviewModalが有効の状態をセットアップ
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue(defaultSFovViewModal);
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModal,
			isReviewModalOpen: true,
		});
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act: コンポーネントをレンダリング
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: ReviewControlButtonsが描画されることを検証
		expect(ReviewControlButtonsSpy).toHaveBeenCalled();
	});

	test("isSFovViewModalOpen:true のとき MagnificationSlider が表示される", () => {
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: true,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: MagnificationSlider が呼ばれることで semSlider の存在を検証
		expect(MagnificationSliderSpy).toHaveBeenCalled();
	});

	test("isSFovViewModalOpen:false のとき MagnificationSlider は表示されない", () => {
		useImageViewPropSpy.mockReturnValue(defaultImageViewProp);
		useIdwSpy.mockReturnValue(defaultUseIdw);
		useSFovViewModalSpy.mockReturnValue({
			...defaultSFovViewModal,
			isSFovViewModalOpen: false,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(defaultUseDefect);

		// Act
		render(
			<SFovView
				mfovno={mfovno}
				sfovno={sfovno}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
			/>,
		);

		// Assert: MagnificationSlider が呼ばれないことで semSlider の非表示を検証
		expect(MagnificationSliderSpy).not.toHaveBeenCalled();
	});
});
