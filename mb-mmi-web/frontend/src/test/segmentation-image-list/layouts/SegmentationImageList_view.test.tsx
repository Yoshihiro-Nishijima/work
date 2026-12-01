import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as SegmentationImageDataGrid from "~/features/segmentation-image-list/components/SegmentationImageDataGrid";
import { SegmentationImageList } from "~/features/segmentation-image-list/layouts/SegmentationImageList";

const segmentationImageDataGridSpy = vi.spyOn(
	SegmentationImageDataGrid,
	"SegmentationImageDataGrid",
);
segmentationImageDataGridSpy.mockReturnValue(
	<div>SegmentationImageDataGrid</div>,
);

describe("SegmentationImageList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("SegmentationImageDataGridが表示される", () => {
			// Arrange
			// (モックは事前に設定済み)

			// Act
			render(<SegmentationImageList />);

			// Assert
			expect(screen.getByText("SegmentationImageDataGrid")).not.toBeNull();
			expect(segmentationImageDataGridSpy).toHaveBeenCalled();
		});
	});
});
