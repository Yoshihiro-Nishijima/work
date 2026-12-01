import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	useBoxSegmentViewProp,
	useDefectOverlayViewProp,
	useDesignViewProp,
	useImageViewProp,
	useRoiViewProp,
	useShowImage,
} from "~/features/misc/hooks/useImageViewProp";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import { defaultImageView } from "~/features/misc/types/index";
import type { JobType } from "~/features/recipe/types/CommonParam";

const resultsJobType = {
	jobType: "Matching" as JobType,
	enableDefect: defaultImageView.showDefect,
	enableDesign: defaultImageView.showDesignData,
	enableBoxSegment: defaultImageView.showBoxSegmentData,
	enableIntermediate: false,
	hasReferences: false,
};
const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
useResultJobTypeSpy.mockReturnValue(resultsJobType);

describe("useImageViewProp", () => {
	afterEach(() => {
		cleanup();
	});

	test("useShowImage プロパティの初期値確認", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		expect(result.current.isHiddenSem).toBeFalsy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("sem");
	});

	test("setShowImage 引数:showImageが'sem'だった場合、showImageを'sem'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("sem");
		});

		expect(result.current.isHiddenSem).toBeFalsy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("sem");
	});

	test("setShowImage 引数:showImageが'potential'だった場合、showImageを'potential'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("potential");
		});

		expect(result.current.isHiddenSem).toBeTruthy();
		expect(result.current.isHiddenPotential).toBeFalsy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("potential");
	});

	test("setShowImage 引数:showImageが'preprocessed-sem'だった場合、showImageを'preprocessed-sem'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("preprocessed-sem");
		});

		expect(result.current.isHiddenSem).toBeTruthy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("preprocessed-sem");
	});

	test("setShowImage 引数:showImageが'intermediate'だった場合、showImageを'intermediate'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("intermediate");
		});

		expect(result.current.isHiddenSem).toBeTruthy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeFalsy();
		expect(result.current.showImageType).toEqual("intermediate");
	});

	test("setShowImage 引数:showImageが'none'だった場合、showImageを'none'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("none");
		});

		expect(result.current.isHiddenSem).toBeTruthy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("none");
	});

	test("setShowImage 引数:showImageが'sem','preprocessed-sem','potential','intermediate','none'以外だった場合、showImageを'none'に更新する", () => {
		const { result } = renderHook(() => useShowImage(), {
			wrapper,
		});

		act(() => {
			result.current.setShowImage("test");
		});

		expect(result.current.isHiddenSem).toBeTruthy();
		expect(result.current.isHiddenPotential).toBeTruthy();
		expect(result.current.isHiddenIntermediate).toBeTruthy();
		expect(result.current.showImageType).toEqual("none");
	});

	test("useImageViewProp プロパティの初期値確認", () => {
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});

		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setMagnification imageViewProp更新なし確認", () => {
		const magnification = defaultImageView.magnification;
		const expectImageViewProp = { ...defaultImageView };

		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});

		act(() => {
			result.current.setMagnification(magnification);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setMagnification imageViewProp更新あり確認", () => {
		const magnification = 123;
		const expectImageViewProp = {
			...defaultImageView,
			magnification,
		};

		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});

		act(() => {
			result.current.setMagnification(magnification);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setViewWH imageViewProp更新なし確認", () => {
		const viewW = defaultImageView.viewW;
		const viewH = defaultImageView.viewH;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setViewWH(viewW, viewH);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setViewWH viewWのみ変更あり imageViewProp更新あり確認", () => {
		const viewW = 123;
		const viewH = defaultImageView.viewH;
		const expectImageViewProp = {
			...defaultImageView,
			viewW,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setViewWH(viewW, viewH);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setViewWH viewHのみ変更あり imageViewProp更新あり確認", () => {
		const viewW = defaultImageView.viewW;
		const viewH = 456;
		const expectImageViewProp = {
			...defaultImageView,
			viewH,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setViewWH(viewW, viewH);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setViewWH viewW,Hともに変更あり imageViewProp更新あり確認", () => {
		const viewW = 123;
		const viewH = 456;
		const expectImageViewProp = {
			...defaultImageView,
			viewW,
			viewH,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setViewWH(viewW, viewH);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setCenterXY imageViewProp更新なし確認", () => {
		const centerX = defaultImageView.centerX;
		const centerY = defaultImageView.centerY;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setCenterXY centerXのみ変更あり imageViewProp更新あり確認", () => {
		const centerX = 123;
		const centerY = defaultImageView.centerY;
		const expectImageViewProp = {
			...defaultImageView,
			centerX,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setCenterXY centerYのみ変更あり imageViewProp更新あり確認", () => {
		const centerX = defaultImageView.centerX;
		const centerY = 456;
		const expectImageViewProp = {
			...defaultImageView,
			centerY,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setCenterXY centerX,Yともに変更あり imageViewProp更新あり確認", () => {
		const centerX = 123;
		const centerY = 456;
		const expectImageViewProp = {
			...defaultImageView,
			centerX,
			centerY,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowRoi imageViewProp更新なし確認", () => {
		const showRoi = defaultImageView.showRoi;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowRoi(showRoi);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowRoi imageViewProp更新あり確認", () => {
		const showRoi = true;
		const expectImageViewProp = {
			...defaultImageView,
			showRoi,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowRoi(showRoi);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowDefect imageViewProp更新なし確認", () => {
		const showDefect = defaultImageView.showDefect;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowDefect(showDefect);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowDefect imageViewProp更新あり確認", () => {
		const showDefect = true;
		const expectImageViewProp = {
			...defaultImageView,
			showDefect,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowDefect(showDefect);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setDefectAlpha imageViewProp更新なし確認", () => {
		const defectAlpha = defaultImageView.defectAlpha;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setDefectAlpha(defectAlpha);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setDefectAlpha imageViewProp更新あり確認", () => {
		const defectAlpha = 12;
		const expectImageViewProp = {
			...defaultImageView,
			defectAlpha,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setDefectAlpha(defectAlpha);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setSemAlpha imageViewProp更新なし確認", () => {
		const semAlpha = defaultImageView.semAlpha;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setSemAlpha(semAlpha);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setSemAlpha imageViewProp更新あり確認", () => {
		const semAlpha = 12;
		const expectImageViewProp = {
			...defaultImageView,
			semAlpha,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setSemAlpha(semAlpha);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowDesignData imageViewProp更新なし確認", () => {
		const showDesignData = defaultImageView.showDesignData;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowDesignData(showDesignData);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowDesignData imageViewProp更新あり確認", () => {
		const showDesignData = false;
		const expectImageViewProp = {
			...defaultImageView,
			showDesignData,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowDesignData(showDesignData);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowScale imageViewProp更新なし確認", () => {
		const showScale = defaultImageView.showScale;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowScale(showScale);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowScale imageViewProp更新あり確認", () => {
		const showScale = true;
		const expectImageViewProp = {
			...defaultImageView,
			showScale,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowScale(showScale);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setImageType imageViewProp更新なし確認", () => {
		const imageType = defaultImageView.imageType;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setImageType(imageType);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setImageType 引数:null imageViewProp更新なし確認", () => {
		const imageType = null;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setImageType(imageType);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setImageType 引数:reference1 imageViewProp更新あり確認", () => {
		const imageType = "reference1";
		const expectImageViewProp = {
			...defaultImageView,
			imageType,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setImageType(imageType);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setImageType 引数:reference2 imageViewProp更新あり確認", () => {
		const imageType = "reference2";
		const expectImageViewProp = {
			...defaultImageView,
			imageType,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setImageType(imageType);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setImageType 引数:target imageViewProp更新あり確認", () => {
		const imageType = "reference2";
		const expectImageViewProp = {
			...defaultImageView,
			imageType,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setImageType(imageType);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);

		const newImageType = "target";
		const newExpectImageViewProp = {
			...defaultImageView,
			imageType: newImageType,
		};
		act(() => {
			result.current.setImageType(newImageType);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(newExpectImageViewProp);
	});

	test("setShowBoxSegmentData imageViewProp更新なし確認", () => {
		const showBoxSegmentData = defaultImageView.showBoxSegmentData;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowBoxSegmentData(showBoxSegmentData);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowBoxSegmentData imageViewProp更新あり確認", () => {
		const showBoxSegmentData = false;
		const expectImageViewProp = {
			...defaultImageView,
			showBoxSegmentData,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowBoxSegmentData(showBoxSegmentData);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowCrossData imageViewProp更新なし確認", () => {
		const showCrossData = defaultImageView.showCrossData;
		const expectImageViewProp = { ...defaultImageView };
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowCrossData(showCrossData);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowCrossData imageViewProp更新あり確認", () => {
		const showCrossData = false;
		const expectImageViewProp = {
			...defaultImageView,
			showCrossData,
		};
		const { result } = renderHook(() => useImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowCrossData(showCrossData);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("useDefectOverlayViewProp 取得", () => {
		const { result } = renderHook(() => useDefectOverlayViewProp(), {
			wrapper,
		});
		expect(result.current.showDefect).toBe(defaultImageView.showDefect);
		expect(result.current.defectAlpha).toBe(defaultImageView.defectAlpha);
	});

	test("useBoxSegmentViewProp 取得", () => {
		const { result } = renderHook(() => useBoxSegmentViewProp(), {
			wrapper,
		});
		expect(result.current.showBoxSegmentData).toBe(
			defaultImageView.showBoxSegmentData,
		);
	});

	test("useDesignViewProp 取得", () => {
		const { result } = renderHook(() => useDesignViewProp(), {
			wrapper,
		});
		expect(result.current.showDesignData).toBe(defaultImageView.showDesignData);
	});

	test("useRoiViewProp 取得", () => {
		const { result } = renderHook(() => useRoiViewProp(), {
			wrapper,
		});
		expect(result.current.showRoi).toBe(defaultImageView.showRoi);
	});
});
