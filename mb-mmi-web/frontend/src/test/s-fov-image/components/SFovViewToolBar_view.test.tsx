import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useSFov from "~/features/integrated-viewer-map/hooks/useSFov";

import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import type { UseShowImage } from "~/features/misc/hooks/useImageViewProp";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import {
	type ImageViewProps,
	defaultImageView,
} from "~/features/misc/types/index";
import { SFovViewToolBar } from "~/features/s-fov-image/components/SFovViewToolBar";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";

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

const testDataImageViewAllFalse: ImageViewProps = {
	...testDataImageView,
	showRoi: false,
	showDesignData: false,
	showBoxSegmentData: false,
	showCrossData: false,
};

const useSFovSpy = vi.spyOn(useSFov, "useSFov");
const useSFovSpyDefault = {
	chipX: 1,
	chipY: 2,
	sFovX: 1000,
	sFovY: 2000,
	coordX: 3140214,
	coordY: 7698036,
	setChipX: vi.fn(),
	setChipY: vi.fn(),
	setSFovX: vi.fn(),
	setSFovY: vi.fn(),
	setMfovnoAndSfovno: vi.fn(),
	notFoundSFov: false,
	setIsSpecifiedCoordInSelectedSFov: vi.fn(),
	isSpecifiedCoordInSFov: true,
	getSpecifiedCoordForCanvas: vi.fn(),
};
useSFovSpy.mockReturnValue(useSFovSpyDefault);

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const defaultUseReviewModal = {
	isReviewModalOpen: false,
	setReviewModalOpen: vi.fn(),
	isReviewModalDisabled: false,
};

function getToolbarButtons() {
	return {
		buttonDefect: screen.getByTitle("Defect"),
		buttonSem: screen.getByTitle("SEM"),
		buttonDefectBox: screen.getByTitle("DefectBox"),
		buttonCareArea: screen.getByTitle("CareArea"),
		buttonDesign: screen.getByTitle("Design"),
		buttonCross: screen.getByTitle("Cross"),
	};
}

describe("SFovViewToolBar Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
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
	const setShowCrossData = vi.fn();
	const setShowSEM = vi.fn();
	const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
	const useImageViewPropSpy = vi.spyOn(useImageViewProp, "useImageViewProp");
	const defaultUseShowImage: UseShowImage = {
		isHiddenSem: false,
		isHiddenPotential: true,
		isHiddenIntermediate: true,
		showImageType: "sem",
		setShowImage,
		showSEMType: "target",
		setShowSEM,
		semAlpha: 0,
	};
	const useShowImageSpy = vi.spyOn(useImageViewProp, "useShowImage");

	test("SFovViewToolBar 描画確認 JobTypeが「Matching」の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: false,
			enableDesign: true,
			enableBoxSegment: false,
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
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);
		// JobTypeが「Matching」の場合の表示はshowRoi(DefectBoxに対応)とshowDefectとshowBoxSegmentがdisableとなる
		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).not.toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).not.toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).not.toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).toBeNull();
		expect(buttonCross.getAttribute("selected")).toBeNull();
		expect(buttonCross.getAttribute("disabled")).toBeNull();

		const sliderAry = screen.getAllByRole("slider");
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
	});

	test("SFovViewToolBar 描画確認 JobTypeが「Camera」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: false,
			enableDesign: true,
			enableBoxSegment: false,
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
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);
		// JobTypeが「Camera」の場合の表示はshowRoi(DefectBoxに対応)とshowDefectとshowBoxSegmentがdisableとなる
		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).not.toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).not.toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).not.toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).toBeNull();
		expect(buttonCross.getAttribute("selected")).toBeNull();
		expect(buttonCross.getAttribute("disabled")).toBeNull();

		const sliderAry = screen.getAllByRole("slider");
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
	});

	test("SFovViewToolBar 描画確認 JobTypeが「Trainable D2D」 の場合の表示", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: false,
			enableBoxSegment: true,
			enableIntermediate: true,
		});
		const imageViewProp = testDataImageView;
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
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);
		// JobTypeが「Trainable D2D」の場合の表示はshowDesignがdisableとなる
		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		// チェックボックスshowDefectとshowSemがfalseの場合 (isHiddenSemがtrue)
		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).not.toBeNull();
		expect(buttonCross.getAttribute("selected")).toBeNull();
		expect(buttonCross.getAttribute("disabled")).toBeNull();

		const sliderAry = screen.getAllByRole("slider");
		// DefectSlider showDefectがfalseのためdisable
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).not.toBeNull();
		// SemSlider showSemがfalseのためdisable
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).not.toBeNull();
	});

	test("SFovViewToolBar 描画確認 JobTypeが「Trainable D2DB」 の場合の表示", () => {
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
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);

		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).toBeNull();
		expect(buttonCross.getAttribute("selected")).toBeNull();
		expect(buttonCross.getAttribute("disabled")).toBeNull();

		const sliderAry = screen.getAllByRole("slider");
		// DefectSlider
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
	});

	test("SFovViewToolBar 操作確認(Buttonクリック, Slider操作)", () => {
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
		useShowImageSpy.mockReturnValue({ ...defaultUseShowImage });
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);
		const buttonDefect = screen.getByTitle("Defect");
		const buttonSem = screen.getByTitle("SEM");
		const buttonDefectBox = screen.getByTitle("DefectBox");
		const buttonCareArea = screen.getByTitle("CareArea");
		const buttonDesign = screen.getByTitle("Design");
		const sliderAry = screen.getAllByRole("slider");
		const buttonCross = screen.getByTitle("Cross");

		fireEvent.click(buttonDefect);
		expect(setShowDefect).toBeCalledWith(false);
		fireEvent.click(buttonSem);
		expect(setShowImage).toBeCalledWith("none");
		fireEvent.click(buttonDefectBox);
		expect(setShowRoi).toBeCalledWith(false);
		fireEvent.click(buttonCareArea);
		expect(setShowBoxSegmentData).toBeCalledWith(false);
		fireEvent.click(buttonDesign);
		expect(setShowDesignData).toBeCalledWith(false);
		if (buttonCross) {
			if (buttonCross) {
				fireEvent.click(buttonCross);
			}
		}
		expect(setShowCrossData).toBeCalledWith(false);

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
	});

	test("SFovViewToolBar ToggleButtonのonChange動作確認 ", () => {
		useResultJobTypeSpy.mockReturnValue({
			hasReferences: false,
			enableDefect: true,
			enableDesign: true,
			enableBoxSegment: true,
			enableIntermediate: false,
		});
		const imageViewProp = testDataImageViewAllFalse;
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
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);
		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		fireEvent.click(buttonDefect);
		expect(setShowDefect).toBeCalledWith(true);
		fireEvent.click(buttonSem);
		expect(setShowImage).toBeCalledWith("sem");
		fireEvent.click(buttonDefectBox);
		expect(setShowRoi).toBeCalledWith(true);
		fireEvent.click(buttonCareArea);
		expect(setShowBoxSegmentData).toBeCalledWith(true);
		fireEvent.click(buttonDesign);
		expect(setShowDesignData).toBeCalledWith(true);
		fireEvent.click(buttonCross);
		expect(setShowCrossData).toBeCalledWith(true);
	});

	test("SFovViewToolBar isSpecifiedCoordInSFovがfalseの場合、Crossボタン非活性", () => {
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
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			isSpecifiedCoordInSFov: false,
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);

		render(<SFovViewToolBar />);

		const {
			buttonDefect,
			buttonSem,
			buttonDefectBox,
			buttonCareArea,
			buttonDesign,
			buttonCross,
		} = getToolbarButtons();

		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).toBeNull();
		expect(buttonCross.getAttribute("selected")).toBeNull();
		expect(buttonCross.getAttribute("disabled")).not.toBeNull();

		const sliderAry = screen.getAllByRole("slider");
		// DefectSlider
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();
	});

	test("SFovViewToolBar isReviewModalOpenがtrueの場合、Crossボタン非表示", () => {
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
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModal,
			isReviewModalOpen: true,
		});

		render(<SFovViewToolBar />);

		const buttonDefect = screen.getByTitle("Defect");
		const buttonSem = screen.getByTitle("SEM");
		const buttonDefectBox = screen.getByTitle("DefectBox");
		const buttonCareArea = screen.getByTitle("CareArea");
		const buttonDesign = screen.getByTitle("Design");
		const buttonCross = screen.queryByTitle("Cross");

		expect(buttonDefect.getAttribute("selected")).toBeNull();
		expect(buttonDefect.getAttribute("disabled")).toBeNull();
		expect(buttonSem.getAttribute("selected")).toBeNull();
		expect(buttonSem.getAttribute("disabled")).toBeNull();
		expect(buttonDefectBox.getAttribute("selected")).toBeNull();
		expect(buttonDefectBox.getAttribute("disabled")).toBeNull();
		expect(buttonCareArea.getAttribute("selected")).toBeNull();
		expect(buttonCareArea.getAttribute("disabled")).toBeNull();
		expect(buttonDesign.getAttribute("selected")).toBeNull();
		expect(buttonDesign.getAttribute("disabled")).toBeNull();
		expect(buttonCross).toBeNull();

		const sliderAry = screen.getAllByRole("slider");
		// DefectSlider
		expect(sliderAry[0]).not.toBeNull();
		expect(sliderAry[0].getAttribute("disabled")).toBeNull();
		// SemSlider
		expect(sliderAry[1]).not.toBeNull();
		expect(sliderAry[1].getAttribute("disabled")).toBeNull();

		expect(setShowCrossData).toBeCalledWith(false);
	});
});
