import { cleanup, render } from "@testing-library/react";
import { Graphics, Point, Rectangle } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { Defect } from "~/features/integrated-viewer-map/components/Defect";
import * as useContextMenuDisplay from "~/features/integrated-viewer-map/hooks/useContextMenuDisplay";
import * as useDisplayedDefect from "~/features/integrated-viewer-map/hooks/useDisplayedDefect";
import * as useEmphasisPoint from "~/features/integrated-viewer-map/hooks/useEmphasisPoint";
import * as useMapDefectsInfo from "~/features/integrated-viewer-map/hooks/useMapDefectsInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as usePinInfo from "~/features/integrated-viewer-map/hooks/usePinInfo";
import { QuadTree } from "~/features/integrated-viewer-map/utils/QuadTree";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useSetSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import { DEFECT_GRAPHICS_NAME } from "~/features/integrated-viewer-map/components/Defect";

const pixiComponentConfig = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock("@pixi/react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@pixi/react")>();
	return {
		...actual,
		PixiComponent: vi.fn((_name: string, config: unknown) => {
			pixiComponentConfig.current = config;
			return () => <div />;
		}),
	};
});

const useDisplayedDefectSpy = vi.spyOn(
	useDisplayedDefect,
	"useDisplayedDefect",
);

const useWaferMapInfoSpy = vi.spyOn(useMapInfo, "useWaferMapInfo");

const useMapDefectsInfoSpy = vi.spyOn(useMapDefectsInfo, "useMapDefectsInfo");

const useEmphasisPointSpy = vi.spyOn(useEmphasisPoint, "useEmphasisPoint");
const setEmphasisPoint = vi.fn();

const useDefectMapInfoSpy = vi.spyOn(useMapInfo, "useDefectMapInfo");

const usePinInfoSpy = vi.spyOn(usePinInfo, "usePinInfo");
const setPinPoint = vi.fn();

const useSetSelectedDefectSpy = vi.spyOn(
	useSetSelectedDefect,
	"useSetSelectedDefect",
);
const setSelectedDefectById = vi.fn();

const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);

const useContextMenuDisplaySpy = vi.spyOn(
	useContextMenuDisplay,
	"useContextMenuDisplay",
);
const setIsContextMenuDisplay = vi.fn();
const setContextMenuPoint = vi.fn();

// テスト用のQuadTreeヘルパー関数
const createQuadTreeWithDefects = () => {
	const quadTree = new QuadTree(new Rectangle(0, 0, 1000, 1000));
	quadTree.insert({ defectId: 1, x: 100, y: 100, defectClass: 0 });
	quadTree.insert({ defectId: 2, x: 200, y: 200, defectClass: 0 });
	return quadTree;
};

describe("Defect コンポーネント", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("Defect表示ONではWaferColorMapに関わらずdefect情報を取得する", () => {
		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: true,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: undefined,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect />);

		// isDisplayedDefectがONなのでdefect情報の取得を無効化しない
		expect(useMapDefectsInfoSpy).toHaveBeenCalledWith(false);
		// Defectコンポーネントが表示されない（空のフラグメント）
		expect(container.firstChild).toBeNull();
		// Pin座標がクリアされる
		expect(setPinPoint).toHaveBeenCalledWith(undefined);
	});

	test("Defect表示がOFFの場合、useMapDefectsInfoがdisabled=trueで呼ばれ、Defectコンポーネントが表示されない", () => {
		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: false,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: undefined,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect />);

		// useMapDefectsInfoがdisabled=trueで呼ばれることを確認
		expect(useMapDefectsInfoSpy).toHaveBeenCalledWith(true);
		// Defectコンポーネントが表示されない
		expect(container.firstChild).toBeNull();
		// Pin座標がクリアされる
		expect(setPinPoint).toHaveBeenCalledWith(undefined);
	});

	test("defectQuadTreeがundefinedの場合、Defectコンポーネントが表示されない", () => {
		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: undefined,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect />);

		// useMapDefectsInfoがdisabled=falseで呼ばれることを確認
		expect(useMapDefectsInfoSpy).toHaveBeenCalledWith(false);
		// Defectコンポーネントが表示されない
		expect(container.firstChild).toBeNull();
	});

	test("defectQuadTreeが空の場合、Defectコンポーネントが表示されない", () => {
		const emptyQuadTree = new QuadTree(new Rectangle(0, 0, 1000, 1000));

		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: emptyQuadTree,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect />);

		// useMapDefectsInfoがdisabled=falseで呼ばれることを確認
		expect(useMapDefectsInfoSpy).toHaveBeenCalledWith(false);
		// Defectコンポーネントが表示されない（isEmpty() === true）
		expect(container.firstChild).toBeNull();
	});

	test("Defect表示ONでdefectQuadTreeにデータがある場合、Defectコンポーネントが表示される", () => {
		const quadTreeWithDefects = createQuadTreeWithDefects();

		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: quadTreeWithDefects,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect />);

		// useMapDefectsInfoがdisabled=falseで呼ばれることを確認
		expect(useMapDefectsInfoSpy).toHaveBeenCalledWith(false);
		// Defectコンポーネントが表示される（Suspense内）
		expect(container.firstChild).not.toBeNull();
	});

	test("Defect Graphicsを識別可能にし、mouseupでDefect選択を行う", () => {
		const defectQuadTree = createQuadTreeWithDefects();
		const componentConfig = pixiComponentConfig.current as {
			applyProps: (
				graphics: Graphics,
				oldProps: object,
				props: {
					defectQuadTree: QuadTree;
					setEmphasisPoint: typeof setEmphasisPoint;
					radius: number;
					setSelectedDefectById: typeof setSelectedDefectById;
					setIsContextMenuDisplay: typeof setIsContextMenuDisplay;
					setContextMenuPoint: typeof setContextMenuPoint;
				},
			) => unknown;
		};
		const graphics = new Graphics();
		componentConfig.applyProps(graphics, {}, {
			defectQuadTree,
			setEmphasisPoint,
			radius: 5,
			setSelectedDefectById,
			setIsContextMenuDisplay,
			setContextMenuPoint,
		});

		expect(graphics.name).toBe(DEFECT_GRAPHICS_NAME);
		graphics.emit("mouseup", {
			getLocalPosition: () => new Point(100, 100),
		} as never);
		graphics.emit("mouseup", {
			getLocalPosition: () => new Point(100, 100),
		} as never);
		expect(setSelectedDefectById).toHaveBeenCalledTimes(2);
		expect(setSelectedDefectById).toHaveBeenNthCalledWith(1, 1);
		expect(setSelectedDefectById).toHaveBeenNthCalledWith(2, 1);
		graphics.destroy();
	});

	test("Defect未選択の場合、Pin座標がクリアされる", () => {
		const quadTreeWithDefects = createQuadTreeWithDefects();

		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: quadTreeWithDefects,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			// Defect未選択
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		render(<Defect />);

		// Pin座標がクリアされる
		expect(setPinPoint).toHaveBeenCalledWith(undefined);
	});

	test("HeatMapでglyphを抑止してもDefect選択中のPin座標はセットされる", () => {
		const quadTreeWithDefects = createQuadTreeWithDefects();
		const selectedDefectPixelPoint = new Point(100, 100);

		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: true,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: quadTreeWithDefects,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			// Defect選択中
			selectedDefectPixelPoint,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		const { container } = render(<Defect suppressGlyphs />);

		expect(container.firstChild).toBeNull();
		expect(setPinPoint).toHaveBeenCalledWith(selectedDefectPixelPoint);
	});

	test("disabled状態でDefect選択中の場合、Pin座標がクリアされる", () => {
		const selectedDefectPixelPoint = new Point(100, 100);

		useDisplayedDefectSpy.mockReturnValue({
			isDisplayedDefect: false,
			setIsDisplayedDefect: vi.fn(),
		});
		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: false,
		});
		useMapDefectsInfoSpy.mockReturnValue({
			defectQuadTree: undefined,
		});
		useEmphasisPointSpy.mockReturnValue({
			emphasisPoint: new Point(),
			setEmphasisPoint,
		});
		useDefectMapInfoSpy.mockReturnValue({
			defectPointRadius: 5,
			defectEmphasisPointRadius: 10,
		});
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint,
		});
		useSetSelectedDefectSpy.mockReturnValue({
			setSelectedDefectById,
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			// Defect選択中だがdisabled
			selectedDefectPixelPoint,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});
		useContextMenuDisplaySpy.mockReturnValue({
			isContextMenuDisplay: false,
			setIsContextMenuDisplay,
			contextMenuPoint: new Point(),
			setContextMenuPoint,
		});

		render(<Defect />);

		// disabled状態なのでPin座標がクリアされる
		expect(setPinPoint).toHaveBeenCalledWith(undefined);
	});
});
