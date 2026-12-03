import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ChipMap } from "~/features/integrated-viewer-map-info/components/ChipMap";
import * as useSelectedDisplayAreaModule from "~/features/integrated-viewer-map-info/hooks/useSelectedDisplayArea";
const {
	CHIPMAP_AREA_WIDTH,
	CHIPMAP_AREA_HEIGHT,
	SELECTED_DISPLAY_AREA_WIDTH,
	SELECTED_DISPLAY_AREA_HEIGHT,
} = useSelectedDisplayAreaModule;
import * as useIdw from "~/features/map/hooks/useIdw";
import type { Idw } from "~/features/map/types";
import idwMock from "~/mocks/idw.json";

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useSelectedDisplayAreaSpy = vi.spyOn(
	useSelectedDisplayAreaModule,
	"useSelectedDisplayArea",
);

const newPointX = 50;
const newPointY = 75;

describe("ChipMap", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("idwがundefinedの場合、チップエリアが描画されない", () => {
		// Arrange
		useIdwSpy.mockReturnValue({
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useSelectedDisplayAreaSpy.mockReturnValue({
			displayedMapTopLeftWorldPoint: new Point(newPointX, newPointY),
		});

		// Act
		const { container } = render(<ChipMap />);

		// Assert
		const svg = container.querySelector("svg");
		expect(svg).not.toBeNull();
		expect(svg?.getAttribute("viewBox")).toBe(
			`0 0 ${CHIPMAP_AREA_WIDTH} ${CHIPMAP_AREA_HEIGHT}`,
		);
		expect(svg?.style.width).toBe(`${CHIPMAP_AREA_WIDTH}px`);
		expect(svg?.style.height).toBe(`${CHIPMAP_AREA_HEIGHT}px`);

		const chipAreaRect = container.querySelector(
			"rect[stroke='black'][fill='white']",
		);
		expect(chipAreaRect).toBeNull();

		const selectedAreaRect = container.querySelector(
			"rect[stroke='green'][fill='lime']",
		);
		expect(selectedAreaRect).not.toBeNull();
		expect(selectedAreaRect?.getAttribute("x")).toBe(String(newPointX));
		expect(selectedAreaRect?.getAttribute("y")).toBe(String(newPointY));
		expect(selectedAreaRect?.getAttribute("width")).toBe(
			String(SELECTED_DISPLAY_AREA_WIDTH),
		);
		expect(selectedAreaRect?.getAttribute("height")).toBe(
			String(SELECTED_DISPLAY_AREA_HEIGHT),
		);
	});

	test("idwが設定されている場合、チップエリアが描画される", () => {
		// Arrange
		const idw = idwMock as Idw;
		useIdwSpy.mockReturnValue({
			idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useSelectedDisplayAreaSpy.mockReturnValue({
			displayedMapTopLeftWorldPoint: new Point(newPointX, newPointY),
		});

		// Act
		const { container } = render(<ChipMap />);

		// Assert
		const svg = container.querySelector("svg");
		expect(svg).not.toBeNull();
		expect(svg?.getAttribute("viewBox")).toBe(
			`0 0 ${CHIPMAP_AREA_WIDTH} ${CHIPMAP_AREA_HEIGHT}`,
		);
		expect(svg?.style.width).toBe(`${CHIPMAP_AREA_WIDTH}px`);
		expect(svg?.style.height).toBe(`${CHIPMAP_AREA_HEIGHT}px`);

		const chipAreaRect = container.querySelector(
			"rect[stroke='black'][fill='white']",
		);
		expect(chipAreaRect).not.toBeNull();
		expect(chipAreaRect?.getAttribute("width")).toBe(
			String(CHIPMAP_AREA_WIDTH),
		);
		expect(chipAreaRect?.getAttribute("height")).toBe(
			String(CHIPMAP_AREA_HEIGHT),
		);

		const selectedAreaRect = container.querySelector(
			"rect[stroke='green'][fill='lime']",
		);
		expect(selectedAreaRect).not.toBeNull();
		expect(selectedAreaRect?.getAttribute("x")).toBe(String(newPointX));
		expect(selectedAreaRect?.getAttribute("y")).toBe(String(newPointY));
		expect(selectedAreaRect?.getAttribute("width")).toBe(
			String(SELECTED_DISPLAY_AREA_WIDTH),
		);
		expect(selectedAreaRect?.getAttribute("height")).toBe(
			String(SELECTED_DISPLAY_AREA_HEIGHT),
		);
	});
});
