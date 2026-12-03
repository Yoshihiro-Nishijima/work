import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { MAGNIFICATION_SLIDER_HEIGHT } from "~/components/elements/MagnificationSlider";
import * as BorderToggle from "~/features/integrated-viewer-map/components/BorderToggle";
import * as DrawMFovHex from "~/features/integrated-viewer-map/components/DrawMFovHex";
import * as InspectionArea from "~/features/integrated-viewer-map/components/InspectionArea";
import * as IntegratedMapViewport from "~/features/integrated-viewer-map/components/IntegratedMapViewport";
import * as MapScale from "~/features/integrated-viewer-map/components/MapScale";
import * as MapSlider from "~/features/integrated-viewer-map/components/MapSlider";
import * as PositionButton from "~/features/integrated-viewer-map/components/PositionButton";
import * as SelectedChip from "~/features/integrated-viewer-map/components/SelectedChip";
import * as WaferMap from "~/features/integrated-viewer-map/components/WaferMap";
import * as useContextMenuDisplay from "~/features/integrated-viewer-map/hooks/useContextMenuDisplay";
import * as useMapAreaInfo from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import {
	MAP_MAX_SCALE,
	TRAINING_MODE_MAP_MIN_SCALE,
} from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { TRAINING_MODE_MAP_MIN_OPERATION_SCALE } from "~/features/integrated-viewer-map/hooks/useMapSliderInfo";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import type { SFovThumbnailDrawInfo } from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as RectSelection from "~/features/training-mode/components/RectSelection";
import * as TrainingModeMenu from "~/features/training-mode/components/TrainingModeMenu";
import * as TrainingModeSFov from "~/features/training-mode/components/TrainingModeSFov";
import * as useAdjacentSFovThumbnailDrawInfoList from "~/features/training-mode/hooks/useAdjacentSFovThumbnailDrawInfoList";
import * as useMapContextMenuSFov from "~/features/training-mode/hooks/useMapContextMenuSFov";
import * as useRectSelecting from "~/features/training-mode/hooks/useRectSelecting";
import { TrainingModeMap } from "~/features/training-mode/layouts/TrainingModeMap";

vi.mock("@mui/icons-material/Image", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ImageIcon",
		}),
}));

vi.mock("@mui/icons-material/Remove", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "RemoveIcon",
		}),
}));

let lastStageProps: Record<string, unknown> | undefined;
let lastAllotmentProps: Record<string, unknown> | undefined;
let lastAllotmentPaneProps: Record<string, unknown>[] = [];
let menuItemPropsList: Record<string, unknown>[] = [];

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
		MenuItem: (props: {
			children?: React.ReactNode;
			onClick?: () => void;
			disabled?: boolean;
		}) => {
			menuItemPropsList.push(props as Record<string, unknown>);
			return (
				<button
					type="button"
					onClick={props.onClick}
					disabled={props.disabled}
					data-testid="menu-item"
				>
					{props.children}
				</button>
			);
		},
		ListItemIcon: ({ children }: { children?: React.ReactNode }) => (
			<div>{children}</div>
		),
		ListItemText: ({ children }: { children?: React.ReactNode }) => (
			<span>{children}</span>
		),
	};
});

vi.mock("allotment", () => {
	const React = require("react");
	const Allotment = ({
		children,
		...props
	}: {
		children?: React.ReactNode;
	}) => {
		lastAllotmentProps = props as Record<string, unknown>;
		return <div>{children}</div>;
	};
	Allotment.Pane = React.forwardRef(
		(
			{
				children,
				...props
			}: {
				children?: React.ReactNode;
			},
			ref: React.Ref<HTMLDivElement>,
		) => {
			lastAllotmentPaneProps.push(props as Record<string, unknown>);
			return <div ref={ref}>{children}</div>;
		},
	);
	return { Allotment };
});

const BorderToggleSpy = vi.spyOn(BorderToggle, "BorderToggle");
BorderToggleSpy.mockReturnValue(<div>BorderToggle</div>);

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

const MapScaleSpy = vi.spyOn(MapScale, "MapScale");
MapScaleSpy.mockReturnValue(<div>MapScale</div>);

const MapSliderSpy = vi.spyOn(MapSlider, "MapSlider");
MapSliderSpy.mockReturnValue(<div>MapSlider</div>);

const PositionButtonSpy = vi.spyOn(PositionButton, "PositionButton");
PositionButtonSpy.mockReturnValue(<div>PositionButton</div>);

const SelectedChipSpy = vi.spyOn(SelectedChip, "SelectedChip");
SelectedChipSpy.mockReturnValue(<div>SelectedChip</div>);

const WaferMapSpy = vi.spyOn(WaferMap, "WaferMap");
WaferMapSpy.mockReturnValue(<div>WaferMap</div>);

const RectSelectionSpy = vi.spyOn(RectSelection, "RectSelection");
RectSelectionSpy.mockReturnValue(<div>RectSelection</div>);

const TrainingModeMenuSpy = vi.spyOn(TrainingModeMenu, "TrainingModeMenu");
TrainingModeMenuSpy.mockReturnValue(<div>TrainingModeMenu</div>);

const TrainingModeSFovSpy = vi.spyOn(TrainingModeSFov, "TrainingModeSFov");
TrainingModeSFovSpy.mockReturnValue(<div>TrainingModeSFov</div>);

const useContextMenuDisplaySpy = vi.spyOn(
	useContextMenuDisplay,
	"useContextMenuDisplay",
);
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const useMapAreaInfoSpy = vi.spyOn(useMapAreaInfo, "useMapAreaInfo");
const useMapContextMenuSFovSpy = vi.spyOn(
	useMapContextMenuSFov,
	"useMapContextMenuSFov",
);
const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);
const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
const useAdjacentSFovThumbnailDrawInfoListSpy = vi.spyOn(
	useAdjacentSFovThumbnailDrawInfoList,
	"useAdjacentSFovThumbnailDrawInfoList",
);
const useRectSelectingSpy = vi.spyOn(useRectSelecting, "useRectSelecting");

const defaultContextMenuPoint = new Point(10, 20);
const defaultMapContextMenuSFov: SFovThumbnailDrawInfo = {
	imageid: 1,
	indexX: 0,
	indexY: 0,
	mfovno: 0,
	sfovno: 0,
	mfovImagePoints: new Point(),
	imageUrl: "",
	spriteSheetUrl: "",
	isSelected: false,
	width: 0,
	height: 0,
};

const createSFovThumbnailDrawInfo = (
	overrides?: Partial<SFovThumbnailDrawInfo>,
): SFovThumbnailDrawInfo => ({
	imageid: 0,
	indexX: 0,
	indexY: 0,
	mfovno: 0,
	sfovno: 0,
	mfovImagePoints: new Point(),
	imageUrl: "",
	spriteSheetUrl: "",
	isSelected: false,
	width: 0,
	height: 0,
	...overrides,
});

const setupHooks = (overrides?: {
	isContextMenuDisplay?: boolean;
	contextMenuPoint?: Point;
	integratedMapAreaWidth?: number;
	integratedMapAreaHeight?: number;
	mapContextMenuSFov?: SFovThumbnailDrawInfo;
	selectedMFovImageListForTraining?: SFovThumbnailDrawInfo[];
	rectSelectingPointStart?: Point;
	rectSelectingPointEnd?: Point;
}) => {
	const isContextMenuDisplay = overrides?.isContextMenuDisplay ?? false;
	const contextMenuPoint =
		overrides?.contextMenuPoint ?? defaultContextMenuPoint;
	const integratedMapAreaWidth = overrides?.integratedMapAreaWidth ?? 200;
	const integratedMapAreaHeight = overrides?.integratedMapAreaHeight ?? 200;
	const mapContextMenuSFov = Object.prototype.hasOwnProperty.call(
		overrides ?? {},
		"mapContextMenuSFov",
	)
		? overrides?.mapContextMenuSFov
		: defaultMapContextMenuSFov;
	const selectedMFovImageListForTraining =
		overrides?.selectedMFovImageListForTraining ?? [];
	const rectSelectingPointStart = overrides?.rectSelectingPointStart;
	const rectSelectingPointEnd = overrides?.rectSelectingPointEnd;

	const setIsContextMenuDisplay = vi.fn();
	const setContextMenuPoint = vi.fn();
	const updateSFovViewModalOpen = vi.fn();
	const remove = vi.fn();
	const onMouseMoveCapture = vi.fn();
	const onMouseUpCapture = vi.fn();
	const getAdjacentSFovThumbnailDrawInfoList = vi.fn();

	useContextMenuDisplaySpy.mockReturnValue({
		isContextMenuDisplay,
		setIsContextMenuDisplay,
		contextMenuPoint,
		setContextMenuPoint,
	});
	useSFovViewModalSpy.mockReturnValue({
		isSFovViewModalOpen: false,
		updateSFovViewModalOpen,
	});
	useMapAreaInfoSpy.mockReturnValue({
		integratedMapAreaWidth,
		integratedMapAreaHeight,
	});
	useMapContextMenuSFovSpy.mockReturnValue({
		mapContextMenuSFov,
		setMapContextMenuSFov: vi.fn(),
	});
	useSFovThumbnailDrawInfoSpy.mockReturnValue({
		sFovThumbnailDrawInfos: [],
		getSelectedSFovDrawInfo: vi.fn(),
		getSelectedSFovDrawInfoList: vi.fn(),
		selectedMFovImageListForTraining,
	});
	useSelectedSFovImageIdListSpy.mockReturnValue({
		add: vi.fn(),
		addById: vi.fn(),
		addAll: vi.fn(),
		remove,
		removeAll: vi.fn(),
		toggle: vi.fn(),
	});
	useAdjacentSFovThumbnailDrawInfoListSpy.mockReturnValue({
		getAdjacentSFovThumbnailDrawInfoList,
	});
	useRectSelectingSpy.mockReturnValue({
		isRectSelecting: false,
		onMouseMoveCapture,
		onMouseUpCapture,
		rectSelectingPointStart,
		rectSelectingPointEnd,
	});

	lastStageProps = undefined;
	lastAllotmentProps = undefined;
	lastAllotmentPaneProps = [];
	menuItemPropsList = [];

	return {
		setIsContextMenuDisplay,
		updateSFovViewModalOpen,
		remove,
		onMouseMoveCapture,
		onMouseUpCapture,
		getAdjacentSFovThumbnailDrawInfoList,
		integratedMapAreaWidth,
		integratedMapAreaHeight,
		mapContextMenuSFov,
		selectedMFovImageListForTraining,
	};
};

describe("TrainingModeMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("基本描画と引数の検証", () => {
		const { integratedMapAreaWidth, integratedMapAreaHeight } = setupHooks({
			isContextMenuDisplay: false,
		});
		render(<TrainingModeMap />);

		expect(useContextMenuDisplaySpy).toHaveBeenCalled();
		expect(useSFovViewModalSpy).toHaveBeenCalled();
		expect(useMapAreaInfoSpy).toHaveBeenCalled();
		expect(useMapContextMenuSFovSpy).toHaveBeenCalled();
		expect(useSFovThumbnailDrawInfoSpy).toHaveBeenCalled();
		expect(useSelectedSFovImageIdListSpy).toHaveBeenCalled();
		expect(useAdjacentSFovThumbnailDrawInfoListSpy).toHaveBeenCalled();
		expect(useRectSelectingSpy).toHaveBeenCalled();

		expect(TrainingModeMenuSpy).toHaveBeenCalledTimes(1);
		expect(MapScaleSpy).toHaveBeenCalledTimes(1);
		const mapSliderProps = MapSliderSpy.mock.calls[0]?.[0];
		expect(mapSliderProps).toMatchObject({
			minScale: TRAINING_MODE_MAP_MIN_OPERATION_SCALE,
		});
		expect(BorderToggleSpy).toHaveBeenCalledTimes(1);

		const expectedBottom = `${MapSlider.SCALE_SLIDER_BOTTOM_HEIGHT + MAGNIFICATION_SLIDER_HEIGHT + 10}px`;
		const expectedRight = `${MapSlider.SCALE_SLIDER_RIGHT_WIDTH}px`;
		const positionButtonProps = PositionButtonSpy.mock.calls[0]?.[0];
		expect(positionButtonProps).toMatchObject({
			bottom: expectedBottom,
			right: expectedRight,
			disabled: true,
		});

		expect(lastAllotmentProps).toMatchObject({
			minSize: 100,
			defaultSizes: [300, integratedMapAreaWidth - 300],
		});
		expect(lastAllotmentPaneProps).toHaveLength(2);
		expect(lastAllotmentPaneProps[0]).toMatchObject({
			preferredSize: 300,
		});

		const integratedMapViewportProps =
			IntegratedMapViewportSpy.mock.calls[0]?.[0];
		expect(integratedMapViewportProps).toMatchObject({
			width: integratedMapAreaWidth,
			height: integratedMapAreaHeight,
			minScale: TRAINING_MODE_MAP_MIN_SCALE,
			maxScale: MAP_MAX_SCALE,
		});
		expect(WaferMapSpy).toHaveBeenCalledTimes(1);
		expect(SelectedChipSpy).toHaveBeenCalledTimes(1);
		expect(InspectionAreaSpy).toHaveBeenCalledTimes(1);
		expect(DrawMFovHexSpy).toHaveBeenCalledTimes(1);
		const drawMfovHexProps = DrawMFovHexSpy.mock.calls[0]?.[0];
		expect(drawMfovHexProps).toMatchObject({
			highlightSelectedMFov: true,
		});
		expect(drawMfovHexProps.onMFovClick).toBeUndefined();
		expect(TrainingModeSFovSpy).toHaveBeenCalledTimes(1);
		expect(RectSelectionSpy).not.toHaveBeenCalled();

		/** TrainingModeMap.tsxで定義している glay色カラーコード */
		const GLAY_COLOR = 0x808080;
		expect(lastStageProps).toMatchObject({
			width: integratedMapAreaWidth,
			height: integratedMapAreaHeight,
			options: { backgroundColor: GLAY_COLOR },
		});
		expect(screen.queryByTestId("RemoveIcon")).not.toBeNull();
		expect(screen.queryByTestId("ImageIcon")).not.toBeNull();
	});

	test("矩形選択中はRectSelectionを表示", () => {
		const start = new Point(1, 2);
		const end = new Point(3, 4);
		setupHooks({
			rectSelectingPointStart: start,
			rectSelectingPointEnd: end,
		});
		render(<TrainingModeMap />);

		const rectSelectionProps = RectSelectionSpy.mock.calls[0]?.[0];
		expect(rectSelectionProps).toMatchObject({ start, end });
	});

	test("StageイベントでRectSelectingのハンドラーを呼ぶ", () => {
		const { onMouseMoveCapture, onMouseUpCapture } = setupHooks();
		render(<TrainingModeMap />);
		const nativeEvent = { type: "mousemove" } as unknown as MouseEvent;

		const handleMouseMove = lastStageProps?.onMouseMoveCapture as
			| ((event: { nativeEvent: MouseEvent }) => void)
			| undefined;
		handleMouseMove?.({ nativeEvent });
		expect(onMouseMoveCapture).toHaveBeenCalledWith(nativeEvent, 0);

		const handleMouseUp = lastStageProps?.onMouseUpCapture as
			| ((event: { nativeEvent: MouseEvent }) => void)
			| undefined;
		handleMouseUp?.({ nativeEvent });
		expect(onMouseUpCapture).toHaveBeenCalledWith(nativeEvent);
	});

	test("Removeは選択中のsFovを削除する", async () => {
		const selected = createSFovThumbnailDrawInfo({ imageid: 10 });
		const {
			setIsContextMenuDisplay,
			remove,
			getAdjacentSFovThumbnailDrawInfoList,
		} = setupHooks({
			isContextMenuDisplay: true,
			mapContextMenuSFov: selected,
			selectedMFovImageListForTraining: [selected],
		});
		getAdjacentSFovThumbnailDrawInfoList.mockReturnValue([
			createSFovThumbnailDrawInfo({ imageid: 1 }),
			createSFovThumbnailDrawInfo({ imageid: 2 }),
		]);
		render(<TrainingModeMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("Remove"));

		expect(getAdjacentSFovThumbnailDrawInfoList).toHaveBeenCalledWith(
			selected,
			[selected],
		);
		expect(remove).toHaveBeenCalledWith([1, 2]);
		expect(setIsContextMenuDisplay).toHaveBeenCalledWith(false);
	});

	test("Removeは非選択時に無効", async () => {
		const selected = createSFovThumbnailDrawInfo({ imageid: 10 });
		const { remove, setIsContextMenuDisplay } = setupHooks({
			isContextMenuDisplay: true,
			mapContextMenuSFov: selected,
			selectedMFovImageListForTraining: [],
		});
		render(<TrainingModeMap />);
		const removeButton = screen.getByText("Remove").closest("button");
		expect(removeButton?.hasAttribute("disabled")).toBe(true);
		expect(remove).not.toHaveBeenCalled();
		expect(setIsContextMenuDisplay).not.toHaveBeenCalled();
	});

	test("RemoveはmapContextMenuSFov未設定時に何もしない", () => {
		const { remove, setIsContextMenuDisplay } = setupHooks({
			isContextMenuDisplay: true,
			mapContextMenuSFov: undefined,
		});
		render(<TrainingModeMap />);
		const removeMenuItemProps = menuItemPropsList[0] as
			| { onClick?: () => void }
			| undefined;
		removeMenuItemProps?.onClick?.();
		expect(remove).not.toHaveBeenCalled();
		expect(setIsContextMenuDisplay).not.toHaveBeenCalled();
	});

	test("sFOV Viewでモーダルを開く", async () => {
		const { setIsContextMenuDisplay, updateSFovViewModalOpen } = setupHooks({
			isContextMenuDisplay: true,
		});
		render(<TrainingModeMap />);
		const user = userEvent.setup();

		await user.click(screen.getByText("sFOV View"));

		expect(updateSFovViewModalOpen).toHaveBeenCalledWith(true);
		expect(setIsContextMenuDisplay).toHaveBeenCalledWith(false);
	});
});
