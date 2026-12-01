import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as SegmentationMenu from "~/features/segmentation-image/components/SegmentationMenu";
import * as SegmentationSEMImage from "~/features/segmentation-image/components/SegmentationSEMImage";
import { SegmentationImage } from "~/features/segmentation-image/layouts/SegmentationImage";

const SegmentationMenuSpy = vi.spyOn(SegmentationMenu, "SegmentationMenu");
SegmentationMenuSpy.mockReturnValue(<div>SegmentationMenu</div>);
const SegmentationSEMImageSpy = vi.spyOn(
	SegmentationSEMImage,
	"SegmentationSEMImage",
);
SegmentationSEMImageSpy.mockReturnValue(<div>SegmentationSEMImage</div>);

describe("SegmentationImage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("SegmentationMenu、SegmentationSEMImageが表示される", () => {
			// Arrange: モックはファイル上部で設定済み

			// Act
			render(<SegmentationImage />);

			// Assert: 期待するコンポーネントがレンダリングされ、スパイが呼ばれている
			expect(screen.getByText("SegmentationMenu")).toBeTruthy();
			expect(SegmentationMenuSpy).toHaveBeenCalled();

			expect(screen.getByText("SegmentationSEMImage")).toBeTruthy();
			expect(SegmentationSEMImageSpy).toHaveBeenCalled();
		});
	});
});
