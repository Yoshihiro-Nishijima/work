import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import type { UseShowImage } from "~/features/misc/hooks/useImageViewProp";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import {
	type ImageViewProps,
	defaultImageView,
} from "~/features/misc/types/index";
import * as useReTestRun from "~/features/recipe/hooks";
import * as ImageTypeToggleButtonGroup from "~/features/s-fov-image/components/ImageTypeToggleButtonGroup";
import { TestRunMenu } from "~/features/s-fov-image/components/TestRunMenu";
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
const isTestRunning = false;
const isSuccess = false;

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
	const doReTestRun = vi.fn();
	const setShowBoxSegmentData = vi.fn();
	const setImageType = vi.fn();
	const setShowCrossData = vi.fn();
	const setShowSEM = vi.fn();
	const updateScaleAndPosition = vi.fn();
	const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
	const useImageViewPropSpy = vi.spyOn(useImageViewProp, "useImageViewProp");
	const defaultUseShowImageSem: UseShowImage = {
		isHiddenSem: false,
		isHiddenPotential: true,
		isHiddenIntermediate: false,
		showImageType: "sem",
		setShowImage,
		showSEMType: "target",
		setShowSEM,
		semAlpha: 0,
	};
	const defaultUseShowImagePotential: UseShowImage = {
		...defaultUseShowImageSem,
		isHiddenSem: true,
		isHiddenPotential: false,
		isHiddenIntermediate: true,
		showImageType: "potential",
	};
	const defaultUseShowImageIntermediate: UseShowImage = {
		...defaultUseShowImageSem,
		isHiddenSem: true,
		isHiddenPotential: true,
		isHiddenIntermediate: false,
		showImageType: "intermediate",
	};
	const defaultUseShowImageNone: UseShowImage = {
		...defaultUseShowImageSem,
		isHiddenSem: true,
		showImageType: "none",
	};
	const useShowImageSpy = vi.spyOn(useImageViewProp, "useShowImage");
	const useReTestRunSpy = vi.spyOn(useReTestRun, "useReTestRun");

	const useSFovViewSpy = vi.spyOn(useSFovView, "useSFovView");
	const defaultUseSFovView = {
		scale: 1,
		position: { top: 0, left: 0 },
		containerSize: { height: 0, width: 0 },
		sFovSize: { height: 0, width: 0 },
		setContainerRef: vi.fn(),
		setContainerSize: vi.fn(),
		setSFovSize: vi.fn(),
		updateScaleAndPosition,
		setPosition: vi.fn(),
	};
	const getMenuElements = () => ({
		checkboxDefectBox: screen.getByRole("checkbox", { name: "DefectBox" }),
		checkboxDefect: screen.getByRole("checkbox", { name: "Defect" }),
		checkboxDesignData: screen.getByRole("checkbox", { name: "DesignData" }),
		radioBtnSem: screen.getByRole("radio", { name: "SEM" }),
		radioBtnPreprocessedSem: screen.getByRole("radio", {
			name: "Preprocessed",
		}),
		radioBtnPotential: screen.getByRole("radio", { name: "Potential" }),
		radioBtnIntermediate: screen.queryByRole("radio", { name: "Intermediate" }),
		radioBtnNone: screen.getByRole("radio", { name: "None" }),
		sliderAry: screen.getAllByRole("slider"),
	});

	test("Menu 設定描画確認 JobTypeが「Matching」の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: false,
			enableDesign: true,
			enableBoxSegment: false,
			enableIntermediate: false,
		});
		const imageViewProp = defaultImageView;
		const testRunProcessedCount = 0;
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageSem);

		render(<TestRunMenu />);
		// JobTypeが「Matching」の場合の表示はshowRoiとshowDefectがdisableとなる
		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		expect(checkboxDefectBox.getAttribute("checked")).toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).not.toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).toBeNull();
		expect(radioBtnSem.getAttribute("checked")).not.toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("disabled")).not.toBeNull();
		expect(radioBtnIntermediate).toBeNull();
		expect(radioBtnNone.getAttribute("checked")).toBeNull();

		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		expect(sliderAry[0].getAttribute("max")).toBe(String(100));
		expect(sliderAry[0].getAttribute("min")).toBe(String(0));
		expect(sliderAry[0].getAttribute("step")).toBe(String(1));
		expect(sliderAry[0].getAttribute("value")).toBe(String(0));
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		expect(sliderAry[1].getAttribute("max")).toBe(String(100));
		expect(sliderAry[1].getAttribute("min")).toBe(String(0));
		expect(sliderAry[1].getAttribute("step")).toBe(String(1));
		expect(sliderAry[1].getAttribute("value")).toBe(String(0));
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();
		expect(sliderAry[2].getAttribute("max")).toBe(String(3000));
		expect(sliderAry[2].getAttribute("min")).toBe(String(10));
		expect(sliderAry[2].getAttribute("step")).toBe(String(10));
		expect(sliderAry[2].getAttribute("value")).toBe(String(20));

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「Camera」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: false,
			enableDesign: true,
			enableBoxSegment: false,
			enableIntermediate: false,
		});
		const imageViewProp = defaultImageView;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImagePotential);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		// JobTypeが「Camera」の場合の表示はshowRoiとshowDefectがdisableとなる
		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		expect(checkboxDefectBox.getAttribute("checked")).toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).not.toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).toBeNull();

		expect(radioBtnSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).not.toBeNull();
		expect(radioBtnIntermediate).toBeNull();
		expect(radioBtnNone.getAttribute("checked")).toBeNull();

		// DefectSlider showDefectがdisableのためDisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		expect(sliderAry[0].getAttribute("max")).toBe(String(100));
		expect(sliderAry[0].getAttribute("min")).toBe(String(0));
		expect(sliderAry[0].getAttribute("step")).toBe(String(1));
		expect(sliderAry[0].getAttribute("value")).toBe(String(0));
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		expect(sliderAry[1].getAttribute("max")).toBe(String(100));
		expect(sliderAry[1].getAttribute("min")).toBe(String(0));
		expect(sliderAry[1].getAttribute("step")).toBe(String(1));
		expect(sliderAry[1].getAttribute("value")).toBe(String(0));
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();
		expect(sliderAry[2].getAttribute("max")).toBe(String(3000));
		expect(sliderAry[2].getAttribute("min")).toBe(String(10));
		expect(sliderAry[2].getAttribute("step")).toBe(String(10));
		expect(sliderAry[2].getAttribute("value")).toBe(String(20));

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「Trainable D2D」 TestRun未実施の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: false,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageView;
		const testRunProcessedCount = 0;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageNone);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		// JobTypeが「Trainable D2D」の場合の表示はshowDesignがdisableとなる
		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		// チェックボックスshowDefectとshowSemがfalseの場合 (isHiddenSemがtrue)
		expect(checkboxDefectBox.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).not.toBeNull();

		// SEMとPotenialが両方ともisHiddenSem：trueのためNoneがチェック
		expect(radioBtnSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate?.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate?.getAttribute("disabled")).not.toBeNull();
		expect(radioBtnNone.getAttribute("checked")).not.toBeNull();

		// DefectSlider showDefectがfalseのためdisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「Trainable D2D」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: false,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageView;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageNone);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		// JobTypeが「Trainable D2D」の場合の表示はshowDesignがdisableとなる
		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		// チェックボックスshowDefectとshowSemがfalseの場合 (isHiddenSemがtrue)
		expect(checkboxDefectBox.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).not.toBeNull();

		// SEMとPotenialが両方ともisHiddenSem：trueのためNoneがチェック
		expect(radioBtnSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate?.getAttribute("checked")).toBeNull();
		expect(radioBtnNone.getAttribute("checked")).not.toBeNull();

		// DefectSlider showDefectがfalseのためdisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「Trainable D2DB」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageSem);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		// JobTypeが「Trainable D2DB」の場合の表示はどれもがdisableとならない
		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		expect(checkboxDefectBox.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).toBeNull();
		expect(checkboxDefect.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).toBeNull();

		expect(radioBtnSem.getAttribute("checked")).not.toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate).toBeNull();
		expect(radioBtnNone.getAttribute("checked")).toBeNull();

		// DefectSlider
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「D2D」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: true,
			enableDefect: true,
			enableDesign: false,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageView;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageIntermediate);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);

		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		expect(checkboxDefectBox.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).not.toBeNull();

		expect(radioBtnSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate?.getAttribute("checked")).not.toBeNull();
		expect(radioBtnNone.getAttribute("checked")).toBeNull();

		// DefectSlider showDefectがfalseのためdisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: true,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 設定描画確認 JobTypeが「C2C」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: false,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageView;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageIntermediate);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);

		const {
			checkboxDefectBox,
			checkboxDefect,
			checkboxDesignData,
			radioBtnSem,
			radioBtnPreprocessedSem,
			radioBtnPotential,
			radioBtnIntermediate,
			radioBtnNone,
			sliderAry,
		} = getMenuElements();
		expect(checkboxDefectBox.getAttribute("checked")).not.toBeNull();
		expect(checkboxDefectBox.getAttribute("disabled")).toBeNull();
		expect(checkboxDefect.getAttribute("checked")).toBeNull();
		expect(checkboxDefect.getAttribute("disabled")).toBeNull();
		expect(checkboxDesignData.getAttribute("checked")).not.toBeNull();
		expect(checkboxDesignData.getAttribute("disabled")).not.toBeNull();

		expect(radioBtnSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPreprocessedSem.getAttribute("checked")).toBeNull();
		expect(radioBtnPotential.getAttribute("checked")).toBeNull();
		expect(radioBtnIntermediate?.getAttribute("checked")).not.toBeNull();
		expect(radioBtnNone.getAttribute("checked")).toBeNull();

		// DefectSlider showDefectがfalseのためdisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
		// MagnificationSlider
		expect(sliderAry[2]).not.toBeNull();
		expect(sliderAry[2].getAttribute("disabled")).toBeNull();

		expect(ImageTypeToggleButtonGroupSpy).toBeCalledWith(
			{
				hasReferences: false,
				showSEMType: defaultUseShowImageSem.showSEMType,
				setShowSEM,
			},
			{},
		);
	});

	test("Menu 呼び出し確認 ", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImagePotential);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		useSFovViewSpy.mockReturnValue(defaultUseSFovView);

		render(<TestRunMenu />);
		const checkboxDefectBox = screen.getByRole("checkbox", {
			name: "DefectBox",
		});
		const checkboxDefect = screen.getByRole("checkbox", { name: "Defect" });
		const checkboxDesignData = screen.getByRole("checkbox", {
			name: "DesignData",
		});
		const radioBtnSem = screen.getByRole("radio", { name: "SEM" });
		const radioBtnPreprocessedSem = screen.getByRole("radio", {
			name: "Preprocessed",
		});
		const radioBtnNone = screen.getByRole("radio", { name: "None" });
		const sliderAry = screen.getAllByRole("slider");

		// checkbox
		fireEvent.click(checkboxDefectBox);
		expect(setShowRoi).toBeCalledWith(false);
		fireEvent.click(checkboxDefect);
		expect(setShowDefect).toBeCalledWith(false);
		fireEvent.click(checkboxDesignData);
		expect(setShowDesignData).toBeCalledWith(false);

		// radioBotton
		fireEvent.click(radioBtnSem);
		expect(setShowImage).toBeCalledWith("sem");
		fireEvent.click(radioBtnPreprocessedSem);
		expect(setShowImage).toBeCalledWith("preprocessed-sem");
		fireEvent.click(radioBtnNone);
		expect(setShowImage).toBeCalledWith("none");

		// DefectSlider
		sliderAry[0] != null &&
			fireEvent.change(sliderAry[0], {
				target: { value: 99 },
			});
		expect(setDefectAlpha).toBeCalledWith(99);
		// SemSlider
		sliderAry[1] != null &&
			fireEvent.change(sliderAry[1], {
				target: { value: 59 },
			});
		expect(setSemAlpha).toBeCalledWith(59);
		// MagnificationSlider
		sliderAry[2] != null &&
			fireEvent.change(sliderAry[2], {
				target: { value: 2990 },
			});
		expect(updateScaleAndPosition).toBeCalledWith(29.9);
	});

	test("Menu 呼び出し確認 Potentialチェック確認", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageSem);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		const radioBtnPotential = screen.getByRole("radio", { name: "Potential" });
		fireEvent.click(radioBtnPotential);
		expect(setShowImage).toBeCalledWith("potential");
	});

	test("Menu 呼び出し確認 Intermediateチェック確認", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageViewShowDefectTrue;
		const testRunProcessedCount = 1;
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
		useShowImageSpy.mockReturnValue(defaultUseShowImageSem);
		useReTestRunSpy.mockReturnValue({
			testRunProcessedCount,
			isTestRunning,
			isSuccess,
			doReTestRun,
		});

		render(<TestRunMenu />);
		const radioBtnIntermediate = screen.getByRole("radio", {
			name: "Intermediate",
		});
		fireEvent.click(radioBtnIntermediate);
		expect(setShowImage).toBeCalledWith("intermediate");
	});
});
