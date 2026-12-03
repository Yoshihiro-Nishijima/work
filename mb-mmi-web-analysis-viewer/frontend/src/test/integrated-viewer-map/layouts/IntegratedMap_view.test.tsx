import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MAGNIFICATION_SLIDER_HEIGHT } from "~/components/elements/MagnificationSlider";
import * as config from "~/config";
import * as defectClassCountsApi from "~/features/defect-list/api/getDefectClassCounts";
import type { DefectRecord } from "~/features/defect-list/types";
import { formatClassName } from "~/features/defect-list/utils/defectFormatters";
import * as BorderToggle from "~/features/integrated-viewer-map/components/BorderToggle";
import * as Defect from "~/features/integrated-viewer-map/components/Defect";
import * as DefectEmphasis from "~/features/integrated-viewer-map/components/DefectEmphasis";
import * as DrawMFovHex from "~/features/integrated-viewer-map/components/DrawMFovHex";
import * as chipHeatMapCountsHook from "~/features/integrated-viewer-map/hooks/useChipHeatMapCounts";
import * as InspectionArea from "~/features/integrated-viewer-map/components/InspectionArea";
import * as IntegratedMapViewport from "~/features/integrated-viewer-map/components/IntegratedMapViewport";
import * as MapNotification from "~/features/integrated-viewer-map/components/MapNotification";
import * as MapScale from "~/features/integrated-viewer-map/components/MapScale";
import * as MapSlider from "~/features/integrated-viewer-map/components/MapSlider";
import * as MapViewToggle from "~/features/integrated-viewer-map/components/MapViewToggle";
import * as autoSelectHook from "~/features/integrated-viewer-map/hooks/useAutoSelectHighestAbnormalityDefect";
import * as Pin from "~/features/integrated-viewer-map/components/Pin";
import * as PositionButton from "~/features/integrated-viewer-map/components/PositionButton";
import * as SFov from "~/features/integrated-viewer-map/components/SFov";
import * as SFovViewOpenModal from "~/features/integrated-viewer-map/components/SFovViewOpenModal";
import * as SelectedChip from "~/features/integrated-viewer-map/components/SelectedChip";
import * as WaferMap from "~/features/integrated-viewer-map/components/WaferMap";
import * as useContextMenuDisplay from "~/features/integrated-viewer-map/hooks/useContextMenuDisplay";
import * as useDisplayedDefect from "~/features/integrated-viewer-map/hooks/useDisplayedDefect";
import * as useMapAreaInfo from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useDefectHook from "~/features/defect-list/hooks/useDefect";
import {
	IntegratedMap as IntegratedMapComponent,
	type IntegratedMapProps,
} from "~/features/integrated-viewer-map/layouts/IntegratedMap";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

vi.mock("@mui/icons-material/FactCheck", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "FactCheckIcon",
		}),
}));

vi.mock("@mui/icons-material/Image", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ImageIcon",
		}),
}));

const getTestRunURLSpy = vi.spyOn(config, "getTestRunURL");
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
	IntegratedMapViewport,
	"IntegratedMapViewport",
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

let lastMapViewToggleProps: Record<string, unknown> | undefined;
let lastStageProps: Record<string, unknown> | undefined;
const MapViewToggleSpy = vi.spyOn(MapViewToggle, "MapViewToggle");
MapViewToggleSpy.mockImplementation((props) => {
	lastMapViewToggleProps = props as unknown as Record<string, unknown>;
	return <div>MapViewToggle</div>;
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

const SFovViewOpenModalSpy = vi.spyOn(SFovViewOpenModal, "SFovViewOpenModal");
SFovViewOpenModalSpy.mockReturnValue(<div>SFovViewOpenModal</div>);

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

const useWaferMapInfoSpy = vi.spyOn(useMapInfo, "useWaferMapInfo");
const useDisplayedDefectSpy = vi.spyOn(
	useDisplayedDefect,
	"useDisplayedDefect",
);
const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
const useContextMenuDisplaySpy = vi.spyOn(
	useContextMenuDisplay,
	"useContextMenuDisplay",
);
const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const useMapAreaInfoSpy = vi.spyOn(useMapAreaInfo, "useMapAreaInfo");
const useChipHeatMapCountsSpy = vi.spyOn(
	chipHeatMapCountsHook,
	"useChipHeatMapCounts",
);
const useAutoSelectHighestAbnormalityDefectSpy = vi.spyOn(
	autoSelectHook,
	"useAutoSelectHighestAbnormalityDefect",
);
const useSetMapChipFilterSpy = vi.spyOn(
	useDefectHook,
	"useSetMapChipFilter",
);
const useSetCategoryDefectClassSpy = vi.spyOn(
	useDefectHook,
	"useSetCategoryDefectClass",
);

const defaultContextMenuPoint = new Point(10, 20);

const defaultIntegratedMapProps: IntegratedMapProps = {
	isShowHeatMap: false,
	showHeatMap: false,
	onIsShowHeatMapChange: vi.fn(),
	onMaxChipCountReady: vi.fn(),
	colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
	mapAreaHeight: 800,
};

let integratedMapAreaHeightForTest = 800;
const IntegratedMap = (
	props: Partial<IntegratedMapProps> = {},
): JSX.Element => (
	<IntegratedMapComponent
		{...defaultIntegratedMapProps}
		mapAreaHeight={integratedMapAreaHeightForTest}
		{...props}
	/>
);

const createIntegratedMap = (
	props: Partial<IntegratedMapProps> = {},
): JSX.Element => <IntegratedMap {...props} />;

const renderIntegratedMap = (props: Partial<IntegratedMapProps> = {}) =>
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
	isContextMenuDisplay?: boolean;
	selectedFov?: Fov | undefined;
	selectedDefect?: DefectRecord | undefined;
	integratedMapAreaWidth?: number;
	integratedMapAreaHeight?: number;
	resultName?: string;
	contextMenuPoint?: Point;
}) => {
	const enableDefect = overrides?.enableDefect ?? false;
	const enabledWaferColorMap = overrides?.enabledWaferColorMap ?? false;
	const isDisplayedDefect = overrides?.isDisplayedDefect ?? false;
	const isContextMenuDisplay = overrides?.isContextMenuDisplay ?? false;
	const selectedFov = overrides?.selectedFov ?? defaultSelectedFov;
	const selectedDefect = overrides?.selectedDefect ?? defaultSelectedDefect;
	const integratedMapAreaWidth = overrides?.integratedMapAreaWidth ?? 200;
	const integratedMapAreaHeight = overrides?.integratedMapAreaHeight ?? 300;
	integratedMapAreaHeightForTest = integratedMapAreaHeight;
	const resultName = overrides?.resultName ?? "";
	const contextMenuPoint =
		overrides?.contextMenuPoint ?? defaultContextMenuPoint;

	const setIsDisplayedDefect = vi.fn();
	const setIsContextMenuDisplay = vi.fn();
	const setContextMenuPoint = vi.fn();
	const setCategoryDefectClass = vi.fn();
	const updateSFovViewModalOpen = vi.fn();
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
	useContextMenuDisplaySpy.mockReturnValue({
		isContextMenuDisplay,
		setIsContextMenuDisplay,
		contextMenuPoint,
		setContextMenuPoint,
	});
	useFovListSpy.mockReturnValue({
		total: 0,
		fovList: [],
		pagination: {
			pageSize: 0,
			page: 0,
		},
		selectedFov,
		selectedFovListForTraining: [],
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
	useSFovViewModalSpy.mockReturnValue({
		isSFovViewModalOpen: false,
		updateSFovViewModalOpen,
	});
	useMapAreaInfoSpy.mockReturnValue({
		integratedMapAreaWidth,
		integratedMapAreaHeight,
	});
	getTestRunURLSpy.mockReturnValue("https://example.test");

	lastMapViewToggleProps = undefined;
	lastStageProps = undefined;

	return {
		setIsDisplayedDefect,
		setIsContextMenuDisplay,
		updateSFovViewModalOpen,
		integratedMapAreaWidth,
		integratedMapAreaHeight,
		resultName,
		selectHighestAbnormalityDefect,
		setCategoryDefectClass,
	};
};

describe("IntegratedMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("enableDefectがfalseの場合の描画", () => {
		const { integratedMapAreaWidth, integratedMapAreaHeight } = setupHooks({
			enableDefect: false,
			isContextMenuDisplay: false,
		});
		render(<IntegratedMap />);

		expect(useContextMenuDisplaySpy).toHaveBeenCalled();
		expect(useFovListSpy).toHaveBeenCalled();
		expect(useSelectedDefectSpy).toHaveBeenCalled();
		expect(useResultNameSpy).toHaveBeenCalled();
		expect(useSFovViewModalSpy).toHaveBeenCalled();
		expect(useMapAreaInfoSpy).toHaveBeenCalled();
		expect(useAutoSelectHighestAbnormalityDefectSpy).toHaveBeenCalled();

		const integratedMapViewportProps =
			IntegratedMapViewportSpy.mock.calls[0]?.[0];
		expect(integratedMapViewportProps).toMatchObject({
			width: integratedMapAreaWidth,
			height: integratedMapAreaHeight,
			onChipFilterApplied: expect.any(Function),
		});
		expect(integratedMapViewportProps.onChipFilterApplied).toBe(
			DrawMFovHexSpy.mock.calls[0]?.[0].onAutoSelectDefect,
		);
		expect(integratedMapViewportProps.onChipFilterApplied).toBe(
			SFovSpy.mock.calls[0]?.[0].onAutoSelectDefect,
		);
		/** IntegratedMap.tsxで定義している glay色カラーコード */
		const GLAY_COLOR = 0x808080;
		expect(lastStageProps).toMatchObject({
			width: integratedMapAreaWidth,
			height: integratedMapAreaHeight,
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
		expect(SFovViewOpenModalSpy).toHaveBeenCalled();
		expect(BorderToggleSpy).toHaveBeenCalled();
		expect(MapNotificationSpy).toHaveBeenCalled();

		expect(DefectEmphasisSpy).not.toHaveBeenCalled();
		expect(DefectSpy).not.toHaveBeenCalled();
		expect(
			MapViewToggleSpy.mock.calls.some(
				([props]) => props.title === "Show HeatMap",
			),
		).toBe(true);

		const expectedBottom = `${MapSlider.SCALE_SLIDER_BOTTOM_HEIGHT + MAGNIFICATION_SLIDER_HEIGHT + 10}px`;
		const expectedRight = `${MapSlider.SCALE_SLIDER_RIGHT_WIDTH}px`;
		const positionButtonProps = PositionButtonSpy.mock.calls[0]?.[0];
		expect(positionButtonProps).toMatchObject({
			bottom: expectedBottom,
			right: expectedRight,
		});

		expect(screen.queryByTestId("FactCheckIcon")).not.toBeNull();
		expect(screen.queryByTestId("ImageIcon")).not.toBeNull();
	});

	test("mFOVクリックはfilterを更新し、同じ検索callbackを共有する", () => {
		const setMapChipFilter = vi.fn();
		useSetMapChipFilterSpy.mockReturnValue(setMapChipFilter);
		const { selectHighestAbnormalityDefect } = setupHooks({ enableDefect: false });
		render(<IntegratedMap />);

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
		const { selectHighestAbnormalityDefect, setCategoryDefectClass } = setupHooks({
			resultName: "result-name",
		});
		render(<IntegratedMap />);
		const viewportProps = IntegratedMapViewportSpy.mock.calls.at(-1)?.[0];
		const drawProps = DrawMFovHexSpy.mock.calls.at(-1)?.[0];
		const sfovProps = SFovSpy.mock.calls.at(-1)?.[0];

		expect(viewportProps?.onChipHover).toBe(drawProps?.onHoverRegionChange);
		expect(viewportProps?.onChipHover).toBe(sfovProps?.onHoverRegionChange);
		act(() => {
			viewportProps?.onChipHover?.(
				{ chipX: 2, chipY: 3 },
				{ x: 120, y: 240 },
			);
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
			viewportProps?.onChipHover?.(
				{ chipX: 2, chipY: 3 },
				{ x: 125, y: 245 },
			);
		});
		expect(getCountsSpy).toHaveBeenCalledTimes(1);

		act(() => {
			viewportProps?.onChipHover?.(
				{ chipX: 5, chipY: 6 },
				{ x: 180, y: 280 },
			);
		});
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("取得中")).toBeNull();
		await act(async () => pending[1].resolve([]));
		expect(screen.queryByTestId("hover-popper")).toBeNull();
		expect(screen.queryByText("該当カテゴリなし")).toBeNull();

		act(() => {
			viewportProps?.onChipHover?.(
				{ chipX: 7, chipY: 8 },
				{ x: 200, y: 300 },
			);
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
		render(<IntegratedMap />);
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
		expect(selectHighestAbnormalityDefect).toHaveBeenNthCalledWith(2, region, 4);
		await waitFor(() => expect(screen.queryByTestId("hover-popper")).toBeNull());
		getCountsSpy.mockRestore();
	});

	test("fixed category popupはoutside clickとEscapeで閉じる", async () => {
		const getCountsSpy = vi
			.spyOn(defectClassCountsApi, "getDefectClassCounts")
			.mockResolvedValue([]);
		const { setCategoryDefectClass } = setupHooks({
			resultName: "result-name",
		});
		render(<IntegratedMap />);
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
		render(<IntegratedMap />);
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
		const { setCategoryDefectClass } = setupHooks({ resultName: "result-name" });
		const { rerender } = render(<IntegratedMap />);

		useResultNameSpy.mockReturnValue({
			resultName: "next-result-name",
			toolData: "",
			setResultName: vi.fn(),
		});
		rerender(<IntegratedMap />);

		expect(setCategoryDefectClass).toHaveBeenCalledWith(null);
	});

	test("enableDefectがtrueでDefectToggleが有効になる", () => {
		const { setIsDisplayedDefect } = setupHooks({
			enableDefect: true,
			enabledWaferColorMap: false,
			isDisplayedDefect: true,
		});
		render(<IntegratedMap />);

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

		const handleChangeToggleEvent =
			defectToggleProps?.handleChangeToggleEvent;
		handleChangeToggleEvent?.({} as never, "Defect");
		expect(setIsDisplayedDefect).toHaveBeenCalledWith(false);
	});

	test("HeatMap・Border・Defectを右上に同じ段で並べる", () => {
		setupHooks({ enableDefect: true });
		render(<IntegratedMap />);

		const toolbar = screen.getByTestId("map-toggle-toolbar");
		expect(getComputedStyle(toolbar).position).toBe("absolute");
		expect(getComputedStyle(toolbar).top).toBe("8px");
		expect(getComputedStyle(toolbar).bottom).toBe("");
		expect(getComputedStyle(toolbar).right).toBe("1%");
		expect(getComputedStyle(toolbar).display).toBe("flex");
		expect(getComputedStyle(toolbar).gap).toBe("2px");
		expect(Array.from(toolbar.children).map((child) => child.textContent)).toEqual([
			"MapViewToggle",
			"BorderToggle",
			"MapViewToggle",
		]);
		expect(BorderToggleSpy).toHaveBeenLastCalledWith({ inToolbar: true }, {});
	});

	test("enableDefectがtrueでカラーマップ有効時はトグルが無効", () => {
		setupHooks({
			enableDefect: true,
			enabledWaferColorMap: true,
			isDisplayedDefect: true,
		});
		render(<IntegratedMap />);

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
		expect(
			WaferMapSpy.mock.calls.slice(-1)[0]?.[0].colorMapSettings,
		).toEqual(appliedSettings);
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

	test("Test RunはselectedFovを優先する", async () => {
		const { setIsContextMenuDisplay, resultName } = setupHooks({
			isContextMenuDisplay: true,
			selectedFov: createFov({ mfovno: 1, sfovno: 2 }),
			selectedDefect: createDefectRecord({ mFOVno: 3, sFOVno: 4 }),
			resultName: "result-001",
		});
		const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
		render(<IntegratedMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("Test Run"));

		expect(getTestRunURLSpy).toHaveBeenCalledWith(resultName, 1, 2);
		expect(openSpy).toHaveBeenCalledWith("https://example.test", "Test Run");
		expect(setIsContextMenuDisplay).toHaveBeenCalledWith(false);
	});

	test("Test RunはselectedDefectを参照する", async () => {
		const { setIsContextMenuDisplay, resultName } = setupHooks({
			isContextMenuDisplay: true,
			selectedFov: createFov({ mfovno: 0, sfovno: 0 }),
			selectedDefect: createDefectRecord({ mFOVno: 5, sFOVno: 6 }),
			resultName: "result-002",
		});
		const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
		render(<IntegratedMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("Test Run"));

		expect(getTestRunURLSpy).toHaveBeenCalledWith(resultName, 5, 6);
		expect(openSpy).toHaveBeenCalledWith("https://example.test", "Test Run");
		expect(setIsContextMenuDisplay).toHaveBeenCalledWith(false);
	});

	test("Test Runは対象がない場合に何もしない", async () => {
		const { setIsContextMenuDisplay } = setupHooks({
			isContextMenuDisplay: true,
			selectedFov: createFov({ mfovno: 0, sfovno: 0 }),
			selectedDefect: createDefectRecord({ mFOVno: 0, sFOVno: 0 }),
		});
		const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
		render(<IntegratedMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("Test Run"));

		expect(getTestRunURLSpy).not.toHaveBeenCalled();
		expect(openSpy).not.toHaveBeenCalled();
		expect(setIsContextMenuDisplay).not.toHaveBeenCalled();
	});

	test("sFOV Viewはモーダルを開く", async () => {
		const { setIsContextMenuDisplay, updateSFovViewModalOpen } = setupHooks({
			isContextMenuDisplay: true,
		});
		render(<IntegratedMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("sFOV View"));

		expect(updateSFovViewModalOpen).toHaveBeenCalledWith(true);
		expect(setIsContextMenuDisplay).toHaveBeenCalledWith(false);
	});
});
