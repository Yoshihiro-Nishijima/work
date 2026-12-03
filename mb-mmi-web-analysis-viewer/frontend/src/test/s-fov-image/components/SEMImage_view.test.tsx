import { cleanup, render } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DOMAIN_HOST } from "~/config";
import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import type { UseShowImage } from "~/features/misc/hooks/useImageViewProp";
import { SEMImage } from "~/features/s-fov-image/components/SEMImage";
import * as useReferenceOffset from "~/features/s-fov-image/hooks/useReferenceOffset";

describe("SEMImage Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const onload = vi.fn();
	const setErrorMsg = vi.fn();
	const resultName = "resultname";
	const toolData = "toolData";
	const mfovno = 1;
	const sfovno = 2;
	const testRunId = "";
	const testRunProcessedCount = 0;
	const zIndex = 2;

	const useShowImageSpy = vi.spyOn(useImageViewProp, "useShowImage");
	const defaultUseShowImage: UseShowImage = {
		isHiddenSem: false,
		isHiddenPotential: true,
		isHiddenIntermediate: true,
		showImageType: "sem",
		setShowImage: vi.fn(),
		showSEMType: "target",
		setShowSEM: vi.fn(),
		semAlpha: 0,
	};

	const useReferenceOffsetSpy = vi.spyOn(
		useReferenceOffset,
		"useReferenceOffset",
	);
	const defaultUseReferenceOffset = {
		offsetX: 0,
		offsetY: 0,
		errMsg: "",
	};

	test("SEMImage描画確認 SEM画像(target)", () => {
		const semAlpha = 30.0;
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "sem",
			showSEMType: "target",
			semAlpha,
		});
		useReferenceOffsetSpy.mockReturnValue(defaultUseReferenceOffset);

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);

		expect(setErrorMsg).toBeCalledWith(undefined);
		// img要素確認
		const opacity = (100.0 - semAlpha) / 100.0;
		const semImageSrc = `${DOMAIN_HOST}/tool-data/${toolData}/${mfovno}-${sfovno}-sem.bmp`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(semImageSrc);
		expect(imgElement[0]?.getAttribute("style")).toMatch("top: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("left: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`opacity: ${opacity}`);
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 SEM画像(reference1)", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "sem",
			showSEMType: "ref1",
		});
		const offsetX = 100;
		const offsetY = 200;
		useReferenceOffsetSpy.mockReturnValue({
			...defaultUseReferenceOffset,
			offsetX,
			offsetY,
		});

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);
		expect(setErrorMsg).toBeCalledWith(undefined);
		// img要素確認
		const ref1ImageSrc = `${DOMAIN_HOST}/results/${resultName}/${mfovno}-${sfovno}-ref1.bmp`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(ref1ImageSrc);
		expect(imgElement[0]?.getAttribute("style")).toMatch(`top: ${offsetY}px`);
		expect(imgElement[0]?.getAttribute("style")).toMatch(`left: ${offsetX}px`);
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 SEM画像(reference2)", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "sem",
			showSEMType: "ref2",
		});
		const offsetX = -20;
		const offsetY = 50;
		useReferenceOffsetSpy.mockReturnValue({
			...defaultUseReferenceOffset,
			offsetX,
			offsetY,
		});

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);
		expect(setErrorMsg).toBeCalledWith(undefined);
		// img要素確認
		const ref2ImageSrc = `${DOMAIN_HOST}/results/${resultName}/${mfovno}-${sfovno}-ref2.bmp`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(ref2ImageSrc);
		expect(imgElement[0]?.getAttribute("style")).toMatch(`top: ${offsetY}px`);
		expect(imgElement[0]?.getAttribute("style")).toMatch(`left: ${offsetX}px`);
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 preprocessed-sem画像", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "preprocessed-sem",
			showSEMType: "target",
		});
		useReferenceOffsetSpy.mockReturnValue(defaultUseReferenceOffset);

		const testRunId = "999";
		const testRunProcessedCount = 2;

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);

		expect(setErrorMsg).toBeCalledWith(undefined);

		const preprocessedImageSrc = `${DOMAIN_HOST}/test-run/${resultName}/${testRunId}/preprocessed-sem.png?p=${testRunProcessedCount}`;
		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(
			preprocessedImageSrc,
		);
		expect(imgElement[0]?.getAttribute("style")).toMatch("top: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("left: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 potential画像", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "potential",
			showSEMType: "target",
		});
		useReferenceOffsetSpy.mockReturnValue(defaultUseReferenceOffset);

		const testRunId = "12345";
		const testRunProcessedCount = 3;

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);

		expect(setErrorMsg).toBeCalledWith(undefined);

		// img要素確認
		const potentialImageSrc = `${DOMAIN_HOST}/test-run/${resultName}/${testRunId}/potential.png?p=${testRunProcessedCount}`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(potentialImageSrc);
		expect(imgElement[0]?.getAttribute("style")).toMatch("top: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("left: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 intermediate画像", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "intermediate",
			showSEMType: "target",
		});
		useReferenceOffsetSpy.mockReturnValue(defaultUseReferenceOffset);

		const testRunId = "12345";
		const testRunProcessedCount = 5;

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);

		expect(setErrorMsg).toBeCalledWith(undefined);

		// img要素確認
		const intermediateImageSrc = `${DOMAIN_HOST}/test-run/${resultName}/${testRunId}/intermediate.png?p=${testRunProcessedCount}`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(
			intermediateImageSrc,
		);
		expect(imgElement[0]?.getAttribute("style")).toMatch("top: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("left: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: block");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});

	test("SEMImage描画確認 SEM画像(reference1) オフセット取得失敗", () => {
		useShowImageSpy.mockReturnValue({
			...defaultUseShowImage,
			showImageType: "sem",
			showSEMType: "ref1",
		});
		const offsetX = 100;
		const offsetY = 200;
		const errMsg = "Err";
		useReferenceOffsetSpy.mockReturnValue({
			offsetX,
			offsetY,
			errMsg,
		});

		const { container } = render(
			<Provider>
				<SEMImage
					resultName={resultName}
					toolData={toolData}
					mfovno={mfovno}
					sfovno={sfovno}
					testRunId={testRunId}
					testRunProcessedCount={testRunProcessedCount}
					setErrorMsg={setErrorMsg}
					onload={onload}
					zIndex={zIndex}
				/>
			</Provider>,
		);

		expect(setErrorMsg).toBeCalledWith(errMsg);

		// img要素確認
		const ref1ImageSrc = `${DOMAIN_HOST}/results/${resultName}/${mfovno}-${sfovno}-ref1.bmp`;

		const imgElement = container.querySelectorAll("img");
		expect(imgElement[0]?.getAttribute("src")).toStrictEqual(ref1ImageSrc);
		expect(imgElement[0]?.getAttribute("style")).toMatch("top: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("left: 0px");
		expect(imgElement[0]?.getAttribute("style")).toMatch("opacity: 1");
		expect(imgElement[0]?.getAttribute("style")).toMatch("display: none");
		expect(imgElement[0]?.getAttribute("style")).toMatch(`z-index: ${zIndex}`);
	});
});
