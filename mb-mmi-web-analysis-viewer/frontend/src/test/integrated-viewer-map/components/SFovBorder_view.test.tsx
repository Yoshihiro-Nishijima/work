import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SFovBorder } from "~/features/integrated-viewer-map/components/SFovBorder";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import * as useSfovBorderDisplay from "~/features/integrated-viewer-map/hooks/useSfovBorderDisplay";

type MockFn = ReturnType<typeof vi.fn>;
type FakeG = {
	lineStyle: MockFn;
	drawRect: MockFn;
};

type CapturedGraphicsProps = {
	draw: (g: FakeG) => void;
	[key: string]: unknown;
};

const capturedGraphicsProps: CapturedGraphicsProps[] = [];
vi.mock("@pixi/react", () => {
	const React = require("react");
	const Container = ({ children }: { children?: React.ReactNode }) =>
		React.createElement("div", { "data-testid": "pixi-container" }, children);
	const Graphics = (props: CapturedGraphicsProps) => {
		capturedGraphicsProps.push(props);
		return React.createElement("div", { "data-testid": "pixi-graphics" });
	};
	return { Container, Graphics };
});

const testSFovThumbnailDrawInfoList: useSFovThumbnailDrawInfo.SFovThumbnailDrawInfo[] =
	[
		{
			imageid: 1,
			indexX: 0,
			indexY: 0,
			mfovno: 1,
			sfovno: 1,
			mfovImagePoints: new Point(10000, 10000),
			imageUrl: "http://imageurl01",
			isSelected: false,
			width: 100,
			height: 100,
			spriteSheetUrl: "",
		},
		{
			imageid: 2,
			indexX: 0,
			indexY: 0,
			mfovno: 1,
			sfovno: 2,
			mfovImagePoints: new Point(9900, 10000),
			imageUrl: "http://imageurl02",
			isSelected: false,
			width: 100,
			height: 100,
			spriteSheetUrl: "",
		},
		{
			imageid: 3,
			indexX: 0,
			indexY: 0,
			mfovno: 1,
			sfovno: 3,
			mfovImagePoints: new Point(9950, 10100),
			imageUrl: "http://imageurl03",
			isSelected: false,
			width: 100,
			height: 100,
			spriteSheetUrl: "",
		},
	];

const useSfovBorderDisplaySpy = vi.spyOn(
	useSfovBorderDisplay,
	"useSfovBorderDisplay",
);
const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);

describe("SFovBorder Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		capturedGraphicsProps.length = 0;
		cleanup();
	});

	test("isSfovBorderDisplayがfalseの場合は枠が描画されない", () => {
		useSfovBorderDisplaySpy.mockReturnValue({
			isSfovBorderDisplay: false,
			setIsSfovBorderDisplay: vi.fn(),
		});
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: testSFovThumbnailDrawInfoList,
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		const { container, queryByTestId } = render(<SFovBorder />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("pixi-container")).toBeNull();
		expect(queryByTestId("pixi-graphics")).toBeNull();
		expect(useSfovBorderDisplaySpy).toBeCalled();
		expect(useSFovThumbnailDrawInfoSpy).toBeCalled();
	});

	test("isSfovBorderDisplayがtrueの場合はサムネイル情報の数だけ枠が描画される", () => {
		useSfovBorderDisplaySpy.mockReturnValue({
			isSfovBorderDisplay: true,
			setIsSfovBorderDisplay: vi.fn(),
		});
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: testSFovThumbnailDrawInfoList,
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		// Act: コンポーネントをレンダリング
		const { queryAllByTestId } = render(<SFovBorder />);

		// Assert: Graphics の描画要素がサムネイル情報の数だけ生成される
		expect(queryAllByTestId("pixi-graphics").length).toBe(
			testSFovThumbnailDrawInfoList.length,
		);

		// Assert: Graphics に渡された props を検証
		expect(capturedGraphicsProps.length).toBe(
			testSFovThumbnailDrawInfoList.length,
		);
		// draw 関数が渡されていることを確認
		expect(typeof capturedGraphicsProps[0].draw).toBe("function");

		// Act: draw を呼び出して内部で使われる g のメソッド呼び出しを検証
		const fakeG: FakeG = {
			lineStyle: vi.fn(),
			drawRect: vi.fn(),
		};
		// draw を順に実行して各要素の座標・サイズが渡されることを確認
		capturedGraphicsProps.forEach((p: CapturedGraphicsProps, idx: number) => {
			p.draw(fakeG);
			const info = testSFovThumbnailDrawInfoList[idx];
			// strict check: mock の呼び出し引数を検証
			const lineStyleCalls = fakeG.lineStyle.mock.calls;
			expect(lineStyleCalls[0][0]).toBe(0.0005);
			expect(lineStyleCalls[0][1]).toBe("black");
			expect(fakeG.drawRect).toHaveBeenCalledWith(
				info.mfovImagePoints.x,
				info.mfovImagePoints.y,
				info.width,
				info.height,
			);
			// clear mock calls for next iteration
			fakeG.lineStyle.mockClear();
			fakeG.drawRect.mockClear();
		});

		expect(useSfovBorderDisplaySpy).toBeCalled();
		expect(useSFovThumbnailDrawInfoSpy).toBeCalled();
	});

	test("sFovThumbnailDrawInfosが空配列の場合は何も描画されない", () => {
		// Arrange: 表示フラグは true にするが描画情報は空配列を返す
		useSfovBorderDisplaySpy.mockReturnValue({
			isSfovBorderDisplay: true,
			setIsSfovBorderDisplay: vi.fn(),
		});
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		// Act: コンポーネントをレンダリング
		const { queryByTestId, queryAllByTestId } = render(<SFovBorder />);

		// Assert: pixi のコンテナは表示されるが Graphics 要素はない
		expect(queryByTestId("pixi-container")).not.toBeNull();
		expect(queryAllByTestId("pixi-graphics").length).toBe(0);
		// Assert: capturedGraphicsProps にも何も捕捉されていない
		expect(capturedGraphicsProps.length).toBe(0);

		expect(useSfovBorderDisplaySpy).toBeCalled();
		expect(useSFovThumbnailDrawInfoSpy).toBeCalled();
	});
});
