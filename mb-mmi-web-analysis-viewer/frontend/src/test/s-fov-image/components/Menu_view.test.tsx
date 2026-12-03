import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import type { UseShowImage } from "~/features/misc/hooks/useImageViewProp";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import {
	type ImageViewProps,
	defaultImageView,
} from "~/features/misc/types/index";
import * as ImageTypeToggleButtonGroup from "~/features/s-fov-image/components/ImageTypeToggleButtonGroup";
import { Menu } from "~/features/s-fov-image/components/Menu";
import * as useSFovView from "~/features/s-fov-image/hooks/useSFovView";

const testDataImageView: ImageViewProps = {
	showRoi: true,
	showDefect: false,
	defectAlpha: 0,
	semAlpha: 0,
	showDesignData: true,
	magnification: 0.2,
	showScale: false,
	showBoxSegmentData: true,
	centerX: 1500,
	centerY: 1500,
	viewW: 6200,
	viewH: 5400,
	imageType: "target",
	showCrossData: true,
};

const testDataImageViewShowDefectTrue: ImageViewProps = {
	...testDataImageView,
	showDefect: true,
};

const ImageTypeToggleButtonGroupSpy = vi.spyOn(
	ImageTypeToggleButtonGroup,
	"ImageTypeToggleButtonGroup",
);
ImageTypeToggleButtonGroupSpy.mockReturnValue(<div>ImageTypeToggleButton</div>);

describe("Menu Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const setViewWH = vi.fn();
	const setCenterXY = vi.fn();
	const setShowRoi = vi.fn();
	const setShowDefect = vi.fn();
	const setDefectAlpha = vi.fn();
	const setShowImage = vi.fn();
	const setSemAlpha = vi.fn();
	const setShowDesignData = vi.fn();
	const setMagnification = vi.fn();
	const setShowScale = vi.fn();
	const setShowBoxSegmentData = vi.fn();
	const setImageType = vi.fn();
	const setShowSEM = vi.fn();
	const setShowCrossData = vi.fn();
	const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
	const useImageViewPropSpy = vi.spyOn(useImageViewProp, "useImageViewProp");
	const showSEMType = "target";
	const defaultUseShowImage: UseShowImage = {
		isHiddenSem: false,
		isHiddenPotential: true,
		isHiddenIntermediate: false,
		showImageType: "sem",
		setShowImage,
		showSEMType,
		setShowSEM,
		semAlpha: 0,
	};
	const useShowImageSpy = vi.spyOn(useImageViewProp, "useShowImage");
	const useSFovViewSpy = vi.spyOn(useSFovView, "useSFovView");
	const updateScaleAndPosition = vi.fn();
	useSFovViewSpy.mockReturnValue({
		scale: 0.2,
		position: { top: 0, left: 0 },
		containerSize: { width: 0, height: 0 },
		sFovSize: { width: 0, height: 0 },
		setContainerRef: vi.fn(),
		setContainerSize: vi.fn(),
		setSFovSize: vi.fn(),
		updateScaleAndPosition,
		setPosition: vi.fn(),
	});

	test("描画確認 基本表示", () => {
		// Arrange: 共通の設定
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = defaultImageView;
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		// Act: コンポーネントを描画
		render(<Menu />);

		// Assert: 主要な UI 要素が描画されること
		const checkboxRoi = screen.getByRole("checkbox", { name: "ROI" });
		const checkboxDefect = screen.getByRole("checkbox", { name: "Defect" });
		const checkboxSem = screen.getByRole("checkbox", { name: "SEM" });
		const checkboxDesignData = screen.getByRole("checkbox", {
			name: "DesignData",
		});
		expect(checkboxRoi).not.toBeNull();
		expect(checkboxDefect).not.toBeNull();
		expect(checkboxSem).not.toBeNull();
		expect(checkboxDesignData).not.toBeNull();

		const sliderAry = screen.getAllByRole("slider");
		expect(sliderAry).toHaveLength(3);

		// ImageTypeToggleButtonGroup に渡される props を検証（プロパティ検証）
		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("操作確認 ROIチェックボックスをONにする", async () => {
		// Arrange: ROIがOFFの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showRoi: false,
			showBoxSegmentData: false,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: ROIチェックボックスをクリック（ONにする）
		const checkboxRoi = screen.getByRole("checkbox", { name: "ROI" });
		const user = userEvent.setup();
		await user.click(checkboxRoi);

		// Assert: setShowRoiとsetShowBoxSegmentDataがtrueで呼ばれることを検証
		expect(setShowRoi).toBeCalledWith(true);
		expect(setShowBoxSegmentData).toBeCalledWith(true);
	});

	test("操作確認 ROIチェックボックスをOFFにする", async () => {
		// Arrange: ROIがONの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showRoi: true,
			showBoxSegmentData: true,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: ROIチェックボックスをクリック（OFFにする）
		const checkboxRoi = screen.getByRole("checkbox", { name: "ROI" });
		const user = userEvent.setup();
		await user.click(checkboxRoi);

		// Assert: setShowRoiとsetShowBoxSegmentDataがfalseで呼ばれることを検証
		expect(setShowRoi).toBeCalledWith(false);
		expect(setShowBoxSegmentData).toBeCalledWith(false);
	});

	test("操作確認 DefectチェックボックスをONにする", async () => {
		// Arrange: DefectがOFFの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageView,
			showDefect: false,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: Defectチェックボックスをクリック（ONにする）
		const checkboxDefect = screen.getByRole("checkbox", { name: "Defect" });
		const user = userEvent.setup();
		await user.click(checkboxDefect);

		// Assert: setShowDefectがtrueで呼ばれることを検証
		expect(setShowDefect).toBeCalledWith(true);
	});

	test("操作確認 DefectチェックボックスをOFFにする", async () => {
		// Arrange: DefectがONの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showDefect: true,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: Defectチェックボックスをクリック（OFFにする）
		const checkboxDefect = screen.getByRole("checkbox", { name: "Defect" });
		const user = userEvent.setup();
		await user.click(checkboxDefect);

		// Assert: setShowDefectがfalseで呼ばれることを検証
		expect(setShowDefect).toBeCalledWith(false);
	});

	test("操作確認 SEMチェックボックスをONにする", async () => {
		// Arrange: SEM表示がOFFの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			isHiddenSem: true,
		});

		render(<Menu />);

		// Act: SEMチェックボックスをクリック（ONにする）
		const checkboxSem = screen.getByRole("checkbox", { name: "SEM" });
		const user = userEvent.setup();
		await user.click(checkboxSem);

		// Assert: setShowImageが"sem"で呼ばれることを検証
		expect(setShowImage).toBeCalledWith("sem");
	});

	test("操作確認 SEMチェックボックスをOFFにする", async () => {
		// Arrange: SEM表示がONの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: SEMチェックボックスをクリック（OFFにする）
		const checkboxSem = screen.getByRole("checkbox", { name: "SEM" });
		const user = userEvent.setup();
		await user.click(checkboxSem);

		// Assert: setShowImageが"none"で呼ばれることを検証
		expect(setShowImage).toBeCalledWith("none");
	});

	test("操作確認 DesignDataチェックボックスをONにする", async () => {
		// Arrange: DesignDataがOFFの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showDesignData: false,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: DesignDataチェックボックスをクリック（ONにする）
		const checkboxDesignData = screen.getByRole("checkbox", {
			name: "DesignData",
		});
		const user = userEvent.setup();
		await user.click(checkboxDesignData);

		// Assert: setShowDesignDataがtrueで呼ばれることを検証
		expect(setShowDesignData).toBeCalledWith(true);
	});

	test("操作確認 DesignDataチェックボックスをOFFにする", async () => {
		// Arrange: DesignDataがONの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showDesignData: true,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: DesignDataチェックボックスをクリック（OFFにする）
		const checkboxDesignData = screen.getByRole("checkbox", {
			name: "DesignData",
		});
		const user = userEvent.setup();
		await user.click(checkboxDesignData);

		// Assert: setShowDesignDataがfalseで呼ばれることを検証
		expect(setShowDesignData).toBeCalledWith(false);
	});

	test("操作確認 ScaleチェックボックスをONにする", async () => {
		// Arrange: ScaleがOFFの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showScale: false,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: Scaleチェックボックスをクリック（ONにする）
		const checkboxScale = screen.getByRole("checkbox", { name: "Scale" });
		const user = userEvent.setup();
		await user.click(checkboxScale);

		// Assert: setShowScaleがtrueで呼ばれることを検証
		expect(setShowScale).toBeCalledWith(true);
	});

	test("操作確認 ScaleチェックボックスをOFFにする", async () => {
		// Arrange: ScaleがONの状態でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageViewShowDefectTrue,
			showScale: true,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		// Act: Scaleチェックボックスをクリック（OFFにする）
		const checkboxScale = screen.getByRole("checkbox", { name: "Scale" });
		const user = userEvent.setup();
		await user.click(checkboxScale);

		// Assert: setShowScaleがfalseで呼ばれることを検証
		expect(setShowScale).toBeCalledWith(false);
	});

	test("スライダ属性検証（最小/最大/step/disabled/value）", () => {
		// Arrange: Defect スライダが無効になる設定でコンポーネントを準備
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: false,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageView,
			showDefect: false,
			defectAlpha: 50,
			semAlpha: 50,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		render(<Menu />);

		const sliderAry = screen.getAllByRole("slider");
		expect(sliderAry).toHaveLength(3);

		// DefectSlider の属性値検証
		const defectSlider = sliderAry[0];
		expect(defectSlider).toBeDefined();
		expect(defectSlider.getAttribute("disabled")).not.toBeNull();
		expect(defectSlider.getAttribute("max")).toBe("100");
		expect(defectSlider.getAttribute("min")).toBe("0");
		expect(defectSlider.getAttribute("step")).toBe("1");
		expect(defectSlider.getAttribute("value")).toBe("50");

		// SemSlider の属性値検証
		const semSlider = sliderAry[1];
		expect(semSlider).toBeDefined();
		expect(semSlider.getAttribute("disabled")).toBeNull();
		expect(semSlider.getAttribute("max")).toBe("100");
		expect(semSlider.getAttribute("min")).toBe("0");
		expect(semSlider.getAttribute("step")).toBe("1");
		expect(semSlider.getAttribute("value")).toBe("50");

		// MagnificationSlider の属性値検証
		const magnificationSlider = sliderAry[2];
		expect(magnificationSlider).toBeDefined();
		expect(magnificationSlider.getAttribute("disabled")).toBeNull();
		expect(magnificationSlider.getAttribute("max")).toBe("3000");
		expect(magnificationSlider.getAttribute("min")).toBe("10");
		expect(magnificationSlider.getAttribute("step")).toBe("10");
		expect(magnificationSlider.getAttribute("value")).toBe("20");
	});

	test("操作確認 Defect スライダ変更で setDefectAlpha が呼ばれる", () => {
		// Arrange: Defect有効・初期値設定
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageView,
			defectAlpha: 30,
			showDefect: true,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		// Act: コンポーネントを描画して defect スライダを change
		render(<Menu />);
		const sliderAry = screen.getAllByRole("slider");
		const defectSlider = sliderAry[0];
		// DOM 直接操作で value を変更して onChange を発火
		fireEvent.change(defectSlider, { target: { value: "80" } });

		// Assert: setDefectAlpha が呼ばれることを検証
		expect(setDefectAlpha).toHaveBeenCalledTimes(1);
		// 引数検証
		expect(setDefectAlpha).toHaveBeenCalledWith(80);
	});

	test("操作確認 SEM スライダ変更で setSemAlpha が呼ばれる", () => {
		// Arrange: SEM表示有効・初期値設定
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageView,
			semAlpha: 20,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			isHiddenSem: false,
		});

		// Act
		render(<Menu />);
		const sliderAry = screen.getAllByRole("slider");
		const semSlider = sliderAry[1];
		fireEvent.change(semSlider, { target: { value: "60" } });

		// Assert: setSemAlpha が呼ばれることを検証
		expect(setSemAlpha).toHaveBeenCalledTimes(1);
		// 引数検証
		expect(setSemAlpha).toHaveBeenCalledWith(60);
	});

	test("操作確認 Magnification スライダ変更で updateScaleAndPosition が呼ばれる", () => {
		// Arrange: Magnification スライダ操作時に updateScaleAndPosition が呼ばれることを検証
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp: ImageViewProps = {
			...testDataImageView,
		};
		useImageViewPropSpy.mockReturnValue({
			imageViewProp,
			setMagnification,
			setViewWH,
			setCenterXY,
			setShowRoi,
			setShowDefect,
			setDefectAlpha,
			setSemAlpha,
			setShowDesignData,
			setShowScale,
			setShowBoxSegmentData,
			setImageType,
			setShowCrossData,
		});
		useShowImageSpy.mockReturnValue(defaultUseShowImage);

		// Act
		render(<Menu />);
		const sliderAry = screen.getAllByRole("slider");
		const magnificationSlider = sliderAry[2];
		// Slider 値は percentage 表示なので 150 -> scale 1.5 を期待
		fireEvent.change(magnificationSlider, { target: { value: "150" } });

		// Assert: updateScaleAndPosition が呼ばれることを検証
		expect(updateScaleAndPosition).toHaveBeenCalledTimes(1);
		// 引数検証: 150 -> 1.5
		expect(updateScaleAndPosition).toHaveBeenCalledWith(1.5);
	});
});
