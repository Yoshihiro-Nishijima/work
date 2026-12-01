import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SFovViewImage } from "~/features/s-fov-image/layouts/SFovViewImage";

import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as SFovView from "~/features/s-fov-image/components/SFovView";
import * as SFovViewToolBar from "~/features/s-fov-image/components/SFovViewToolBar";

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

const SFovViewSpy = vi.spyOn(SFovView, "SFovView");
SFovViewSpy.mockImplementation(
	({ mfovno, sfovno, testRunId, testRunProcessedCount }) => {
		return (
			<div>
				SFovView mfovno={mfovno} sfovno={sfovno} testRunId={testRunId}{" "}
				testRunProcessedCount={testRunProcessedCount}
			</div>
		);
	},
);

const SFovViewToolBarSpy = vi.spyOn(SFovViewToolBar, "SFovViewToolBar");
SFovViewToolBarSpy.mockReturnValue(
	<div data-testid="sfov-view-toolbar-mock">SFovViewToolBar</div>,
);

describe("SFovViewImage Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示: ToolBar と SFovView が描画され、フックが呼ばれ正しい値が SFovView に渡される", () => {
		// Arrange
		const expectedMfovno = 1;
		const expectedSfovno = 2;

		// Act
		render(<SFovViewImage />);

		// Assert: Toolbar
		const toolbar = screen.getByTestId("sfov-view-toolbar-mock");
		expect(toolbar).toBeDefined();
		expect(toolbar.textContent).toBe("SFovViewToolBar");
		expect(SFovViewToolBarSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovView が呼ばれている
		expect(SFovViewSpy).toHaveBeenCalledTimes(1);

		// Assert: フックが呼ばれている
		expect(useMfovnoForSEMImageSpy).toHaveBeenCalledTimes(1);
		expect(useSfovnoForSEMImageSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovView に渡された props を検証
		const lastCallArgs = SFovViewSpy.mock.calls.at(-1)?.[0] as Record<
			string,
			unknown
		>;
		expect(lastCallArgs).toBeDefined();
		expect(lastCallArgs.mfovno).toBe(expectedMfovno);
		expect(lastCallArgs.sfovno).toBe(expectedSfovno);
		expect(lastCallArgs.testRunId).toBeUndefined();
		expect(lastCallArgs.testRunProcessedCount).toBeUndefined();
	});
});
