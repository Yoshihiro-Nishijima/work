import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { MFovMap } from "~/features/map/components/MFovMap";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useMps from "~/features/map/hooks/useMps";
import * as useSFovs from "~/features/map/hooks/useSFovs";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useResultName from "~/features/misc/hooks/useResultName";
import type { ResultsRecord } from "~/features/misc/types";
import type { Area } from "~/features/recipe/types";
import sfovs from "~/mocks/sfovs.json";

const mapAreaWidth = 245;
const mapAreaHeight = 245;

const resultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "",
	defectCount: 0,
	defectDensity: 0,
};
const testMpsArea: Area = {
	areaNo: 0,
	fovWidth: 12.44,
	fovHeight: 10.8,
};

const useSFovsSpy = vi.spyOn(useSFovs, "useSFovs");
const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const mpsSpy = vi.spyOn(useMps, "useMps");

describe("MFovMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("mfovnoForSEMImageが正の値の場合 各サムネイルのsrcが設定される", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: 各imgのsrcが期待フォーマットを含む
		const imgs = screen.getAllByRole("img");
		const src = imgs[0].getAttribute("src");
		expect(src).toContain(
			`/tool-data/${resultsRecord.toolData}/1-${sfovs[0].sfovNo}-sem.png`,
		);
	});

	test("sfovnoForSEMImageがsFovListのsfovNoと一致する場合", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: sfovs[0].sfovNo,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: 対象 sfovNo に対応する img を探して選択状態を検証
		const targetSfovNo = sfovs[0].sfovNo;
		const imgs = screen.getAllByRole("img");
		const targetImg = imgs.find((i) =>
			i.getAttribute("src")?.includes(`-${targetSfovNo}-sem.png`),
		);
		const cs = getComputedStyle(targetImg as HTMLElement);
		expect(cs.borderWidth).toBe("2px");
		expect(cs.borderColor).toMatch(/green/);
		expect(cs.borderStyle).toBe("solid");
		expect(targetImg?.style.zIndex).toBe("1");

		// レイアウト／静的属性の検証
		const maxArraySize = 11;
		const mfovSizeWidth = testMpsArea.fovWidth * 1000 * maxArraySize;
		const mfovSizeHeight = testMpsArea.fovHeight * 1000 * maxArraySize;
		const mag = Math.min(
			mapAreaWidth / mfovSizeWidth,
			mapAreaHeight / mfovSizeHeight,
		);
		const expectedWidth = testMpsArea.fovWidth * 1000 * mag;
		const expectedHeight = testMpsArea.fovHeight * 1000 * mag;
		const expectedTop =
			(-sfovs[0].y + mfovSizeHeight / 2) * mag - expectedHeight / 2;
		const expectedLeft =
			(sfovs[0].x + mfovSizeWidth / 2) * mag - expectedWidth / 2;

		expect(targetImg?.style.position).toBe("absolute");
		expect((targetImg as HTMLImageElement).draggable).toBe(false);
		expect(targetImg?.style.userSelect).toBe("none");

		expect(Number.parseFloat(cs.width)).toBeCloseTo(expectedWidth, 1);
		expect(Number.parseFloat(cs.height)).toBeCloseTo(expectedHeight, 1);
		expect(Number.parseFloat(cs.top)).toBeCloseTo(expectedTop, 1);
		expect(Number.parseFloat(cs.left)).toBeCloseTo(expectedLeft, 1);
	});

	test("sfovnoForSEMImageがsFovListのsfovNoと一致しない場合", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: sfovs[0].sfovNo + 999,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: 先頭 sfovNo に対応する img を探して非選択状態を検証
		const targetSfovNo2 = sfovs[0].sfovNo;
		const imgs2 = screen.getAllByRole("img");
		const targetImg2 = imgs2.find((i) =>
			i.getAttribute("src")?.includes(`-${targetSfovNo2}-sem.png`),
		);
		expect(targetImg2?.style.border).toBe("");
		expect(targetImg2?.style.zIndex).toBe("0");
	});

	test("sFovListに欠損がある場合 存在する要素のみ描画される", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		// 欠損を表現するために中央要素を除外した配列を渡す
		useSFovsSpy.mockReturnValue({ sFovList: [sfovs[0], sfovs[2]] });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: 存在するsfovのみ描画される
		const imgs = screen.getAllByRole("img");
		expect(imgs.length).toBe(2);
	});

	test("sFovListとmpsが有効な場合 サムネイルが描画される", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });
		// Arrange: モックを設定してコンポーネントをレンダリング
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像が描画される
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		expect(useSfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.getAllByRole("img");
		const expectedCount = sfovs.filter((v) => v != null).length;
		expect(imgs.length).toBe(expectedCount);
	});

	test("toolDataが空文字の場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord: { ...resultsRecord, toolData: "" },
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });
		// Arrange: toolData が空の結果レコードでレンダリング
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("mpsがundefinedの場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: undefined });
		// Arrange: mps が undefined の場合にレンダリング
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("sFovListがundefinedの場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: undefined });
		mpsSpy.mockReturnValue({ mps: testMpsArea });
		// Arrange: sFovList が undefined の場合にレンダリング
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("mfovnoForSEMImageがundefinedの場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("mfovnoForSEMImageが0の場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 0,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("mfovnoForSEMImageが負の値の場合 サムネイルは描画されない", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: -1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });

		// Arrange
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フックが呼ばれ、サムネイル画像は描画されない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		const imgs = screen.queryAllByRole("img");
		expect(imgs.length).toBe(0);
	});

	test("sFov画像をクリックすると setSfovnoForSEMImage が呼ばれる", async () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		const useSfovnoForSEMImageSpy = vi.spyOn(
			useSfovnoForSEMImage,
			"useSfovnoForSEMImage",
		);
		const setSfovnoForSEMImage = vi.fn();
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage,
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovsSpy.mockReturnValue({ sFovList: sfovs });
		mpsSpy.mockReturnValue({ mps: testMpsArea });
		// Arrange: レンダリングしてクリック対象を取得
		render(
			<MFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: フック呼び出しと画像の存在を確認
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		expect(useSfovnoForSEMImageSpy).toBeCalled();
		const sFovImgs = screen.getAllByRole("img");
		expect(sFovImgs.length).toBeGreaterThan(1);

		// Act: 2番目のサムネイルをクリック
		await userEvent.click(sFovImgs[1]);

		// Assert: クリックにより期待のsfovNoがセットされる
		expect(setSfovnoForSEMImage).toBeCalledWith(sfovs[1].sfovNo);
	});
});
