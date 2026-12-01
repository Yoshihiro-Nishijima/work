import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DOMAIN_API } from "~/config";
import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import type { Size } from "~/features/misc/types";
import { OverlayImage } from "~/features/s-fov-image/components/OverlayImage";
import * as useDefectImage from "~/features/s-fov-image/hooks/useDefectImage";
import * as useOverlayImage from "~/features/s-fov-image/hooks/useOverlayImage";

const resultName = "resultname";
const mFovNo = 1;
const sFovNo = 2;
const testRunId = "";
const testRunProcessedCount = 0;
const defectIndex = 2;
const boxSegmentIndex = 3;
const designIndex = 4;

const useDefectOverlayViewPropSpy = vi.spyOn(
	useImageViewProp,
	"useDefectOverlayViewProp",
);
const useBoxSegmentViewPropSpy = vi.spyOn(
	useImageViewProp,
	"useBoxSegmentViewProp",
);
const useDesignViewPropSpy = vi.spyOn(useImageViewProp, "useDesignViewProp");

const useOverlayImageSpy = vi.spyOn(useOverlayImage, "useOverlayImage");
// 本来は ovelayImgURL を元に画像を生成してURLを返すが、テストなので固定URL
const defectImgURL = "overlay/defect.png";
const boxSegmentImgURL = "overlay/boxSegment.png";
const designImgURL = "overlay/design.png";
const size: Size = { width: 100, height: 100 };
const defaultUseOverlayImage = {
	defectImgURL,
	boxSegmentImgURL,
	designImgURL,
	size,
};

const useDefectImageSpy = vi.spyOn(useDefectImage, "useDefectImage");
const testRunDefectImgURL = "test/defect.png";
const testRunSize: Size = { width: 100, height: 100 };
const defaultUseDefectImage = {
	defectImgURL: testRunDefectImgURL,
	size: testRunSize,
};

const setViewProp = (
	showDefect: boolean,
	showBoxSegmentData: boolean,
	showDesignData: boolean,
	defectAlpha = 0,
) => {
	useDefectOverlayViewPropSpy.mockReturnValue({
		showDefect,
		defectAlpha,
	});
	useBoxSegmentViewPropSpy.mockReturnValue({ showBoxSegmentData });
	useDesignViewPropSpy.mockReturnValue({ showDesignData });
};

const getAllImages = () => {
	const images = screen.getAllByRole("img", { hidden: true });
	return {
		defectImg: images[0],
		boxSegmentImg: images[1],
		designImg: images[2],
	};
};

describe("OverlayImage 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("描画確認 defect,boxSegment,design表示", () => {
		// Arrange: すべてのオーバーレイ画像を表示する状態を設定
		setViewProp(true, true, true, 30);
		useOverlayImageSpy.mockReturnValue(defaultUseOverlayImage);
		useDefectImageSpy.mockReturnValue(defaultUseDefectImage);

		// Act: コンポーネントをレンダリング
		render(
			<OverlayImage
				resultName={resultName}
				mFovNo={mFovNo}
				sFovNo={sFovNo}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
				defectIndex={defectIndex}
				boxSegmentIndex={boxSegmentIndex}
				designIndex={designIndex}
			/>,
		);

		// Assert: フックが正しく呼び出されているか確認
		const overlayImgURL = `${DOMAIN_API}/results/${resultName}/${mFovNo}-${sFovNo}-overlay.png?`;
		expect(useOverlayImageSpy).toBeCalledWith(overlayImgURL);
		expect(useDefectImageSpy).toBeCalledWith("");

		// Assert: 画像要素が正しく表示されているか確認
		const { defectImg, boxSegmentImg, designImg } = getAllImages();

		// Defect画像は表示される（defectAlpha=30なので不透明度0.7）
		expect(defectImg.getAttribute("src")).toBe(defectImgURL);
		expect(defectImg.hasAttribute("hidden")).toBe(false);
		expect(defectImg.style.opacity).toBe("0.7");
		expect(defectImg.style.zIndex).toBe(String(defectIndex));
		expect(defectImg.style.width).toBe(`${size.width}px`);
		expect(defectImg.style.height).toBe(`${size.height}px`);

		// BoxSegment画像は表示される
		expect(boxSegmentImg.getAttribute("src")).toBe(boxSegmentImgURL);
		expect(boxSegmentImg.hasAttribute("hidden")).toBe(false);
		expect(boxSegmentImg.style.zIndex).toBe(String(boxSegmentIndex));
		expect(boxSegmentImg.style.width).toBe(`${size.width}px`);
		expect(boxSegmentImg.style.height).toBe(`${size.height}px`);

		// Design画像は表示される
		expect(designImg.getAttribute("src")).toBe(designImgURL);
		expect(designImg.hasAttribute("hidden")).toBe(false);
		expect(designImg.style.zIndex).toBe(String(designIndex));
		expect(designImg.style.width).toBe(`${size.width}px`);
		expect(designImg.style.height).toBe(`${size.height}px`);
	});

	test("描画確認 defect,boxSegment,design非表示", () => {
		// Arrange: すべてのオーバーレイ画像を非表示にする状態を設定
		setViewProp(false, false, false, 30);
		useOverlayImageSpy.mockReturnValue(defaultUseOverlayImage);
		useDefectImageSpy.mockReturnValue(defaultUseDefectImage);

		// Act: コンポーネントをレンダリング
		render(
			<OverlayImage
				resultName={resultName}
				mFovNo={mFovNo}
				sFovNo={sFovNo}
				testRunId={testRunId}
				testRunProcessedCount={testRunProcessedCount}
				defectIndex={defectIndex}
				boxSegmentIndex={boxSegmentIndex}
				designIndex={designIndex}
			/>,
		);

		// Assert: フックが正しく呼び出されているか確認
		const overlayImgURL = `${DOMAIN_API}/results/${resultName}/${mFovNo}-${sFovNo}-overlay.png?`;
		expect(useOverlayImageSpy).toBeCalledWith(overlayImgURL);
		expect(useDefectImageSpy).toBeCalledWith("");

		// Assert: すべての画像が非表示になっているか確認
		const { defectImg, boxSegmentImg, designImg } = getAllImages();

		expect(defectImg.hasAttribute("hidden")).toBe(true);
		expect(boxSegmentImg.hasAttribute("hidden")).toBe(true);
		expect(designImg.hasAttribute("hidden")).toBe(true);
	});

	test("描画確認 defect,boxSegment,design表示(TestRun)", () => {
		// Arrange: TestRun用の設定でオーバーレイ画像を表示
		setViewProp(true, true, true, 30);
		useOverlayImageSpy.mockReturnValue(defaultUseOverlayImage);
		useDefectImageSpy.mockReturnValue(defaultUseDefectImage);
		const testRunIdValue = "1";
		const testRunProcessedCountValue = 3;

		// Act: TestRunのパラメータでコンポーネントをレンダリング
		render(
			<OverlayImage
				resultName={resultName}
				mFovNo={mFovNo}
				sFovNo={sFovNo}
				testRunId={testRunIdValue}
				testRunProcessedCount={testRunProcessedCountValue}
				defectIndex={defectIndex}
				boxSegmentIndex={boxSegmentIndex}
				designIndex={designIndex}
			/>,
		);

		// Assert: TestRun用のURLでフックが呼び出されているか確認
		const overlayImgURL = `${DOMAIN_API}/test-run/${resultName}/${testRunIdValue}/overlay.png?p=${testRunProcessedCountValue}`;
		expect(useOverlayImageSpy).toBeCalledWith(overlayImgURL);
		const testRunDefectImgURLValue = `${DOMAIN_API}/test-run/${resultName}/${testRunIdValue}/defects.bmp?p=${testRunProcessedCountValue}`;
		expect(useDefectImageSpy).toBeCalledWith(testRunDefectImgURLValue);

		// Assert: 画像要素が正しく表示されているか確認
		const { defectImg, boxSegmentImg, designImg } = getAllImages();

		// Defect画像は表示される（defectAlpha=30なので不透明度0.7）
		expect(defectImg.getAttribute("src")).toBe(testRunDefectImgURL);
		expect(defectImg.hasAttribute("hidden")).toBe(false);
		expect(defectImg.style.opacity).toBe("0.7");
		expect(defectImg.style.zIndex).toBe(String(defectIndex));
		expect(defectImg.style.width).toBe(`${testRunSize.width}px`);
		expect(defectImg.style.height).toBe(`${testRunSize.height}px`);

		// BoxSegment画像は表示される
		expect(boxSegmentImg.getAttribute("src")).toBe(boxSegmentImgURL);
		expect(boxSegmentImg.hasAttribute("hidden")).toBe(false);
		expect(boxSegmentImg.style.zIndex).toBe(String(boxSegmentIndex));
		expect(boxSegmentImg.style.width).toBe(`${size.width}px`);
		expect(boxSegmentImg.style.height).toBe(`${size.height}px`);

		// Design画像は表示される
		expect(designImg.getAttribute("src")).toBe(designImgURL);
		expect(designImg.hasAttribute("hidden")).toBe(false);
		expect(designImg.style.zIndex).toBe(String(designIndex));
		expect(designImg.style.width).toBe(`${size.width}px`);
		expect(designImg.style.height).toBe(`${size.height}px`);
	});

	test("描画確認 testRunId空文字の場合（isTestRun=false）", () => {
		// Arrange: testRunIdが空文字でtestRunProcessedCount > 0の場合
		setViewProp(true, true, true, 30);
		useOverlayImageSpy.mockReturnValue(defaultUseOverlayImage);
		useDefectImageSpy.mockReturnValue(defaultUseDefectImage);
		const testRunIdValue = "";
		const testRunProcessedCountValue = 5;

		// Act: コンポーネントをレンダリング
		render(
			<OverlayImage
				resultName={resultName}
				mFovNo={mFovNo}
				sFovNo={sFovNo}
				testRunId={testRunIdValue}
				testRunProcessedCount={testRunProcessedCountValue}
				defectIndex={defectIndex}
				boxSegmentIndex={boxSegmentIndex}
				designIndex={designIndex}
			/>,
		);

		// Assert: 通常のResultsのURLでフックが呼び出されているか確認（TestRunではない）
		const overlayImgURL = `${DOMAIN_API}/results/${resultName}/${mFovNo}-${sFovNo}-overlay.png?`;
		expect(useOverlayImageSpy).toBeCalledWith(overlayImgURL);
		expect(useDefectImageSpy).toBeCalledWith("");

		// Assert: 画像要素が正しく表示されているか確認
		const { defectImg, boxSegmentImg, designImg } = getAllImages();

		// Defect画像は表示される（defectAlpha=30なので不透明度0.7）
		expect(defectImg.getAttribute("src")).toBe(defectImgURL);
		expect(defectImg.hasAttribute("hidden")).toBe(false);
		expect(defectImg.style.opacity).toBe("0.7");
		expect(defectImg.style.zIndex).toBe(String(defectIndex));
		expect(defectImg.style.width).toBe(`${size.width}px`);
		expect(defectImg.style.height).toBe(`${size.height}px`);

		// BoxSegment画像は表示される
		expect(boxSegmentImg.getAttribute("src")).toBe(boxSegmentImgURL);
		expect(boxSegmentImg.hasAttribute("hidden")).toBe(false);
		expect(boxSegmentImg.style.zIndex).toBe(String(boxSegmentIndex));
		expect(boxSegmentImg.style.width).toBe(`${size.width}px`);
		expect(boxSegmentImg.style.height).toBe(`${size.height}px`);

		// Design画像は表示される
		expect(designImg.getAttribute("src")).toBe(designImgURL);
		expect(designImg.hasAttribute("hidden")).toBe(false);
		expect(designImg.style.zIndex).toBe(String(designIndex));
		expect(designImg.style.width).toBe(`${size.width}px`);
		expect(designImg.style.height).toBe(`${size.height}px`);
	});

	test("描画確認 testRunProcessedCountが0の場合（isTestRun=false）", () => {
		// Arrange: testRunIdが存在するがtestRunProcessedCountが0の場合
		setViewProp(true, true, true, 30);
		useOverlayImageSpy.mockReturnValue(defaultUseOverlayImage);
		useDefectImageSpy.mockReturnValue(defaultUseDefectImage);
		const testRunIdValue = "test123";
		const testRunProcessedCountValue = 0;

		// Act: コンポーネントをレンダリング
		render(
			<OverlayImage
				resultName={resultName}
				mFovNo={mFovNo}
				sFovNo={sFovNo}
				testRunId={testRunIdValue}
				testRunProcessedCount={testRunProcessedCountValue}
				defectIndex={defectIndex}
				boxSegmentIndex={boxSegmentIndex}
				designIndex={designIndex}
			/>,
		);

		// Assert: 通常のResultsのURLでフックが呼び出されているか確認（TestRunではない）
		const overlayImgURL = `${DOMAIN_API}/results/${resultName}/${mFovNo}-${sFovNo}-overlay.png?`;
		expect(useOverlayImageSpy).toBeCalledWith(overlayImgURL);
		expect(useDefectImageSpy).toBeCalledWith("");

		// Assert: 画像要素が正しく表示されているか確認
		const { defectImg, boxSegmentImg, designImg } = getAllImages();

		// Defect画像は表示される（defectAlpha=30なので不透明度0.7）
		expect(defectImg.getAttribute("src")).toBe(defectImgURL);
		expect(defectImg.hasAttribute("hidden")).toBe(false);
		expect(defectImg.style.opacity).toBe("0.7");
		expect(defectImg.style.zIndex).toBe(String(defectIndex));
		expect(defectImg.style.width).toBe(`${size.width}px`);
		expect(defectImg.style.height).toBe(`${size.height}px`);

		// BoxSegment画像は表示される
		expect(boxSegmentImg.getAttribute("src")).toBe(boxSegmentImgURL);
		expect(boxSegmentImg.hasAttribute("hidden")).toBe(false);
		expect(boxSegmentImg.style.zIndex).toBe(String(boxSegmentIndex));
		expect(boxSegmentImg.style.width).toBe(`${size.width}px`);
		expect(boxSegmentImg.style.height).toBe(`${size.height}px`);

		// Design画像は表示される
		expect(designImg.getAttribute("src")).toBe(designImgURL);
		expect(designImg.hasAttribute("hidden")).toBe(false);
		expect(designImg.style.zIndex).toBe(String(designIndex));
		expect(designImg.style.width).toBe(`${size.width}px`);
		expect(designImg.style.height).toBe(`${size.height}px`);
	});
});
