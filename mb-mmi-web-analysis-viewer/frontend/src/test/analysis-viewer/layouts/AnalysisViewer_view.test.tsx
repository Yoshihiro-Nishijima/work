import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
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
vi.mock(
	"~/features/analysis-viewer/map/hooks/useMapAreaInfo",
	async (importOriginal) => ({
		...(await importOriginal<
			typeof import("~/features/analysis-viewer/map/hooks/useMapAreaInfo")
		>()),
		useAnalysisMapAreaInfo: vi.fn(),
	}),
);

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
vi.mock(
	"~/features/analysis-viewer/s-fov-list/components/SFovDataGrid",
	() => ({
		AnalysisSFovListController: () => (
			<div data-testid="analysis-sfov-list-controller" />
		),
	}),
);
vi.mock(
	"~/features/analysis-viewer/defect-list/layouts/AnalysisDefectDataGrid",
	() => {
		const React = require("react");
		return {
			AnalysisDefectDataGrid: () =>
				React.createElement("div", {
					"data-testid": "analysis-defect-grid",
				}),
		};
	},
);
import * as useAnalysisResultName from "~/features/analysis-viewer/core/hooks/useResultName";
import * as useAnalysisResultJobTypeModule from "~/features/analysis-viewer/core/hooks/useResultsJobType";
import * as useMapAreaInfoModule from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(target: Element, _options?: ResizeObserverOptions): void {
		_callbackResize?.(
			[
				{
					target,
					contentRect: new DOMRect(0, 0, 720, 460),
				} as ResizeObserverEntry,
			],
			this as unknown as ResizeObserver,
		);
	}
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
import AnalysisViewer from "~/features/analysis-viewer/layouts/AnalysisViewer";
import * as IntegratedMapModule from "~/features/analysis-viewer/map/layouts/AnalysisMap";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

const useResultNameSpy = vi.spyOn(
	useAnalysisResultName,
	"useAnalysisResultName",
);
const useResultJobTypeSpy = vi.spyOn(
	useAnalysisResultJobTypeModule,
	"useAnalysisResultJobType",
);
const IntegratedMapSpy = vi.spyOn(IntegratedMapModule, "AnalysisMap");
const resultName = "testResult";
const toolData = "toolData";
const setResultName = vi.fn();
const defaultResultJobType = {
	jobType: undefined,
	enableDefect: true,
	enableDesign: false,
	enableBoxSegment: false,
	enableIntermediate: false,
	hasReferences: false,
};

const mapArea = {
	analysisMapAreaWidth:
		window.innerWidth - useMapAreaInfoModule.ANALYSIS_VIEWER_MENU_WIDTH,
	analysisMapAreaHeight: 800,
};

const useMapAreaInfoMock = vi.mocked(
	useMapAreaInfoModule.useAnalysisMapAreaInfo,
);
useMapAreaInfoMock.mockReturnValue(mapArea);

const UserMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
UserMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("AnalysisViewer", () => {
	beforeEach(() => {
		useResultJobTypeSpy.mockReturnValue(defaultResultJobType);
	});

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

		expect(queryByText("AnalysisMenu")).toBeNull();
		expect(queryByTestId("analysis-sfov-list-controller")).not.toBeNull();
		expect(queryByText("AnalysisMap")).not.toBeNull();
		expect(queryByText("AnalysisMapInfo")).toBeNull();
		expect(queryByText("InspectionInfo")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0]).toMatchObject({
			isShowHeatMap: false,
			showHeatMap: false,
			colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
			maxChipCount: null,
			onOpenColorMapSettings: expect.any(Function),
		});
		const layout = boxCaptured.find(
			(props) => props?.["data-testid"] === "analysis-viewer-layout",
		);
		expect(layout?.sx).toMatchObject({
			display: "grid",
			gridTemplateColumns: "minmax(0, 260px) minmax(0, 1fr) minmax(0, 300px)",
			gridTemplateRows: "minmax(0, 2fr) minmax(0, 1fr)",
		});
		const getArea = (testId: string): BoxProps | undefined =>
			boxCaptured.find((props) => props?.["data-testid"] === testId);
		expect(getArea("analysis-viewer-filter-area")?.sx).toMatchObject({
			gridColumn: 1,
			gridRow: "1 / span 2",
		});
		expect(getArea("analysis-viewer-filter-panel")?.sx).toMatchObject({
			left: 0,
			overflowX: "hidden",
			overflowY: "auto",
			"& .MuiDataGrid-filterForm": {
				display: "grid",
				gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
				gridTemplateAreas: '"column operator" "value value" "logic delete"',
			},
			"& .MuiDataGrid-filterFormDeleteIcon": {
				gridArea: "delete",
				width: 34,
				justifySelf: "end",
			},
			"& .MuiDataGrid-filterFormLogicOperatorInput": {
				gridArea: "logic",
				width: "100%",
			},
			"& .MuiDataGrid-filterFormColumnInput": {
				gridArea: "column",
				width: "100%",
			},
			"& .MuiDataGrid-filterFormOperatorInput": {
				gridArea: "operator",
				width: "100%",
			},
			"& .MuiDataGrid-filterFormValueInput": {
				gridArea: "value",
				width: "100%",
			},
			"& .MuiDataGrid-panelFooter": {
				flexWrap: "wrap",
			},
		});
		expect(getArea("analysis-viewer-defect-check-area")?.sx).toMatchObject({
			gridColumn: 2,
			gridRow: 1,
		});
		expect(getArea("analysis-viewer-inspection-info-area")?.sx).toMatchObject({
			gridColumn: 3,
			gridRow: 1,
			display: "flex",
			alignItems: "flex-end",
			justifyContent: "flex-end",
		});
		expect(getArea("analysis-viewer-defect-details-area")?.sx).toMatchObject({
			gridColumn: "2 / span 2",
			gridRow: 2,
		});
		expect(getArea("analysis-viewer-color-map-area")).toBeUndefined();
		expect(getArea("analysis-viewer-defect-list")).toBeDefined();
		expect(screen.getByTestId("analysis-defect-grid")).toBeTruthy();
		expect(getArea("analysis-viewer-filter-area")).toBeDefined();
		expect(getArea("analysis-viewer-defect-check-area")).toBeDefined();
		expect(getArea("analysis-viewer-inspection-info-area")).toBeDefined();
		expect(getArea("analysis-viewer-defect-details-area")).toBeDefined();
		// Assert: タイトルバー用Boxのheightが正しいことを確認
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

	test("enableDefect=falseでは④を空欄にする", () => {
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		useResultJobTypeSpy.mockReturnValue({
			...defaultResultJobType,
			enableDefect: false,
		});

		render(<AnalysisViewer />);

		expect(screen.queryByTestId("analysis-defect-grid")).toBeNull();
		expect(screen.getByTestId("analysis-sfov-list-controller")).toBeTruthy();
	});

	test("HeatMap表示とColorMap設定Dialogの連携を維持する", async () => {
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		const user = userEvent.setup();
		render(<AnalysisViewer />);

		const initialProps = IntegratedMapSpy.mock.calls.at(-1)?.[0];
		act(() => initialProps?.onIsShowHeatMapChange(true));
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].showHeatMap).toBe(true);
		act(() => initialProps?.onMaxChipCountReady(resultName, 2000));
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].maxChipCount).toBe(2000);
		act(() => IntegratedMapSpy.mock.calls.at(-1)?.[0].onOpenColorMapSettings());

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
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0].onMaxChipCountReady,
		).toBeTypeOf("function");
		act(() =>
			IntegratedMapSpy.mock.calls
				.at(-1)?.[0]
				.onMaxChipCountReady(resultName, 3000),
		);
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings.maxCount,
		).toBe(2500);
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

		useResultNameSpy.mockReturnValue({
			resultName: "next-result",
			toolData,
			setResultName,
		});
		view.rerender(<AnalysisViewer />);

		await waitFor(() => {
			expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].showHeatMap).toBe(false);
			expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].maxChipCount).toBeNull();
		});
		act(() =>
			IntegratedMapSpy.mock.calls
				.at(-1)?.[0]
				.onMaxChipCountReady(resultName, 900),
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
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0].colorMapSettings.maxCount,
		).toBe(1);
		expect(IntegratedMapSpy.mock.calls.at(-1)?.[0].maxChipCount).toBe(0);
		act(() => IntegratedMapSpy.mock.calls.at(-1)?.[0].onOpenColorMapSettings());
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
