import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SFovImage } from "~/features/s-fov-image/layouts/SFovImage";

import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as Menu from "~/features/s-fov-image/components/Menu";
import * as SFovView from "~/features/s-fov-image/components/SFovView";

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
useMfovnoForSEMImageSpy.mockReturnValue({
	mfovnoForSEMImage: 1,
	setMfovnoForSEMImage: vi.fn(),
});
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
useSfovnoForSEMImageSpy.mockReturnValue({
	sfovnoForSEMImage: 2,
	setSfovnoForSEMImage: vi.fn(),
	initSFovViewSEMImageInfo: vi.fn(),
});
const MenuSpy = vi.spyOn(Menu, "Menu");
MenuSpy.mockReturnValue(<div data-testid="menu-mock">Menu</div>);
const SFovViewSpy = vi.spyOn(SFovView, "SFovView");
SFovViewSpy.mockImplementation(
	({ mfovno, sfovno, testRunId, testRunProcessedCount }) => {
		return (
			<div
				data-testid="sfov-view-mock"
				data-mfovno={mfovno}
				data-sfovno={sfovno}
				data-testrun-id={testRunId}
				data-testrun-processed-count={testRunProcessedCount}
			>
				SFovView
			</div>
		);
	},
);

describe("SFovImage Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示時に TitleBar, Menu, SFovView が表示され、フックが呼ばれ正しい props が渡される", () => {
		// Arrange: 期待値
		const expectedMfovno = 1;
		const expectedSfovno = 2;

		// Act: コンポーネントを描画
		render(<SFovImage />);

		// Assert: TitleBar の表示
		const titleBar = screen.getByText("s FOV Image");
		expect(titleBar).toBeDefined();

		// Assert: Menu
		const menuElement = screen.getByTestId("menu-mock");
		expect(menuElement).toBeDefined();
		expect(menuElement.textContent).toBe("Menu");
		expect(MenuSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovView の表示と props
		const sfovViewElement = screen.getByTestId("sfov-view-mock");
		expect(sfovViewElement).toBeDefined();
		expect(sfovViewElement.textContent).toBe("SFovView");
		expect(SFovViewSpy).toHaveBeenCalledTimes(1);
		expect(sfovViewElement.getAttribute("data-mfovno")).toBe(
			String(expectedMfovno),
		);
		expect(sfovViewElement.getAttribute("data-sfovno")).toBe(
			String(expectedSfovno),
		);
		expect(sfovViewElement.getAttribute("data-testrun-id")).toBeNull();
		expect(
			sfovViewElement.getAttribute("data-testrun-processed-count"),
		).toBeNull();

		// Assert: フックの呼び出し
		expect(useMfovnoForSEMImageSpy).toHaveBeenCalledTimes(1);
		expect(useSfovnoForSEMImageSpy).toHaveBeenCalledTimes(1);
	});
});
