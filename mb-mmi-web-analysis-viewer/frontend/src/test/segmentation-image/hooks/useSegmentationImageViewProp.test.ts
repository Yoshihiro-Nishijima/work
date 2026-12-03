import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { useSegmentationImageViewProp } from "~/features/segmentation-image/hooks/useSegmentationImageViewProp";
import { defaultImageView } from "~/features/segmentation-image/types";

describe("useSegmentationImageViewProp", () => {
	afterEach(() => {
		cleanup();
	});
	test("imageViewPropの初期値確認 ", () => {
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setShowSegmentation imageViewProp更新なし確認", () => {
		const showSegmentation = defaultImageView.showSegmentation;
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});

		act(() => {
			result.current.setShowSegmentation(showSegmentation);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setShowSegmentation imageViewProp更新あり確認", () => {
		const showSegmentation = false;
		const expectImageViewProp = {
			...defaultImageView,
			showSegmentation,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});

		act(() => {
			result.current.setShowSegmentation(showSegmentation);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setSegmentationAlpha imageViewProp更新なし確認", () => {
		const segmentationAlpha = defaultImageView.segmentationAlpha;
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setSegmentationAlpha(segmentationAlpha);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setSegmentationAlpha imageViewProp更新あり確認", () => {
		const segmentationAlpha = 1;
		const expectImageViewProp = {
			...defaultImageView,
			segmentationAlpha,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setSegmentationAlpha(segmentationAlpha);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setMagnification imageViewProp更新なし確認", () => {
		const magnification = defaultImageView.magnification;
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setMagnification(magnification);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setMagnification imageViewProp更新あり確認", () => {
		const magnification = 123;
		const expectImageViewProp = {
			...defaultImageView,
			magnification,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setViewWH(viewW, viewH);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setViewWH viewWのみ変更あり imageViewProp更新あり確認", () => {
		const viewW = 123;
		const viewH = defaultImageView.viewH;
		const expectImageViewProp = {
			...defaultImageView,
			viewW,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setCenterXY centerXのみ変更あり imageViewProp更新あり確認", () => {
		const centerX = 123;
		const centerY = defaultImageView.centerY;
		const expectImageViewProp = {
			...defaultImageView,
			centerX,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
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
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setCenterXY(centerX, centerY);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});

	test("setShowScale imageViewProp更新なし確認", () => {
		const showScale = defaultImageView.showScale;
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowScale(showScale);
		});
		// imageViewPropが更新されないことを確認
		expect(result.current.imageViewProp).toStrictEqual(defaultImageView);
	});

	test("setShowScale imageViewProp更新あり確認", () => {
		const showScale = true;
		const expectImageViewProp = {
			...defaultImageView,
			showScale,
		};
		const { result } = renderHook(() => useSegmentationImageViewProp(), {
			wrapper,
		});
		act(() => {
			result.current.setShowScale(showScale);
		});
		// imageViewPropが更新されることを確認
		expect(result.current.imageViewProp).toStrictEqual(expectImageViewProp);
	});
});
