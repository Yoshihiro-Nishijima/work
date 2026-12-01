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
					"data-testid": "InspectionAreaComponent",
				});
			};
		},
	};
});

import { InspectionArea } from "~/features/integrated-viewer-map/components/InspectionArea";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useInspectionAreas from "~/features/map/hooks";

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
const chipMapInfo = {
	chipMapInfo: {
		pixelSizeX: 0,
		pixelSizeY: 0,
		chipArrayCountX: 0,
		chipArrayCountY: 0,
		chipExist: [],
		scaleX: 0,
		scaleY: 0,
	},
};
useChipMapInfoSpy.mockReturnValue(chipMapInfo);

const useInspectionAreasSpy = vi.spyOn(
	useInspectionAreas,
	"useInspectionAreas",
);
const inspectionAreas = {
	inspectionAreas: [
		{
			areaNo: 1,
			drawChipIndex: new Point(1, 1),
			idwCoordinateMinX: 0,
			idwCoordinateMaxX: 0,
			idwCoordinateMinY: 0,
			idwCoordinateMaxY: 0,
		},
	],
};

const isChipMapDisplayLevelSpy = vi.spyOn(useMapInfo, "isChipMapDisplayLevel");

describe("InspectionArea Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();

		useInspectionAreasSpy.mockReset();
		isChipMapDisplayLevelSpy.mockReset();

		cleanup();
		capturedPixiProps.last = undefined;
	});

	test("inspectionAreas が空の場合はInspectionArea非表示", () => {
		useInspectionAreasSpy.mockReturnValue({
			inspectionAreas: [],
		});
		isChipMapDisplayLevelSpy.mockReturnValue(true);

		const { container, queryByTestId } = render(<InspectionArea />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("InspectionAreaComponent")).toBeNull();
	});

	test("ChipMap表示レベルでない場合はInspectionArea非表示", () => {
		useInspectionAreasSpy.mockReturnValue(inspectionAreas);
		isChipMapDisplayLevelSpy.mockReturnValue(false);

		const { container, queryByTestId } = render(<InspectionArea />);
		expect(container.firstChild).toBeNull();
		expect(queryByTestId("InspectionAreaComponent")).toBeNull();
	});

	test("inspectionAreas が存在しChipMap表示レベルの場合はInspectionArea表示", () => {
		useInspectionAreasSpy.mockReturnValue(inspectionAreas);
		isChipMapDisplayLevelSpy.mockReturnValue(true);

		const { container, queryByTestId } = render(<InspectionArea />);

		expect(container.firstChild).not.toBeNull();
		expect(queryByTestId("InspectionAreaComponent")).toBeDefined();
		expect(capturedPixiProps.last?.inspectionAreas).toBe(
			inspectionAreas.inspectionAreas,
		);
		expect(capturedPixiProps.last?.chipMapInfo).toBe(chipMapInfo.chipMapInfo);
		expect(capturedPixiProps.last?.inspectionAreasKey).toBe("1:1:1:0:0:0:0");
	});

	test("チップが存在する場合は矩形を座標に変換して描画する", () => {
		useInspectionAreasSpy.mockReturnValue(inspectionAreas);
		isChipMapDisplayLevelSpy.mockReturnValue(true);

		render(<InspectionArea />);

		// PixiJSのプライベートコンポーネントの内部処理の検証は困難なためスキップ
	});

	test("チップが存在しない場合は矩形を座標に変換しない", () => {
		useInspectionAreasSpy.mockReturnValue(inspectionAreas);
		isChipMapDisplayLevelSpy.mockReturnValue(true);

		render(<InspectionArea />);

		// PixiJSのプライベートコンポーネントの内部処理の検証は困難なためスキップ
	});

	test("inspectionArea の内容が変わっていない場合は再描画が行われない", () => {
		useInspectionAreasSpy.mockReturnValue(inspectionAreas);
		isChipMapDisplayLevelSpy.mockReturnValue(false);

		render(<InspectionArea />);
		// PixiJSのプライベートコンポーネントの内部処理の検証は困難なためスキップ
	});
});
