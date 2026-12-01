import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import {
	DefectThumbnail,
	THUMBNAIL_AREA_HEIGHT,
	THUMBNAIL_AREA_WIDTH,
} from "~/features/integrated-viewer-map-info/components/DefectThumbnail";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";

const selectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");

const testDefectRecord: DefectRecord = {
	defectId: 1,
	topLeftX: 1,
	topLeftY: 1,
	bottomRightX: 1,
	bottomRightY: 1,
	abnormality: 8.174,
	defectClass: 0,
	gray: 205,
	grayDiff: 67,
	width: 46,
	height: 160,
	layers: [],
	caughtBy: 0,
	src: "http://localhost/api/capture-rate-calculator/clipping-defects-row/0.png",
	coordX: 0,
	coordY: 0,
	chipX: 0,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: 1,
	area: 1,
};

describe("DefectThumbnail", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("selectedDefectが存在する場合、指定されたsrcとサイズで画像が表示される", () => {
		// Arrange
		selectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});

		// Act
		render(<DefectThumbnail />);

		// Assert
		const img = screen.queryByRole("img") as HTMLImageElement;
		expect(img).not.toBeNull();
		expect(img.src).toBe(testDefectRecord.src);
		expect(img.width).toBe(THUMBNAIL_AREA_WIDTH);
		expect(img.height).toBe(THUMBNAIL_AREA_HEIGHT);
	});

	test("selectedDefectがundefinedの場合、src未設定の画像が表示される", () => {
		// Arrange
		selectedDefectSpy.mockReturnValue({
			selectedDefect: undefined,
			setSelectedDefect: vi.fn(),
		});

		// Act
		render(<DefectThumbnail />);

		// Assert
		const img = screen.queryByRole("img") as HTMLImageElement;
		expect(img).not.toBeNull();
		expect(img.src).toBe("");
		expect(img.width).toBe(THUMBNAIL_AREA_WIDTH);
		expect(img.height).toBe(THUMBNAIL_AREA_HEIGHT);
	});

	test("nodeがnullの場合", () => {
		// Arrange
		selectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});

		// アンマウント時に例外が発生しないことを検証する（node === null の早期 return を確認）
		const { unmount } = render(<DefectThumbnail />);
		expect(() => unmount()).not.toThrow();
	});
});
