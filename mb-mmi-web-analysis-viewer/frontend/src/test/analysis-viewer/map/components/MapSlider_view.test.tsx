import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
	MAP_CONTROL_RIGHT_INSET,
	MAP_SLIDER_BOTTOM_HEIGHT,
	MAP_SLIDER_HEIGHT,
	MAP_SLIDER_WIDTH,
	MapSlider,
} from "~/features/analysis-viewer/map/components/MapSlider";
import * as mapInfo from "~/features/analysis-viewer/map/hooks/useMapInfo";
import * as mapSliderInfo from "~/features/analysis-viewer/map/hooks/useMapSliderInfo";
import { MAP_SCALE_TABLE } from "~/features/analysis-viewer/map/hooks/useMapSliderInfo";

const setScale = vi.fn();
const setMapOperationScale = vi.fn();
const useAnalysisMapInfoSpy = vi.spyOn(mapInfo, "useAnalysisMapInfo");
const useAnalysisMapSliderInfoSpy = vi.spyOn(
	mapSliderInfo,
	"useAnalysisMapSliderInfo",
);

describe("Analysis Viewer MapSlider", () => {
	beforeEach(() => {
		useAnalysisMapInfoSpy.mockReturnValue({
			scale: 1,
			setScale,
			displayViewArea: {
				leftTopPoint: new Point(0, 0),
				rightBottomPoint: new Point(1, 1),
			},
			setMapDisplayPoint: vi.fn(),
			mFovDrawInfoForSFovMap: new Map(),
			updateDrawMFovPointInfos: vi.fn(),
		});
		useAnalysisMapSliderInfoSpy.mockReturnValue({
			mapOperationScale: 20,
			setMapOperationScale,
		});
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Map内で縮小表示され、拡大ボタンとスライダー操作を維持する", async () => {
		const user = userEvent.setup();
		render(<MapSlider />);

		const sliderPanel = document.querySelector(".magnificationslider");
		expect(sliderPanel).not.toBeNull();
		if (!sliderPanel) throw new Error("Map slider panel was not rendered");

		expect(getComputedStyle(sliderPanel).height).toBe(`${MAP_SLIDER_HEIGHT}px`);
		expect(getComputedStyle(sliderPanel).width).toBe(`${MAP_SLIDER_WIDTH}px`);
		expect(getComputedStyle(sliderPanel).bottom).toBe(
			`${MAP_SLIDER_BOTTOM_HEIGHT}px`,
		);
		expect(getComputedStyle(sliderPanel).right).toBe(
			`${MAP_CONTROL_RIGHT_INSET}px`,
		);

		const increaseButton = screen.getByTestId("AddSlider");
		expect(getComputedStyle(increaseButton).height).toBe("24px");
		await user.click(increaseButton);
		expect(setScale).toHaveBeenCalledWith(MAP_SCALE_TABLE[20]);
		expect(setMapOperationScale).toHaveBeenCalledWith(21);

		fireEvent.change(screen.getByRole("slider"), {
			target: { value: 21 },
		});
		expect(setScale).toHaveBeenLastCalledWith(MAP_SCALE_TABLE[20]);
	});
});
