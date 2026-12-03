import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { TestRunSFovMap } from "~/features/s-fov-image/components/TestRunSFovMap";

const mapAreaWidth = 150;
const mapAreaHeight = 0;

// Memo化したコンポーネントはspyOnできないのでmockだけで確認
vi.mock("~/features/map/components/SFovMap", () => ({
	MemorizedSFovMap: ({
		mapAreaWidth,
		mapAreaHeight,
	}: { mapAreaWidth: number; mapAreaHeight: number }) => {
		// 直接div内に記載すると改行が入っちゃって検証時に困るので一旦1行文字列にする
		const content = `MemorizedSFovMap. mapAreaWidth:${mapAreaWidth} mapAreaHeight:${mapAreaHeight}`;
		return (
			<div
				data-testid="memorized-sfov-map"
				data-width={mapAreaWidth}
				data-height={mapAreaHeight}
			>
				{content}
			</div>
		);
	},
}));

describe("TestRunSFovMap 振る舞い確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示: マップ、タイトル、アイコンが正しく表示される", () => {
		// Arrange: コンポーネントをセットアップ
		render(<TestRunSFovMap />);

		// Act: 要素を取得
		const sFovMapDiv = screen.getByTestId("memorized-sfov-map");
		const mapContainer = sFovMapDiv.parentElement;
		const title = screen.getByText("sFov Map");
		const button = screen.getByRole("button");

		// Assert: MemorizedSFovMap に正しい props が渡される
		expect(sFovMapDiv.getAttribute("data-width")).toBe(String(mapAreaWidth));
		expect(sFovMapDiv.getAttribute("data-height")).toBe(String(mapAreaHeight));
		expect(sFovMapDiv.textContent).toContain(
			`MemorizedSFovMap. mapAreaWidth:${mapAreaWidth} mapAreaHeight:${mapAreaHeight}`,
		);

		// Assert: マップ領域が表示状態であること
		expect(mapContainer?.style.display).toBe("");

		// Assert: タイトルとアイコン
		expect(title).toBeDefined();
		expect(title.textContent).toBe("sFov Map");
		expect(button).toBeDefined();
		expect(button.style.transform).toBe("rotate(0deg)");
	});

	test("ボタンクリックでマップの表示/非表示が切替わり、アイコンが回転する", async () => {
		// Arrange: コンポーネントをセットアップ
		const { container } = render(<TestRunSFovMap />);
		const user = userEvent.setup();
		const button = screen.getByRole("button");

		// Act: 一回クリック → マップ非表示 & アイコン回転(180deg)
		await user.click(button);

		// Assert: 非表示と回転を検証
		await waitFor(() => {
			expect(
				container.querySelector('[style="display: none;"]'),
			).not.toBeNull();
			expect(button.style.transform).toBe("rotate(180deg)");
		});

		// Act: 再度クリック → マップ再表示 & アイコン回転戻り(0deg)
		await user.click(button);

		// Assert: 再表示と回転解除を検証
		await waitFor(() => {
			expect(container.querySelector('[style="display: none;"]')).toBeNull();
			expect(button.style.transform).toBe("rotate(0deg)");
		});
	});
});
