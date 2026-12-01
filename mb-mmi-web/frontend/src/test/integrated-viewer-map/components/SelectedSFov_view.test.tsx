import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SelectedSFov } from "~/features/integrated-viewer-map/components/SelectedSFov";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";

interface DrawSelectedSFovInfo {
	point: Point;
	width: number;
	height: number;
}

const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);

// ----- @pixi/react の軽量モック（DOMに検証用要素を描画）
vi.mock("@pixi/react", async () => {
	const actual =
		await vi.importActual<typeof import("@pixi/react")>("@pixi/react");
	return {
		...actual,
		// Container は単純なラッパーに置き換え
		Container: ({ children }: { children?: unknown }) => (
			// data-testid を付与した div で子を包む
			<div data-testid="selected-sfov-container">{children as JSX.Element}</div>
		),
		// PixiComponent は props を受け取り、検証用のマークアップを返す
		PixiComponent: vi.fn(
			(
				_name: string,
				_config: {
					create: (props: Record<string, unknown>) => unknown;
					applyProps?: (
						instance: unknown,
						oldProps: Record<string, unknown>,
						newProps: Record<string, unknown>,
					) => void;
				},
			) => {
				return (props: Record<string, unknown>) => {
					const x = String(props.x ?? "");
					const y = String(props.y ?? "");
					const width = String(props.width ?? "");
					const height = String(props.height ?? "");
					return (
						<div
							data-testid="selected-sfov-frame"
							data-x={x}
							data-y={y}
							data-width={width}
							data-height={height}
						/>
					);
				};
			},
		),
	};
});

describe("SelectedSFov Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	test("drawSelectedSFovInfoが設定されている場合、選択枠が描画される", () => {
		// Arrange: 選択枠情報を返すモックを設定
		const getSelectedSFovDrawInfo = (): DrawSelectedSFovInfo | undefined => {
			return { point: new Point(10000, 10000), width: 100, height: 100 };
		};
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo,
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		// Act: コンポーネントをレンダリング
		const { container, queryByTestId } = render(<SelectedSFov />);

		// Assert: 検証用要素が存在し、座標・サイズが期待通り
		expect(queryByTestId("selected-sfov-container")).not.toBeNull();
		const frameEl = container.querySelector(
			"[data-testid='selected-sfov-frame']",
		);
		expect(frameEl).not.toBeNull();
		if (frameEl) {
			expect(frameEl.getAttribute("data-x")).toBe("10000");
			expect(frameEl.getAttribute("data-y")).toBe("10000");
			expect(frameEl.getAttribute("data-width")).toBe("100");
			expect(frameEl.getAttribute("data-height")).toBe("100");
		}
	});

	test("drawSelectedSFovInfoが未設定の場合、描画されない", () => {
		// Arrange: 選択枠情報を返さないモックを設定
		const getSelectedSFovDrawInfo = (): DrawSelectedSFovInfo | undefined => {
			return undefined;
		};
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo,
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		// Act: コンポーネントをレンダリング
		const { container, queryByTestId } = render(<SelectedSFov />);

		// Assert: 検証用要素が存在しない
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("selected-sfov-container")).toBeNull();
	});
});
