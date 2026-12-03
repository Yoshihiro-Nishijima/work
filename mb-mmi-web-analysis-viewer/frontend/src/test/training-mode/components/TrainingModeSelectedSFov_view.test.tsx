import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import type React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";

// @pixi/react をモックして DOM 要素を返すようにする。
// これにより Pixi の実レンダリングに依存せず、描画コンポーネントの個数を検証できる。
vi.mock("@pixi/react", () => {
	return {
		Container: ({ children }: { children?: React.ReactNode }) => (
			<div data-testid="pixi-container">{children}</div>
		),
		PixiComponent: () => {
			return (props: Record<string, unknown>) => (
				<div data-testid="pixi-frame" data-props={JSON.stringify(props)} />
			);
		},
	};
});

import { TrainingModeSelectedSFov } from "~/features/training-mode/components/TrainingModeSelectedSFov";

interface DrawSelectedSFovInfo {
	point: Point;
	width: number;
	height: number;
}

const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);

describe("TrainingModeSelectedSFov", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useSFovThumbnailDrawInfoSpy.mockReset();
	});

	test("getSelectedSFovDrawInfoList が undefined を返す場合 何も描画されない", () => {
		// Arrange
		const getSelectedSFovDrawInfoList = ():
			| DrawSelectedSFovInfo[]
			| undefined => {
			return undefined;
		};
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList,
			selectedMFovImageListForTraining: [],
		});

		// Act
		const { container } = render(<TrainingModeSelectedSFov />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("getSelectedSFovDrawInfoList が空配列を返す場合 何も描画されない", () => {
		// Arrange
		const getSelectedSFovDrawInfoList = ():
			| DrawSelectedSFovInfo[]
			| undefined => {
			return [];
		};
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList,
			selectedMFovImageListForTraining: [],
		});

		// Act
		const { container } = render(<TrainingModeSelectedSFov />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("getSelectedSFovDrawInfoList が要素を返す場合 選択枠が描画される", () => {
		// Arrange
		const getSelectedSFovDrawInfoList = ():
			| DrawSelectedSFovInfo[]
			| undefined => {
			return [
				{ point: new Point(10000, 10000), width: 100, height: 100 },
				{ point: new Point(20000, 20000), width: 200, height: 200 },
				{ point: new Point(30000, 30000), width: 300, height: 300 },
			];
		};
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList,
			selectedMFovImageListForTraining: [],
		});

		// Act
		const { container } = render(<TrainingModeSelectedSFov />);

		// Assert
		expect(container.firstChild).not.toBeNull();
		const frameElements = container.querySelectorAll(
			'[data-testid="pixi-frame"]',
		);
		expect(frameElements.length).toBe(3);

		// PixiComponent が各フレームに対して正しい props を受け取っていることを検証する
		const expected = [
			{ x: 10000, y: 10000, width: 100, height: 100 },
			{ x: 20000, y: 20000, width: 200, height: 200 },
			{ x: 30000, y: 30000, width: 300, height: 300 },
		];
		frameElements.forEach((el, i) => {
			const propsJson = el.getAttribute("data-props");
			expect(propsJson).toBeTruthy();
			const props = JSON.parse(propsJson as string);
			expect(props.x).toBe(expected[i].x);
			expect(props.y).toBe(expected[i].y);
			expect(props.width).toBe(expected[i].width);
			expect(props.height).toBe(expected[i].height);
		});

		expect(useSFovThumbnailDrawInfoSpy).toHaveBeenCalled();
	});
});
