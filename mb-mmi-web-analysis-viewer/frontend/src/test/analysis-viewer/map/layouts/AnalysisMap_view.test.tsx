import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useAnalysisResultName from "~/features/analysis-viewer/core/hooks/useResultName";
import * as useAnalysisResultJobType from "~/features/analysis-viewer/core/hooks/useResultsJobType";
import * as useAnalysisSelectedDefect from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import * as useDefectHook from "~/features/analysis-viewer/defect-list/hooks/useDefect";
import * as AnalysisMapViewport from "~/features/analysis-viewer/map/components/AnalysisMapViewport";
import * as BorderToggle from "~/features/analysis-viewer/map/components/BorderToggle";
import * as Defect from "~/features/analysis-viewer/map/components/Defect";
import * as DefectEmphasis from "~/features/analysis-viewer/map/components/DefectEmphasis";
import * as DrawMFovHex from "~/features/analysis-viewer/map/components/DrawMFovHex";
import * as InspectionArea from "~/features/analysis-viewer/map/components/InspectionArea";
import * as MapNotification from "~/features/analysis-viewer/map/components/MapNotification";
import * as MapScale from "~/features/analysis-viewer/map/components/MapScale";
import * as MapSlider from "~/features/analysis-viewer/map/components/MapSlider";
import * as MapViewToggle from "~/features/analysis-viewer/map/components/MapViewToggle";
import * as Pin from "~/features/analysis-viewer/map/components/Pin";
import * as PositionButton from "~/features/analysis-viewer/map/components/PositionButton";
import * as SFov from "~/features/analysis-viewer/map/components/SFov";
import * as SelectedChip from "~/features/analysis-viewer/map/components/SelectedChip";
import * as WaferMap from "~/features/analysis-viewer/map/components/WaferMap";
import * as autoSelectHook from "~/features/analysis-viewer/map/hooks/useAutoSelectHighestAbnormalityDefect";
import * as chipHeatMapCountsHook from "~/features/analysis-viewer/map/hooks/useChipHeatMapCounts";
import * as useAnalysisDisplayedDefect from "~/features/analysis-viewer/map/hooks/useDisplayedDefect";
import * as useAnalysisMapAreaInfo from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import * as useAnalysisMapInfo from "~/features/analysis-viewer/map/hooks/useMapInfo";
import {
	type AnalysisMapProps,
	AnalysisMap as IntegratedMapComponent,
} from "~/features/analysis-viewer/map/layouts/AnalysisMap";
import * as useAnalysisFovList from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import * as defectClassCountsApi from "~/features/defect-list/api/getDefectClassCounts";
import type { DefectRecord } from "~/features/defect-list/types";
import { formatClassName } from "~/features/defect-list/utils/defectFormatters";
import type { Fov } from "~/features/s-fov-list/types";

let lastPopperStyle: React.CSSProperties | undefined;

const BorderToggleSpy = vi.spyOn(BorderToggle, "BorderToggle");
BorderToggleSpy.mockReturnValue(<div>BorderToggle</div>);

const DefectSpy = vi.spyOn(Defect, "Defect");
DefectSpy.mockReturnValue(<div>Defect</div>);

const DefectEmphasisSpy = vi.spyOn(DefectEmphasis, "DefectEmphasis");
DefectEmphasisSpy.mockReturnValue(<div>DefectEmphasis</div>);

const DrawMFovHexSpy = vi.spyOn(DrawMFovHex, "DrawMFovHex");
DrawMFovHexSpy.mockReturnValue(<div>DrawMFovHex</div>);

const InspectionAreaSpy = vi.spyOn(InspectionArea, "InspectionArea");
InspectionAreaSpy.mockReturnValue(<div>InspectionArea</div>);

const IntegratedMapViewportSpy = vi.spyOn(
	AnalysisMapViewport,
	"AnalysisMapViewport",
);
IntegratedMapViewportSpy.mockImplementation(
	({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
);

const MapNotificationSpy = vi.spyOn(MapNotification, "MapNotification");
MapNotificationSpy.mockReturnValue(<div>MapNotification</div>);

const MapScaleSpy = vi.spyOn(MapScale, "MapScale");
MapScaleSpy.mockReturnValue(<div>MapScale</div>);

const MapSliderSpy = vi.spyOn(MapSlider, "MapSlider");
MapSliderSpy.mockReturnValue(<div>MapSlider</div>);

let lastStageProps: Record<string, unknown> | undefined;
const MapViewToggleSpy = vi.spyOn(MapViewToggle, "MapViewToggle");
MapViewToggleSpy.mockImplementation((props) => {
	return (
		<button
			type="button"
			aria-label={props.title}
			onClick={(event) => props.handleChangeToggleEvent(event, props.value)}
		>
			MapViewToggle
		</button>
	);
});

const getMapViewToggleProps = (title: string) =>
	MapViewToggleSpy.mock.calls
		.filter(([props]) => props.title === title)
		.slice(-1)[0]?.[0];

const PinSpy = vi.spyOn(Pin, "Pin");
PinSpy.mockReturnValue(<div>Pin</div>);

const PositionButtonSpy = vi.spyOn(PositionButton, "PositionButton");
PositionButtonSpy.mockReturnValue(<div>PositionButton</div>);

const SFovSpy = vi.spyOn(SFov, "SFov");
SFovSpy.mockReturnValue(<div>SFov</div>);

const SelectedChipSpy = vi.spyOn(SelectedChip, "SelectedChip");
SelectedChipSpy.mockReturnValue(<div>SelectedChip</div>);

const WaferMapSpy = vi.spyOn(WaferMap, "WaferMap");
WaferMapSpy.mockReturnValue(<div>WaferMap</div>);

vi.mock("pixi.js", async (importOriginal) => {
	const actual = await importOriginal<typeof import("pixi.js")>();
	return {
		...actual,
		Application: class Application {},
	};
});

vi.mock("@pixi/react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@pixi/react")>();
	return {
		...actual,
		AppProvider: ({ children }: { children?: React.ReactNode }) => (
			<div>{children}</div>
		),
		Stage: ({ children, ...props }: { children?: React.ReactNode }) => {
			lastStageProps = props as Record<string, unknown>;
			return <div>{children}</div>;
		},
	};
});

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	return {
		...actual,
		Menu: ({ children }: { children?: React.ReactNode }) => (
			<div>{children}</div>
		),
		MenuItem: ({
			children,
			onClick,
		}: {
			children?: React.ReactNode;
			onClick?: () => void;
		}) => (
			<button type="button" onClick={onClick}>
				{children}
			</button>
		),
		ListItemIcon: ({ children }: { children?: React.ReactNode }) => (
			<div>{children}</div>
		),
		ListItemText: ({ children }: { children?: React.ReactNode }) => (
			<span>{children}</span>
		),
		Tooltip: ({ children }: { children?: React.ReactNode }) => (
			<div>{children}</div>
		),
		Popper: ({
			children,
			open,
			style,
		}: {
			children?: React.ReactNode;
			open: boolean;
			style?: React.CSSProperties;
		}) => {
			lastPopperStyle = style;
			return open ? (
				<div data-testid="hover-popper" style={style}>
					{children}
				</div>
			) : null;
		},
	};
});

const useWaferMapInfoSpy = vi.spyOn(useAnalysisMapInfo, "useWaferMapInfo");
const useDisplayedDefectSpy = vi.spyOn(
	useAnalysisDisplayedDefect,
	"useAnalysisDisplayedDefect",
);
const useResultJobTypeSpy = vi.spyOn(
	useAnalysisResultJobType,
	"useAnalysisResultJobType",
);
const useFovListSpy = vi.spyOn(useAnalysisFovList, "useAnalysisFovList");
const useSelectedDefectSpy = vi.spyOn(
	useAnalysisSelectedDefect,
	"useAnalysisSelectedDefect",
);
const useResultNameSpy = vi.spyOn(
	useAnalysisResultName,
	"useAnalysisResultName",
);
const useMapAreaInfoSpy = vi.spyOn(
	useAnalysisMapAreaInfo,
	"useAnalysisMapAreaInfo",
);
const useChipHeatMapCountsSpy = vi.spyOn(
	chipHeatMapCountsHook,
	"useAnalysisChipHeatMapCounts",
);
const useAutoSelectHighestAbnormalityDefectSpy = vi.spyOn(
	autoSelectHook,
	"useAnalysisAutoSelectHighestAbnormalityDefect",
);
const useSetMapChipFilterSpy = vi.spyOn(useDefectHook, "useSetMapChipFilter");
const useSetCategoryDefectClassSpy = vi.spyOn(
	useDefectHook,
	"useSetCategoryDefectClass",
);

const defaultAnalysisMapProps: AnalysisMapProps = {
	isShowHeatMap: false,
	showHeatMap: false,
	onIsShowHeatMapChange: vi.fn(),
	onMaxChipCountReady: vi.fn(),
	colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
	maxChipCount: null,
	onOpenColorMapSettings: vi.fn(),
};

const AnalysisMap = (props: Partial<AnalysisMapProps> = {}): JSX.Element => (
	<IntegratedMapComponent {...defaultAnalysisMapProps} {...props} />
);

const createIntegratedMap = (
	props: Partial<AnalysisMapProps> = {},
): JSX.Element => <AnalysisMap {...props} />;

const renderIntegratedMap = (props: Partial<AnalysisMapProps> = {}) =>
	render(createIntegratedMap(props));

const createFov = (overrides?: Partial<Fov>): Fov => ({
	imageid: 0,
	mfovno: 0,
	sfovno: 0,
	areano: 0,
	seqno: 0,
	indexX: 0,
	indexY: 0,
	coordX: 0,
	coordY: 0,
	defectNum: undefined,
	...overrides,
});

const createDefectRecord = (
	overrides?: Partial<DefectRecord>,
): DefectRecord => ({
	defectId: 0,
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 0,
	bottomRightY: 0,
	abnormality: 0,
	defectClass: 0,
	gray: 0,
	grayDiff: 0,
	width: 0,
	height: 0,
	layers: [],
	caughtBy: 0,
	src: "",
	coordX: 0,
	coordY: 0,
	chipX: 0,
	chipY: 0,
	mFOVno: 0,
	sFOVno: 0,
	defectNo: 0,
	area: 0,
	...overrides,
});

const defaultSelectedFov = createFov();
const defaultSelectedDefect = createDefectRecord();

const setupHooks = (overrides?: {
	enableDefect?: boolean;
	enabledWaferColorMap?: boolean;
	isDisplayedDefect?: boolean;
	selectedFov?: Fov | undefined;
	selectedDefect?: DefectRecord | undefined;
	analysisMapAreaWidth?: number;
	analysisMapAreaHeight?: number;
	resultName?: string;
}) => {
	const enableDefect = overrides?.enableDefect ?? false;
	const enabledWaferColorMap = overrides?.enabledWaferColorMap ?? false;
	const isDisplayedDefect = overrides?.isDisplayedDefect ?? false;
	const selectedFov = overrides?.selectedFov ?? defaultSelectedFov;
	const selectedDefect = overrides?.selectedDefect ?? defaultSelectedDefect;
	const analysisMapAreaWidth = overrides?.analysisMapAreaWidth ?? 200;
	const analysisMapAreaHeight = overrides?.analysisMapAreaHeight ?? 300;
	const resultName = overrides?.resultName ?? "";
	const setIsDisplayedDefect = vi.fn();
	const setCategoryDefectClass = vi.fn();
	const selectHighestAbnormalityDefect = vi.fn();
	useAutoSelectHighestAbnormalityDefectSpy.mockReturnValue({
		selectHighestAbnormalityDefect,
	});
	useSetCategoryDefectClassSpy.mockReturnValue(setCategoryDefectClass);

	useWaferMapInfoSpy.mockReturnValue({
		chipLineThickness: 0,
		enabledWaferColorMap,
	});
	useDisplayedDefectSpy.mockReturnValue({
		isDisplayedDefect,
		setIsDisplayedDefect,
	});
	useResultJobTypeSpy.mockReturnValue({
		hasReferences: false,
		enableDefect,
		enableDesign: true,
		enableBoxSegment: false,
		enableIntermediate: false,
	});
	useFovListSpy.mockReturnValue({
		total: 0,
		fovList: [],
		pagination: {
			pageSize: 0,
			page: 0,
		},
		selectedFov,
		getFovByFovNo: vi.fn(),
	});
	useSelectedDefectSpy.mockReturnValue({
		selectedDefect,
		setSelectedDefect: vi.fn(),
	});
	useResultNameSpy.mockReturnValue({
		resultName,
		toolData: "",
		setResultName: vi.fn(),
	});
	useChipHeatMapCountsSpy.mockReturnValue({
		status: "idle",
		counts: new Map(),
		isReady: false,
		maxChipCount: null,
	});
	useMapAreaInfoSpy.mockReturnValue({
		analysisMapAreaWidth,
		analysisMapAreaHeight,
	});
	lastStageProps = undefined;

	return {
		setIsDisplayedDefect,
		analysisMapAreaWidth,
		analysisMapAreaHeight,
		resultName,
		selectHighestAbnormalityDefect,
		setCategoryDefectClass,
	};
};

describe("AnalysisMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("enableDefectがfalseの場合の描画", () => {
		const { analysisMapAreaWidth, analysisMapAreaHeight } = setupHooks({
			enableDefect: false,
		});
		render(<AnalysisMap />);

		expect(useFovListSpy).not.toHaveBeenCalled();
		expect(useSelectedDefectSpy).not.toHaveBeenCalled();
		expect(useResultNameSpy).toHaveBeenCalled();
		expect(useMapAreaInfoSpy).toHaveBeenCalled();
		expect(useAutoSelectHighestAbnormalityDefectSpy).toHaveBeenCalled();

		const integratedMapViewportProps =
			IntegratedMapViewportSpy.mock.calls[0]?.[0];
		expect(integratedMapViewportProps).toMatchObject({
			width: analysisMapAreaWidth,
			height: analysisMapAreaHeight,
			onChipFilterApplied: expect.any(Function),
		});
		expect(integratedMapViewportProps.onChipFilterApplied).toBe(
			DrawMFovHexSpy.mock.calls[0]?.[0].onAutoSelectDefect,
		);
		expect(integratedMapViewportProps.onChipFilterApplied).toBe(
			SFovSpy.mock.calls[0]?.[0].onAutoSelectDefect,
		);
		/** AnalysisMap.tsxで定義している glay色カラーコード */
		const GLAY_COLOR = 0x808080;
		expect(lastStageProps).toMatchObject({
			width: analysisMapAreaWidth,
			height: analysisMapAreaHeight,
			options: { backgroundColor: GLAY_COLOR },
		});
		expect(WaferMapSpy).toHaveBeenCalled();
		expect(SelectedChipSpy).toHaveBeenCalled();
		expect(InspectionAreaSpy).toHaveBeenCalled();
		expect(DrawMFovHexSpy).toHaveBeenCalled();
		expect(SFovSpy).toHaveBeenCalled();
		expect(PinSpy).toHaveBeenCalled();
		expect(MapScaleSpy).toHaveBeenCalled();
		expect(MapSliderSpy).toHaveBeenCalled();
		expect(screen.queryByTestId("analysis-viewer-map-color-map")).toBeNull();
		expect(screen.queryByText("SFovViewOpenModal")).toBeNull();
		expect(BorderToggleSpy).toHaveBeenCalled();
		expect(MapNotificationSpy).toHaveBeenCalled();

		expect(DefectEmphasisSpy).not.toHaveBeenCalled();
		expect(DefectSpy).not.toHaveBeenCalled();
		expect(
			MapViewToggleSpy.mock.calls.some(
				([props]) => props.title === "Show HeatMap",
			),
		).toBe(true);

		const expectedBottom = `${MapSlider.MAP_POSITION_BUTTON_BOTTOM}px`;
		const expectedRight = `${MapSlider.MAP_CONTROL_RIGHT_INSET}px`;
		const positionButtonProps = PositionButtonSpy.mock.calls[0]?.[0];
		expect(positionButtonProps).toMatchObject({
			bottom: expectedBottom,
			right: expectedRight,
		});

		expect(screen.queryByTestId("FactCheckIcon")).toBeNull();
		expect(screen.queryByTestId("ImageIcon")).toBeNull();
	});

	test("ColorMap is positioned inside the map above the slider and passes map pointer events through", () => {
		const onOpenColorMapSettings = vi.fn();
		setupHooks();
		renderIntegratedMap({
			showHeatMap: true,
			maxChipCount: 100,
			onOpenColorMapSettings,
		});

		const colorMapOverlay = screen.getByTestId("analysis-viewer-map-color-map");
		expect(colorMapOverlay.style.position).toBe("absolute");
		expect(colorMapOverlay.style.top).toBe(`${MapSlider.MAP_COLOR_MAP_TOP}px`);
		expect(colorMapOverlay.style.right).toBe(
			`${MapSlider.MAP_COLOR_MAP_RIGHT}px`,
		);
		expect(colorMapOverlay.style.left).toBe("");
		expect(colorMapOverlay.style.bottom).toBe(
			`${MapSlider.MAP_COLOR_MAP_BOTTOM}px`,
		);
		expect(colorMapOverlay.style.maxHeight).toBe(
			`${MapSlider.MAP_COLOR_MAP_MAX_HEIGHT}px`,
		);
		expect(colorMapOverlay.style.width).toBe(
			`${MapSlider.MAP_COLOR_MAP_WIDTH}px`,
		);
		expect(colorMapOverlay.style.maxWidth).toBe("calc(100% - 16px)");
		expect(colorMapOverlay.style.pointerEvents).toBe("none");
		expect(colorMapOverlay.style.overflow).toBe("hidden");
		expect(screen.getByText("Color Map")).toBeTruthy();

		const settingsButton = screen.getByRole("button", {
			name: "Color Map settings",
		});
		expect(settingsButton.closest("span")?.style.pointerEvents).toBe("auto");
		fireEvent.click(settingsButton);
		expect(onOpenColorMapSettings).toHaveBeenCalledOnce();
	});

	test("mFOVクリックはfilterを更新し、同じ検索callbackを共有する", () => {
		const setMapChipFilter = vi.fn();
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		const { selectHighestAbnormalityDefect } = setupHooks({
			enableDefect: false,
		});
		render(<AnalysisMap />);

		const drawProps = DrawMFovHexSpy.mock.calls[0]?.[0];
		const onMFovClick = drawProps.onMFovClick;
		expect(onMFovClick).toEqual(expect.any(Function));
		onMFovClick?.(new Point(3, 4), 12);
		expect(setMapChipFilter).toHaveBeenCalledWith({
			chipX: 3,
			chipY: 4,
			mFOVno: 12,
		});
		expect(drawProps.onAutoSelectDefect).toBe(selectHighestAbnormalityDefect);
		useSetMapChipFilterSpy.mockRestore();
	});

	test("hoverは件数を表示し、zero件を隠し、click検索を呼ばない", async () => {
		const pending: Array<{
			resolve: (counts: Array<{ defectClass: number; count: number }>) => void;
			reject: (error: Error) => void;
		}> = [];
		const getCountsSpy = vi
			.spyOn(defectClassCountsApi, "getDefectClassCounts")
			.mockImplementation(
				() =>
					new Promise((resolve, reject) => {
						pending.push({ resolve, reject });
					}),
			);
		const { selectHighestAbnormalityDefect } = setupHooks({
			resultName: "result-name",
		});
		render(<AnalysisMap />);
		const viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		const drawProps = DrawMFovHexSpy.mock.calls.at(-1)?.[0];
		const sfovProps = SFovSpy.mock.calls.at(-1)?.[0];

		expect(viewportProps?.onChipHover).toBe(drawProps?.onHoverRegionChange);
		expect(viewportProps?.onChipHover).toBe(sfovProps?.onHoverRegionChange);
		act(() => {
			viewportProps?.onChipHover?.({ chipX: 2, chipY: 3 }, { x: 120, y: 240 });
		});
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("取得中")).toBeNull();

		await act(async () => {
			pending[0].resolve([
				{ defectClass: 1, count: 0 },
				{ defectClass: 4, count: 2 },
			]);
		});
		expect(await screen.findByText(`${formatClassName(4)} 2`)).toBeTruthy();
		expect(lastPopperStyle?.pointerEvents).toBe("none");
		expect(screen.queryByText(`${formatClassName(1)} 0`)).toBeNull();
		act(() => {
			viewportProps?.onChipHover?.({ chipX: 2, chipY: 3 }, { x: 125, y: 245 });
		});
		expect(getCountsSpy).toHaveBeenCalledTimes(1);

		act(() => {
			viewportProps?.onChipHover?.({ chipX: 5, chipY: 6 }, { x: 180, y: 280 });
		});
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("取得中")).toBeNull();
		await act(async () => pending[1].resolve([]));
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("該当カテゴリなし")).toBeNull();

		act(() => {
			viewportProps?.onChipHover?.({ chipX: 7, chipY: 8 }, { x: 200, y: 300 });
		});
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("取得中")).toBeNull();
		await act(async () => pending[2].reject(new Error("network failure")));
		expect(await screen.findByText("取得失敗")).toBeTruthy();
		act(() => viewportProps?.onChipHover?.(null));
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(selectHighestAbnormalityDefect).not.toHaveBeenCalled();
		getCountsSpy.mockRestore();
	});

	test("auto-select完了前にカテゴリpopupを固定し、選択後に閉じる", async () => {
		const getCountsSpy = vi
			.spyOn(defectClassCountsApi, "getDefectClassCounts")
			.mockResolvedValue([{ defectClass: 4, count: 3 }]);
		const { selectHighestAbnormalityDefect, setCategoryDefectClass } =
			setupHooks({
				resultName: "result-name",
			});
		const pendingAutoSelect = new Promise<void>(() => {});
		selectHighestAbnormalityDefect
			.mockImplementationOnce(() => pendingAutoSelect)
			.mockResolvedValueOnce(undefined);
		render(<AnalysisMap />);
		let viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		const region = { chipX: 2, chipY: 3, mFOVno: 5, sFOVno: 6 };

		act(() => {
			void viewportProps?.onChipFilterApplied?.(region);
			expect(
				viewportProps?.onMapRegionClickStart?.("sFOV", region, {
					x: 120,
					y: 240,
				}),
			).toBe(true);
		});
		act(() => viewportProps?.onMapRegionSelected?.("sFOV", region));
		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("sFOV", region, {
					x: 120,
					y: 240,
				}),
			).toBe(false),
		);

		expect(selectHighestAbnormalityDefect).toHaveBeenCalledWith(region);
		expect(await screen.findByRole("button", { name: "CAT4 3" })).toBeTruthy();
		expect(lastPopperStyle?.pointerEvents).toBe("auto");
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "CAT4 3" }));

		expect(setCategoryDefectClass).toHaveBeenCalledWith(4);
		expect(selectHighestAbnormalityDefect).toHaveBeenNthCalledWith(
			2,
			region,
			4,
		);
		await waitFor(() =>
			expect(screen.queryByTestId("hover-popper")).toBeNull(),
		);
		getCountsSpy.mockRestore();
	});

	test("fixed category popupはoutside clickとEscapeで閉じる", async () => {
		const getCountsSpy = vi
			.spyOn(defectClassCountsApi, "getDefectClassCounts")
			.mockResolvedValue([]);
		setupHooks({
			resultName: "result-name",
		});
		render(<AnalysisMap />);
		let viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];

		const region = { chipX: 2, chipY: 3 };
		act(() =>
			viewportProps?.onMapRegionClickStart?.("chip", region, {
				x: 120,
				y: 240,
			}),
		);
		act(() => viewportProps?.onMapRegionSelected?.("chip", region));
		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			viewportProps?.onMapRegionClickStart?.("chip", region, {
				x: 120,
				y: 240,
			}),
		);
		expect(screen.getByTestId("hover-popper")).toBeTruthy();
		fireEvent.click(document.body);
		await waitFor(() =>
			expect(screen.queryByTestId("hover-popper")).toBeNull(),
		);

		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			viewportProps?.onMapRegionClickStart?.("chip", region, {
				x: 120,
				y: 240,
			}),
		);
		const user = userEvent.setup();
		await user.keyboard("{Escape}");
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		getCountsSpy.mockRestore();
	});

	test("same region toggles fixed popup and a different region only dismisses it", async () => {
		const getCountsSpy = vi
			.spyOn(defectClassCountsApi, "getDefectClassCounts")
			.mockResolvedValue([]);
		const { setCategoryDefectClass } = setupHooks({
			resultName: "result-name",
		});
		render(<AnalysisMap />);
		let viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		const chipRegion = { chipX: 2, chipY: 3 };
		const mfovRegion = { chipX: 2, chipY: 3, mFOVno: 5 };
		const position = { x: 120, y: 240 };
		setCategoryDefectClass(4);

		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("chip", chipRegion, position),
			).toBe(true),
		);
		act(() => viewportProps?.onMapRegionSelected?.("chip", chipRegion));
		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("chip", chipRegion, position),
			).toBe(false),
		);
		expect(screen.getByTestId("hover-popper")).toBeTruthy();
		expect(setCategoryDefectClass).not.toHaveBeenCalledWith(null);

		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("chip", chipRegion, position),
			).toBe(false),
		);
		expect(screen.queryByTestId("hover-popper")).toBeNull();

		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("chip", chipRegion, position),
			).toBe(false),
		);
		expect(screen.getByTestId("hover-popper")).toBeTruthy();

		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("mFOV", mfovRegion, position),
			).toBe(true),
		);
		expect(setCategoryDefectClass).toHaveBeenLastCalledWith(null);
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		act(() => viewportProps?.onMapRegionSelected?.("mFOV", mfovRegion));
		viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		act(() =>
			expect(
				viewportProps?.onMapRegionClickStart?.("mFOV", mfovRegion, position),
			).toBe(false),
		);
		expect(screen.getByTestId("hover-popper")).toBeTruthy();
		getCountsSpy.mockRestore();
	});

	test("Result変更時にカテゴリ条件を解除する", () => {
		const { setCategoryDefectClass } = setupHooks({
			resultName: "result-name",
		});
		const { rerender } = render(<AnalysisMap />);

		useResultNameSpy.mockReturnValue({
			resultName: "next-result-name",
			toolData: "",
			setResultName: vi.fn(),
		});
		rerender(<AnalysisMap />);

		expect(setCategoryDefectClass).toHaveBeenCalledWith(null);
	});

	test("enableDefectがtrueでDefectToggleが有効になる", () => {
		const { setIsDisplayedDefect } = setupHooks({
			enableDefect: true,
			enabledWaferColorMap: false,
			isDisplayedDefect: true,
		});
		render(<AnalysisMap />);

		expect(DefectEmphasisSpy).toHaveBeenCalledTimes(1);
		expect(DefectSpy).toHaveBeenCalledTimes(1);
		expect(MapViewToggleSpy).toHaveBeenCalledTimes(2);

		const defectToggleProps = MapViewToggleSpy.mock.calls.find(
			([props]) => props.title === "Defect",
		)?.[0];
		expect(defectToggleProps).toMatchObject({
			title: "Defect",
			isSelected: true,
			isDisabled: false,
			value: "Defect",
		});

		fireEvent.click(screen.getByRole("button", { name: "Defect" }));
		expect(setIsDisplayedDefect).toHaveBeenCalledWith(false);
	});

	test("HeatMap・Border・Defectを右上に同じ段で並べる", () => {
		setupHooks({ enableDefect: true });
		render(<AnalysisMap />);

		const toolbar = screen.getByTestId("map-toggle-toolbar");
		expect(getComputedStyle(toolbar).position).toBe("absolute");
		expect(getComputedStyle(toolbar).top).toBe("8px");
		expect(getComputedStyle(toolbar).bottom).toBe("");
		expect(getComputedStyle(toolbar).right).toBe("1%");
		expect(getComputedStyle(toolbar).display).toBe("flex");
		expect(getComputedStyle(toolbar).gap).toBe("2px");
		expect(
			Array.from(toolbar.children).map((child) => child.textContent),
		).toEqual(["MapViewToggle", "BorderToggle", "MapViewToggle"]);
		expect(BorderToggleSpy).toHaveBeenLastCalledWith({ inToolbar: true }, {});
	});

	test("enableDefectがtrueでカラーマップ有効時はトグルが無効", () => {
		setupHooks({
			enableDefect: true,
			enabledWaferColorMap: true,
			isDisplayedDefect: true,
		});
		render(<AnalysisMap />);

		expect(MapViewToggleSpy).toHaveBeenCalledTimes(2);
		const defectToggleProps = MapViewToggleSpy.mock.calls.find(
			([props]) => props.title === "Defect",
		)?.[0];
		expect(defectToggleProps).toMatchObject({
			title: "Defect",
			isSelected: true,
			isDisabled: false,
			value: "Defect",
		});
	});

	test("拡大中もONを保持し、Wafer Mapへ戻った時だけcountを描画する", () => {
		const counts = new Map<string, number>([["2,3", 12]]);
		const appliedSettings = { maxCount: 2500, presetId: "blue" as const };
		const onMaxChipCountReady = vi.fn();
		let isShowHeatMap = false;
		const onIsShowHeatMapChange = vi.fn((nextValue: boolean) => {
			isShowHeatMap = nextValue;
		});
		const map = (): JSX.Element =>
			createIntegratedMap({
				isShowHeatMap,
				showHeatMap: isShowHeatMap,
				onIsShowHeatMapChange,
				onMaxChipCountReady,
				colorMapSettings: appliedSettings,
			});
		setupHooks({
			enableDefect: true,
			enabledWaferColorMap: false,
			isDisplayedDefect: true,
			resultName: "result-name",
		});
		useChipHeatMapCountsSpy.mockReturnValue({
			status: "success",
			counts,
			isReady: true,
			maxChipCount: 12,
		});
		const { rerender } = render(map());
		expect(onMaxChipCountReady).toHaveBeenCalledWith("result-name", 12);

		const initialToggle = getMapViewToggleProps("Show HeatMap");
		act(() => initialToggle?.handleChangeToggleEvent({} as never, "HeatMap"));
		expect(onIsShowHeatMapChange).toHaveBeenLastCalledWith(true);
		rerender(map());

		expect(getMapViewToggleProps("Show HeatMap")?.isSelected).toBe(true);
		expect(useChipHeatMapCountsSpy).toHaveBeenLastCalledWith(true);
		expect(WaferMapSpy.mock.calls.slice(-1)[0]?.[0].heatMapCountMap).toBeNull();
		expect(DefectSpy.mock.calls.slice(-1)[0]?.[0].suppressGlyphs).toBe(false);

		useWaferMapInfoSpy.mockReturnValue({
			chipLineThickness: 0,
			enabledWaferColorMap: true,
		});
		rerender(map());
		expect(WaferMapSpy.mock.calls.slice(-1)[0]?.[0].heatMapCountMap).toBe(
			counts,
		);
		expect(WaferMapSpy.mock.calls.slice(-1)[0]?.[0].colorMapSettings).toEqual(
			appliedSettings,
		);
		expect(DefectSpy.mock.calls.slice(-1)[0]?.[0].suppressGlyphs).toBe(true);

		const selectedToggle = getMapViewToggleProps("Show HeatMap");
		act(() => selectedToggle?.handleChangeToggleEvent({} as never, "HeatMap"));
		rerender(map());
		expect(getMapViewToggleProps("Show HeatMap")?.isSelected).toBe(false);
		expect(WaferMapSpy.mock.calls.slice(-1)[0]?.[0].heatMapCountMap).toBeNull();
		expect(DefectSpy.mock.calls.slice(-1)[0]?.[0].suppressGlyphs).toBe(false);
	});

	test("API errorでHeatMap toggleをOFFに戻して欠陥glyphを維持する", async () => {
		const onIsShowHeatMapChange = vi.fn();
		setupHooks({
			enableDefect: true,
			enabledWaferColorMap: true,
			isDisplayedDefect: true,
			resultName: "result-name",
		});
		useChipHeatMapCountsSpy.mockReturnValue({
			status: "error",
			counts: new Map(),
			isReady: false,
			maxChipCount: null,
		});
		renderIntegratedMap({
			isShowHeatMap: true,
			showHeatMap: true,
			onIsShowHeatMapChange,
		});

		await waitFor(() => {
			expect(onIsShowHeatMapChange).toHaveBeenCalledWith(false);
		});
		expect(getMapViewToggleProps("Show HeatMap")?.isSelected).toBe(false);
		expect(WaferMapSpy.mock.calls.slice(-1)[0]?.[0].heatMapCountMap).toBeNull();
		expect(DefectSpy.mock.calls.slice(-1)[0]?.[0].suppressGlyphs).toBe(false);
	});

	test("AnalysisMapからTest RUNを起動できない", () => {
		setupHooks({ enableDefect: true, isDisplayedDefect: true });
		render(<AnalysisMap />);

		expect(screen.queryByText("sFOV View")).toBeNull();
		expect(screen.queryByText("Test Run")).toBeNull();
		expect(screen.getByText("WaferMap")).toBeTruthy();
	});
});
