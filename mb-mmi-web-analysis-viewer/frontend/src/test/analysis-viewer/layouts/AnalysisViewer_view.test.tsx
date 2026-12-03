import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { ANALYSIS_VIEWER_PATH } from "~/config";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// インターフェースを先に定義
interface BoxProps extends Record<string, unknown> {
	children?: React.ReactNode;
	sx?: Record<string, unknown>;
}

const namespace = "IntegratedViewer_view.test";
// MUI Box をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const boxHandle = defineComponentCapture<BoxProps>("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "Box";
		},
		namespace: "IntegratedViewer_view.test",
	});
	registerToGlobalRegistry(boxHandle);
	return {
		...actual,
		Box: boxHandle.comp,
	};
});

vi.mock("@mui/icons-material/Monitor", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "MonitorIcon",
		}),
}));

// useAnalysisMapAreaInfo モジュール全体をモックして定数も制御
vi.mock("~/features/analysis-viewer/map/hooks/useMapAreaInfo", () => ({
	ANALYSIS_VIEWER_MENU_WIDTH: 57,
	ANALYSIS_VIEWER_MAP_INFO_WIDTH: 400,
	ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT: 34,
	useAnalysisMapAreaInfo: vi.fn(),
}));

// vi.spyOn ではなく vi.mock を使用することで、pixi.js 関連の副作用を防止する
vi.mock("~/features/analysis-viewer/map/layouts/AnalysisMap", () => {
	const React = require("react");
	const AnalysisMap = vi.fn((_props: Record<string, unknown>) =>
		React.createElement("div", null, "AnalysisMap"),
	);
	return { AnalysisMap };
});

vi.mock("~/features/analysis-viewer/map/components/InspectionInfo", () => ({
	InspectionInfo: () => <div>InspectionInfo</div>,
}));
import * as useMapAreaInfoModule from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import * as useAnalysisResultName from "~/features/analysis-viewer/core/hooks/useResultName";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

const { AllotmentMock, AllotmentPaneMock } = vi.hoisted(() => ({
	AllotmentMock: vi.fn(
		(props: { children?: React.ReactNode; [key: string]: unknown }) => {
			const { children } = props;
			return <div>{children}</div>;
		},
	),
	AllotmentPaneMock: vi.fn(
		(props: { children?: React.ReactNode; [key: string]: unknown }) => (
			<div>{props.children}</div>
		),
	),
}));

vi.mock("allotment", () => ({
	Allotment: Object.assign(AllotmentMock, {
		Pane: AllotmentPaneMock,
	}),
}));

import React from "react";
import * as IntegratedMapModule from "~/features/analysis-viewer/map/layouts/AnalysisMap";
import * as AnalysisMenu from "~/features/analysis-viewer/menu/layouts/AnalysisMenu";
import AnalysisViewer from "~/features/analysis-viewer/layouts/AnalysisViewer";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";
import { ANALYSIS_VIEWER_INFO_AREA_HEIGHT } from "~/features/analysis-viewer/core/layouts/analysisViewerLayout";

const useResultNameSpy = vi.spyOn(useAnalysisResultName, "useAnalysisResultName");
const IntegratedMapSpy = vi.spyOn(IntegratedMapModule, "AnalysisMap");
const resultName = "testResult";
const toolData = "toolData";
const setResultName = vi.fn();

const mapArea = {
	analysisMapAreaWidth:
		window.innerWidth - useMapAreaInfoModule.ANALYSIS_VIEWER_MENU_WIDTH,
	analysisMapAreaHeight: 800,
};

const useMapAreaInfoMock = vi.mocked(useMapAreaInfoModule.useAnalysisMapAreaInfo);
useMapAreaInfoMock.mockReturnValue(mapArea);

const IntegratedMenuSpy = vi.spyOn(AnalysisMenu, "AnalysisMenu");
IntegratedMenuSpy.mockReturnValue(<div>AnalysisMenu</div>);
const UserMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
UserMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("AnalysisViewer", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useResultNameSpy.mockReset();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("resultNameが空の場合は空要素を返す", async () => {
		// Arrange
		useResultNameSpy.mockReturnValue({
			resultName: "",
			toolData,
			setResultName,
		});
		// Act
		const { container } = render(<AnalysisViewer />);

		// Assert
		expect(document.title).toBe("AnalysisViewer");
		expect(container.firstChild).toBeNull();
		await waitFor(() => {
			expect(setResultName).toHaveBeenCalledWith("");
		});
	});

	test("resultNameが存在する場合はコンポーネントをレンダリング", async () => {
		// Arrange
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${ANALYSIS_VIEWER_PATH}/${resultName}`,
				search: "",
				hostname: "",
			},
			writable: true,
		});
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		// Act
		const { queryByText, queryByTestId } = render(<AnalysisViewer />);

		// Assert
		expect(document.title).toBe("AnalysisViewer");
		expect(queryByTestId("MonitorIcon")).not.toBeNull();

		// ResultName の表示部分をBoxのキャプチャから検証
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = (box?.getCaptured() ?? []) as BoxProps[];
		const item = boxCaptured[1];
		const childrenArray = React.Children.toArray(item.children);
		const text = childrenArray.filter((c) => typeof c === "string").join("");
		expect(text).toBe(`AnalysisViewer (ResultName : ${resultName} ) `);

		expect(queryByText("AnalysisMenu")).not.toBeNull();
		expect(queryByText("AnalysisMap")).not.toBeNull();
		expect(queryByText("AnalysisMapInfo")).toBeNull();
		expect(queryByText("InspectionInfo")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0],
		).toMatchObject({
			isShowHeatMap: false,
			showHeatMap: false,
			colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
			mapAreaHeight: mapArea.analysisMapAreaHeight,
		});
		expect(
			boxCaptured.some(
				(props) => props.sx?.height === ANALYSIS_VIEWER_INFO_AREA_HEIGHT,
			),
		).toBe(true);
		const infoArea = boxCaptured.find(
			(props) => props.sx?.height === ANALYSIS_VIEWER_INFO_AREA_HEIGHT,
		);
		expect(infoArea?.sx).toMatchObject({
			display: "flex",
			gap: 2,
			pl: 1,
			pr: 0,
			py: 0.25,
			alignItems: "stretch",
		});
		expect(React.Children.toArray(infoArea?.children)).toHaveLength(2);
		const [colorMapSlot, inspectionInfoSlot] = React.Children.toArray(
			infoArea?.children,
		) as React.ReactElement<BoxProps>[];
		expect(colorMapSlot.props.sx).toMatchObject({
			height: "100%",
			alignSelf: "stretch",
			flexDirection: "column",
			alignItems: "stretch",
			justifyContent: "flex-start",
			paddingTop: 0,
			marginTop: 0,
		});
		expect(inspectionInfoSlot.props.sx).toMatchObject({
			height: "100%",
			alignSelf: "stretch",
			flexDirection: "column",
			alignItems: "flex-end",
			justifyContent: "flex-start",
			boxSizing: "border-box",
			paddingTop: 0,
			marginTop: 0,
		});
		expect(inspectionInfoSlot.props.sx).toMatchObject({ flex: "1 1 0%" });

		// Assert: AnalysisMenu用のPane(内側の1番目)
		expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
			minSize: useMapAreaInfoModule.ANALYSIS_VIEWER_MENU_WIDTH,
			maxSize: useMapAreaInfoModule.ANALYSIS_VIEWER_MENU_WIDTH,
		});

		// Assert: AnalysisMap用のPane(内側の2番目)
		expect(AllotmentPaneMock.mock.calls[2][0]).toMatchObject({
			maxSize: mapArea.analysisMapAreaWidth,
			preferredSize: mapArea.analysisMapAreaWidth,
		});

		// Assert: 右側MapInfo用のPaneがないことを確認
		expect(
			AllotmentPaneMock.mock.calls.some(
				([props]) => props.minSize === 200 && props.maxSize === 200,
			),
		).toBe(false);

		const defaultSizes = AllotmentMock.mock.calls[1][0].defaultSizes as number[];
		expect(defaultSizes).toEqual([
			useMapAreaInfoModule.ANALYSIS_VIEWER_MENU_WIDTH,
			mapArea.analysisMapAreaWidth,
		]);
		expect(defaultSizes).toHaveLength(2);
		expect(defaultSizes.reduce((sum, size) => sum + size, 0)).toBe(
			window.innerWidth,
		);

		// Assert: タイトルバー用Boxのheightが正しいことを確認
		expect(boxCaptured[2]).toMatchObject({
			height: useMapAreaInfoModule.ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT,
		});
		expect(
			boxCaptured.find(
				(props) =>
					props.sx?.height ===
					`calc(100% - ${useMapAreaInfoModule.ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT}px)`,
			),
	).toBeDefined();

		await waitFor(() => {
			expect(setResultName).toHaveBeenCalledWith(resultName);
		});
	});

	test("HeatMapをONにするとColorMapが表示され、Dialog Applyで適用設定が更新される", async () => {
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		const user = userEvent.setup();
		render(<AnalysisViewer />);
		const getInfoSlots = (): unknown[] => {
			const captures = (getFromGlobalRegistry("Box", namespace)?.getCaptured() ??
				[]) as BoxProps[];
			const infoArea = [...captures]
				.reverse()
				.find((props) => props.sx?.height === ANALYSIS_VIEWER_INFO_AREA_HEIGHT);
			return React.Children.toArray(infoArea?.children).map((child) =>
				React.isValidElement<BoxProps>(child) ? child.props.sx : undefined,
			);
		};
		const slotsWhenColorMapHidden = getInfoSlots();
		expect(slotsWhenColorMapHidden).toHaveLength(2);

		const initialProps = IntegratedMapSpy.mock.calls.at(-1)?.[0];
		act(() => initialProps?.onIsShowHeatMapChange(true));
		expect(screen.getByText("Color Map")).toBeTruthy();
		expect(getInfoSlots()).toEqual(slotsWhenColorMapHidden);
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].showHeatMap).toBe(true);
		act(() => initialProps?.onMaxChipCountReady(resultName, 2000));

		await user.click(screen.getByRole("button", { name: "Color Map settings" }));
		expect(screen.getByRole("dialog")).toBeTruthy();
		expect(
			(screen.getByLabelText("最大欠陥数") as HTMLInputElement).value,
		).toBe("2000");
		await user.clear(screen.getByLabelText("最大欠陥数"));
		await user.type(screen.getByLabelText("最大欠陥数"), "2500");
		await user.click(screen.getByRole("radio", { name: "白から黒" }));
		await user.click(screen.getByRole("button", { name: "Apply" }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings).toEqual({
			maxCount: 2500,
			presetId: "grayscale",
		});
		expect(screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent)).toEqual([
			"0",
			"625",
			"1,250",
			"1,875",
			"2,500",
		]);
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].onMaxChipCountReady).toBeTypeOf(
			"function",
		);
		act(() =>
			IntegratedMapSpy.mock.calls.at(-1)?.[0].onMaxChipCountReady(resultName, 3000),
		);
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings.maxCount).toBe(
			2500,
		);
	});

	test("Result変更中はHeatMapとColorMapをOFFにする", async () => {
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		const view = render(<AnalysisViewer />);
		const initialProps = IntegratedMapSpy.mock.calls.at(-1)?.[0];
		act(() => initialProps?.onIsShowHeatMapChange(true));
		expect(screen.getByText("Color Map")).toBeTruthy();

		useResultNameSpy.mockReturnValue({
			resultName: "next-result",
			toolData,
			setResultName,
		});
		view.rerender(<AnalysisViewer />);

		await waitFor(() => {
			expect(screen.queryByText("Color Map")).toBeNull();
			expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].showHeatMap).toBe(false);
		});
		act(() =>
			IntegratedMapSpy.mock.calls.at(-1)?.[0].onMaxChipCountReady(resultName, 900),
		);
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings.maxCount,
		).toBe(1);
	});

	test("Chip最大値0は5目盛りを0表示・内部max 1でSettings Dialogを開かない", () => {
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		render(<AnalysisViewer />);

		const mapProps = IntegratedMapSpy.mock.calls.at(-1)?.[0];
		act(() => mapProps?.onIsShowHeatMapChange(true));
		act(() => mapProps?.onMaxChipCountReady(resultName, 0));

		expect(screen.queryByText(/橙色から茶色/)).toBeNull();
		expect(screen.getAllByTestId("color-map-tick").map((tick) => tick.textContent)).toEqual([
			"0",
			"0",
			"0",
			"0",
			"0",
		]);
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings.maxCount,
		).toBe(1);
		const settingsButton = screen.getByRole("button", {
			name: "Color Map settings",
		});
		expect((settingsButton as HTMLButtonElement).disabled).toBe(true);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	test("独立sFOV View Modalをrenderしない", () => {
		// Arrange
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});

		// Act
		const { queryByText } = render(<AnalysisViewer />);

		// Assert
		expect(queryByText("sFOV View Mode")).toBeNull();
	});
});
