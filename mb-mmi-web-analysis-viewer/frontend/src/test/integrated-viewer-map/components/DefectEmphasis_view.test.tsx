import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";

// PixiComponent を簡易モックして渡される props をキャプチャする
const capturedPixiProps: { last?: Record<string, unknown> } = {};
vi.mock("@pixi/react", () => {
	const React = require("react");

	return {
		PixiComponent: (_name: string) => {
			return (props: Record<string, unknown>) => {
				capturedPixiProps.last = props;
				return React.createElement("div", {
					"data-testid": "DefectEmphasisComponent",
				});
			};
		},
	};
});

import { DefectEmphasis } from "~/features/integrated-viewer-map/components/DefectEmphasis";
import * as useDisplayedDefect from "~/features/integrated-viewer-map/hooks/useDisplayedDefect";
import * as useEmphasisPoint from "~/features/integrated-viewer-map/hooks/useEmphasisPoint";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";

const useWaferMapInfoSpy = vi.spyOn(useMapInfo, "useWaferMapInfo");
const waferMapInfo = {
	chipLineThickness: 0,
	enabledWaferColorMap: false,
};

const useDisplayedDefectSpy = vi.spyOn(
	useDisplayedDefect,
	"useDisplayedDefect",
);
const displayDefect = {
	isDisplayedDefect: true,
	setIsDisplayedDefect: vi.fn(),
};

const useDefectMapInfoSpy = vi.spyOn(useMapInfo, "useDefectMapInfo");

const useEmphasisPointSpy = vi.spyOn(useEmphasisPoint, "useEmphasisPoint");
const setEmphasisPoint = vi.fn();
useEmphasisPointSpy.mockReturnValue({
	emphasisPoint: new Point(),
	setEmphasisPoint,
});
useDefectMapInfoSpy.mockReturnValue({
	defectPointRadius: 0,
	defectEmphasisPointRadius: 3,
});

describe("DefectEmphasis Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();

		useWaferMapInfoSpy.mockReset();
		useDisplayedDefectSpy.mockReset();

		cleanup();
		capturedPixiProps.last = undefined;
	});

	test("WaferMap表示レベルの場合は空表示確認", () => {
		useDisplayedDefectSpy.mockReturnValue(displayDefect);
		useWaferMapInfoSpy.mockReturnValue({
			...waferMapInfo,
			enabledWaferColorMap: true,
		});

		const { container, queryByTestId } = render(<DefectEmphasis />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("DefectEmphasisComponent")).toBeNull();
	});

	test("DefectEmphasis表示OFFの場合は空表示確認", () => {
		useDisplayedDefectSpy.mockReturnValue({
			...displayDefect,
			isDisplayedDefect: false,
		});
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);

		const { container, queryByTestId } = render(<DefectEmphasis />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("DefectEmphasisComponent")).toBeNull();
	});

	test("DefectEmphasisComponent表示", () => {
		useDisplayedDefectSpy.mockReturnValue(displayDefect);
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);

		const emphasis = new Point(5, 7);
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: emphasis,
			setEmphasisPoint,
		});

		const { container, queryByTestId } = render(<DefectEmphasis />);

		expect(container.firstChild).not.toBeNull();
		expect(capturedPixiProps.last).toBeDefined();
		expect(capturedPixiProps.last?.emphasisPoint).toBe(emphasis);
		expect(capturedPixiProps.last?.radius).toBe(3);
		expect(queryByTestId("DefectEmphasisComponent")).not.toBeNull();
	});
	// PixiJSのプライベートコンポーネントの内部処理の検証は困難なためスキップ
});
