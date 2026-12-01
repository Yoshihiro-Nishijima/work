import { cleanup, render, screen } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SelectedChip } from "~/features/integrated-viewer-map/components/SelectedChip";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useIdw from "~/features/map/hooks";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";

// PixiComponent をモックして、受け取った props を DOM に出力する
vi.mock("@pixi/react", () => {
	const React = require("react");

	return {
		PixiComponent: (_opts: unknown) => {
			return (props: Record<string, unknown>) => {
				// toDrawChipIndex が関数であれば呼び出して結果を props に追加する
				const p: Record<string, unknown> = { ...(props ?? {}) };
				const fn = p.toDrawChipIndex as unknown;
				if (typeof fn === "function") {
					// 呼び出しは副作用としてモック関数の呼び出し回数を増やす
					// selectedChipIndex を引数に渡す
					const typedFn = fn as (arg: unknown) => unknown;
					const res = typedFn(p.selectedChipIndex);
					p.__toDrawResult = res;
				}
				// 受け取った props を data-props 属性に JSON で出力
				return React.createElement(
					"div",
					{
						"data-testid": "selectedChipComponent",
						"data-props": JSON.stringify(p),
					},
					null,
				);
			};
		},
	};
});

// モックの準備
const toDrawChipIndexMock = vi.fn();
const setSelectedChipIndexMock = vi.fn();
const setIsFirstSelectMock = vi.fn();

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useWaferMapInfoSpy = vi.spyOn(useMapInfo, "useWaferMapInfo");

describe("SelectedChip コンポーネント", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();

		useChipMapInfoSpy.mockReset();
		useMapSelectionStatusSpy.mockReset();
		useIdwSpy.mockReset();
		useWaferMapInfoSpy.mockReset();
	});

	test("SelectedChipComponentのプロパティ確認", () => {
		// Arrange
		const chipMapInfo = {
			chipMapInfo: {
				pixelSizeX: 10,
				pixelSizeY: 20,
				chipArrayCountX: 5,
				chipArrayCountY: 5,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		};
		useChipMapInfoSpy.mockReturnValue(chipMapInfo);

		const mapSelectionStatus = {
			selectedChipIndex: new Point(2, 3),
			setSelectedChipIndex: setSelectedChipIndexMock,
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: setIsFirstSelectMock,
		};
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);

		toDrawChipIndexMock.mockReturnValue(new Point(2, 3));
		const idwObj = {
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: toDrawChipIndexMock,
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		};
		useIdwSpy.mockReturnValue(idwObj);

		const waferMapInfo = {
			chipLineThickness: 5,
			enabledWaferColorMap: false,
		};
		useWaferMapInfoSpy.mockReturnValue(waferMapInfo);

		// Act
		render(<SelectedChip />);

		// Assert
		expect(useChipMapInfoSpy).toHaveBeenCalled();
		expect(useMapSelectionStatusSpy).toHaveBeenCalled();
		expect(useIdwSpy).toHaveBeenCalled();
		expect(useWaferMapInfoSpy).toHaveBeenCalled();

		const mocked = screen.getByTestId("selectedChipComponent");
		const props = JSON.parse(mocked.getAttribute("data-props") ?? "{}");
		expect(props.pixelSizeX).toBe(10);
		expect(props.pixelSizeY).toBe(20);
		expect(props.selectedChipIndex.x).toBe(2);
		expect(props.selectedChipIndex.y).toBe(3);
		expect(toDrawChipIndexMock).toHaveBeenCalled();
		expect(props.chipLineThickness).toBe(5);
	});
});
