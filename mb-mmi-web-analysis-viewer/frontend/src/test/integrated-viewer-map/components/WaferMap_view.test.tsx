import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { WaferMap } from "~/features/integrated-viewer-map/components/WaferMap";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useChipDefects from "~/features/map/hooks";

vi.mock("@pixi/react", () => {
	const React = require("react");

	return {
		PixiComponent: () => (props: Record<string, unknown>) => {
			const p = { ...(props ?? {}) } as Record<string, unknown>;
			for (const key of ["chipColorMap", "heatMapCountMap"]) {
				if (p[key] instanceof Map) {
					p[key] = Array.from((p[key] as Map<unknown, unknown>).entries());
				}
			}
			return React.createElement("div", {
				"data-testid": "waferMapComponent",
				"data-props": JSON.stringify(p),
			});
		},
	};
});

// モックの準備
const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
const useChipDefectsSpy = vi.spyOn(useChipDefects, "useChipDefects");
const useWaferMapInfoSpy = vi.spyOn(useMapInfo, "useWaferMapInfo");

// PixiJSのプライベートコンポーネントの内部処理の検証は困難なためスキップ
describe("WaferMap コンポーネント", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	test("WaferMapComponentのプロパティ確認", () => {
		// Arrange
		const chipMapInfo = {
			chipMapInfo: {
				pixelSizeX: 10,
				pixelSizeY: 20,
				chipArrayCountX: 5,
				chipArrayCountY: 6,
				chipExist: ["A"],
				scaleX: 1,
				scaleY: 1,
			},
		};
		useChipMapInfoSpy.mockReturnValue(chipMapInfo);

		const chipColorMap = new Map<string, string>([
			["0,0", "#ff0000"],
			["1,1", "#00ff00"],
		]);
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap,
		});

		const waferMapInfo = {
			chipLineThickness: 3,
			enabledWaferColorMap: true,
		};
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);

		// Act
		const heatMapCountMap = new Map<string, number>([["2,3", 12]]);
		render(<WaferMap heatMapCountMap={heatMapCountMap} />);

		// Assert
		expect(useChipMapInfoSpy).toHaveBeenCalled();
		expect(useChipDefectsSpy).toHaveBeenCalled();
		expect(useWaferMapInfoSpy).toHaveBeenCalled();

		const mocked = screen.getByTestId("waferMapComponent");
		const props = JSON.parse(mocked.getAttribute("data-props") ?? "{}");
		expect(props.pixelSizeX).toBe(10);
		expect(props.pixelSizeY).toBe(20);
		expect(props.chipArrayCountX).toBe(5);
		expect(props.chipArrayCountY).toBe(6);
		expect(props.chipExist).toEqual(["A"]);
		expect(props.chipColorMap).toEqual([
			["0,0", "#ff0000"],
			["1,1", "#00ff00"],
		]);
		expect(props.heatMapCountMap).toEqual([["2,3", 12]]);
		expect(props.isMaxChipCountZero).toBe(false);
		expect(props.colorMapSettings).toEqual({
			maxCount: 1,
			presetId: "orange-brown",
		});
		expect(props.enabledWaferColorMap).toBe(true);
		expect(props.chipLineThickness).toBe(3);
	});

	test("passes applied ColorMap settings through to Pixi", () => {
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 10,
				pixelSizeY: 20,
				chipArrayCountX: 5,
				chipArrayCountY: 6,
				chipExist: ["A"],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 3,
			enabledWaferColorMap: true,
		});
		const settings = { maxCount: 250, presetId: "grayscale" as const };

		render(<WaferMap heatMapCountMap={new Map()} colorMapSettings={settings} />);

		const mocked = screen.getByTestId("waferMapComponent");
		const props = JSON.parse(mocked.getAttribute("data-props") ?? "{}");
		expect(props.colorMapSettings).toEqual(settings);
	});

	test("passes zero-maximum mode to render missing chip counts as zero", () => {
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 10,
				pixelSizeY: 20,
				chipArrayCountX: 5,
				chipArrayCountY: 6,
				chipExist: ["A"],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useChipDefectsSpy.mockReturnValue({
			enableChipSet: new Set<string>(),
			chipColorMap: new Map<string, string>(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 3,
			enabledWaferColorMap: true,
		});

		render(
			<WaferMap
				heatMapCountMap={new Map()}
				isMaxChipCountZero
				colorMapSettings={{ maxCount: 1, presetId: "orange-brown" }}
			/>,
		);

		const props = JSON.parse(
			screen.getByTestId("waferMapComponent").getAttribute("data-props") ?? "{}",
		);
		expect(props.isMaxChipCountZero).toBe(true);
	});
});
