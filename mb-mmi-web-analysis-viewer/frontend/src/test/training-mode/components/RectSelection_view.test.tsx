import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";

// PixiComponent をモックして、内部の applyProps が呼ばれた際の drawRect 引数をキャプチャする
let lastDrawRectArgs: { x: number; y: number; w: number; h: number } | null =
	null;

type PixiGraphicsLike = {
	clear: () => void;
	lineStyle: (...args: unknown[]) => void;
	beginFill: (...args: unknown[]) => void;
	drawRect: (x: number, y: number, w: number, h: number) => void;
	endFill: () => void;
};

type PixiComponentOpts =
	| {
			applyProps?: (
				graphics: PixiGraphicsLike,
				oldProps: unknown,
				props: unknown,
			) => void;
	  }
	| undefined;

vi.mock("@pixi/react", () => ({
	PixiComponent: (_name: string, opts: PixiComponentOpts) => {
		const applyProps = opts?.applyProps;
		return (props: unknown) => {
			lastDrawRectArgs = null;
			const fakeGraphics: PixiGraphicsLike = {
				clear: () => {},
				lineStyle: () => {},
				beginFill: () => {},
				drawRect: (x: number, y: number, w: number, h: number) => {
					lastDrawRectArgs = { x, y, w, h };
				},
				endFill: () => {},
			};
			if (typeof applyProps === "function") {
				applyProps(fakeGraphics, null, props);
			}
			return null;
		};
	},
}));

import { RectSelection } from "~/features/training-mode/components/RectSelection";

describe("RectSelection", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("左上->右下 の場合 正規化された矩形を描画する", () => {
		// Arrange
		const start = new Point(5, 6);
		const end = new Point(10, 11);

		// Act
		render(<RectSelection start={start} end={end} />);

		// Assert
		expect(lastDrawRectArgs).not.toBeNull();
		expect(lastDrawRectArgs).toEqual({ x: 5, y: 6, w: 5, h: 5 });
	});

	test("左下->右上 の場合 正規化された矩形を描画する", () => {
		// Arrange
		const start = new Point(5, 11);
		const end = new Point(10, 6);

		// Act
		render(<RectSelection start={start} end={end} />);

		// Assert
		expect(lastDrawRectArgs).not.toBeNull();
		expect(lastDrawRectArgs).toEqual({ x: 5, y: 6, w: 5, h: 5 });
	});

	test("右下->左上 の場合 正規化された矩形を描画する", () => {
		// Arrange
		const start = new Point(10, 11);
		const end = new Point(5, 6);

		// Act
		render(<RectSelection start={start} end={end} />);

		// Assert
		expect(lastDrawRectArgs).not.toBeNull();
		expect(lastDrawRectArgs).toEqual({ x: 5, y: 6, w: 5, h: 5 });
	});

	test("右上->左下 の場合 正規化された矩形を描画する", () => {
		// Arrange
		const start = new Point(10, 6);
		const end = new Point(5, 11);

		// Act
		render(<RectSelection start={start} end={end} />);

		// Assert
		expect(lastDrawRectArgs).not.toBeNull();
		expect(lastDrawRectArgs).toEqual({ x: 5, y: 6, w: 5, h: 5 });
	});
});
