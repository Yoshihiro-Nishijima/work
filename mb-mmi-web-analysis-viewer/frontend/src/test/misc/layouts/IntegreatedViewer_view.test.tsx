import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { INTEGRATED_VIEWER_PATH } from "~/config";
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

// useMapAreaInfo モジュール全体をモックして定数も制御
vi.mock("~/features/integrated-viewer-map/hooks/useMapAreaInfo", () => ({
	INTEGRATED_VIEWER_MENU_WIDTH: 57,
	INTEGRATED_VIEWER_MAP_INFO_WIDTH: 400,
	INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT: 34,
	useMapAreaInfo: vi.fn(),
}));

// vi.spyOn ではなく vi.mock を使用することで、pixi.js 関連の副作用を防止する
vi.mock("~/features/integrated-viewer-map/layouts/IntegratedMap", () => {
	const React = require("react");
	const IntegratedMap = vi.fn((_props: Record<string, unknown>) =>
		React.createElement("div", null, "IntegratedMap"),
	);
	return { IntegratedMap };
});

vi.mock("~/features/integrated-viewer-map/components/InspectionInfo", () => ({
	InspectionInfo: () => <div>InspectionInfo</div>,
}));
import * as useMapAreaInfoModule from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import * as useSelectedSFovListForTrainingModel from "~/features/training-mode/hooks/useSelectedSFovListForTrainingModel";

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
import * as IntegratedMapInfo from "~/features/integrated-viewer-map-info/layouts/IntegratedMapInfo";
import * as IntegratedMapModule from "~/features/integrated-viewer-map/layouts/IntegratedMap";
import * as IntegratedMenu from "~/features/integrated-viewer-menu/layouts/IntegratedMenu";
import * as IntegratedSFovViewModal from "~/features/integrated-viewer-sfov-view/layouts/IntegratedSFovViewModal";
import IntegratedViewer from "~/features/misc/layouts/IntegratedViewer";
import * as ReviewModal from "~/features/training-mode-sfov-view/layouts/ReviewModal";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";
import { INTEGRATED_VIEWER_INFO_AREA_HEIGHT } from "~/features/misc/layouts/integratedViewerLayout";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const IntegratedMapSpy = vi.spyOn(IntegratedMapModule, "IntegratedMap");
const resultName = "testResult";
const toolData = "toolData";
const setResultName = vi.fn();

const mapArea = {
	integratedMapAreaWidth: 1000,
	integratedMapAreaHeight: 800,
};

const useMapAreaInfoMock = vi.mocked(useMapAreaInfoModule.useMapAreaInfo);
useMapAreaInfoMock.mockReturnValue(mapArea);

const addById = vi.fn();
const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
useSelectedSFovImageIdListSpy.mockReturnValue({
	add: vi.fn(),
	addById,
	addAll: vi.fn(),
	remove: vi.fn(),
	removeAll: vi.fn(),
	toggle: vi.fn(),
});

const selectedSFovListForTrainingModel: number[] = [];
const useSelectedSFovListForTrainingModelSpy = vi.spyOn(
	useSelectedSFovListForTrainingModel,
	"useSelectedSFovListForTrainingModel",
);
useSelectedSFovListForTrainingModelSpy.mockReturnValue({
	selectedSFovListForTrainingModel,
});

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");

const IntegratedMenuSpy = vi.spyOn(IntegratedMenu, "IntegratedMenu");
IntegratedMenuSpy.mockReturnValue(<div>IntegratedMenu</div>);
const IntegratedMapInfoSpy = vi.spyOn(IntegratedMapInfo, "IntegratedMapInfo");
IntegratedMapInfoSpy.mockReturnValue(<div>IntegratedMapInfo</div>);
const IntegratedSFovViewModalSpy = vi.spyOn(
	IntegratedSFovViewModal,
	"IntegratedSFovViewModal",
);
IntegratedSFovViewModalSpy.mockReturnValue(<div>IntegratedSFovViewModal</div>);
const ReviewModalSpy = vi.spyOn(ReviewModal, "ReviewModal");
ReviewModalSpy.mockReturnValue(<div>ReviewModal</div>);
const UserMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
UserMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("IntegratedViewer", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useResultNameSpy.mockReset();
		useReviewModalSpy.mockReset();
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
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});

		// Act
		const { container } = render(<IntegratedViewer />);

		// Assert
		expect(document.title).toBe("IntegratedViewer");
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
				pathname: `${INTEGRATED_VIEWER_PATH}/${resultName}`,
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
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});

		// Act
		const { queryByText, queryByTestId } = render(<IntegratedViewer />);

		// Assert
		expect(document.title).toBe("IntegratedViewer");
		expect(queryByTestId("MonitorIcon")).not.toBeNull();

		// ResultName の表示部分をBoxのキャプチャから検証
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = (box?.getCaptured() ?? []) as BoxProps[];
		const item = boxCaptured[1];
		const childrenArray = React.Children.toArray(item.children);
		const text = childrenArray.filter((c) => typeof c === "string").join("");
		expect(text).toBe(`IntegratedViewer (ResultName : ${resultName} ) `);

		expect(queryByText("IntegratedMenu")).not.toBeNull();
		expect(queryByText("IntegratedMap")).not.toBeNull();
		expect(queryByText("IntegratedMapInfo")).not.toBeNull();
		expect(queryByText("InspectionInfo")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();
		expect(
			IntegratedMapSpy.mock.calls.at(-1)?.[0],
		).toMatchObject({
			isShowHeatMap: false,
			showHeatMap: false,
			colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
			mapAreaHeight: mapArea.integratedMapAreaHeight,
		});
		expect(
			boxCaptured.some(
				(props) => props.sx?.height === INTEGRATED_VIEWER_INFO_AREA_HEIGHT,
			),
		).toBe(true);
		const infoArea = boxCaptured.find(
			(props) => props.sx?.height === INTEGRATED_VIEWER_INFO_AREA_HEIGHT,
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

		// Assert: IntegratedMenu用のPane(内側の1番目)
		expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
			minSize: useMapAreaInfoModule.INTEGRATED_VIEWER_MENU_WIDTH,
			maxSize: useMapAreaInfoModule.INTEGRATED_VIEWER_MENU_WIDTH,
		});

		// Assert: IntegratedMap用のPane(内側の2番目)
		expect(AllotmentPaneMock.mock.calls[2][0]).toMatchObject({
			maxSize: mapArea.integratedMapAreaWidth,
			preferredSize: mapArea.integratedMapAreaWidth,
		});

		// Assert: IntegratedMapInfo用のPaneが表示されること
		expect(
			AllotmentPaneMock.mock.calls.some(
				([props]) =>
					props.maxSize === useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_INFO_WIDTH &&
					props.minSize === useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_INFO_WIDTH,
			),
		).toBe(true);

		// Assert: AllotmentのdefaultSizesが正しいことを確認
		expect(AllotmentMock.mock.calls[1][0]).toMatchObject({
			defaultSizes: [
				useMapAreaInfoModule.INTEGRATED_VIEWER_MENU_WIDTH,
				mapArea.integratedMapAreaWidth,
				useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_INFO_WIDTH,
			],
		});

		// Assert: タイトルバー用Boxのheightが正しいことを確認
		expect(boxCaptured[2]).toMatchObject({
			height: useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT,
		});
		expect(
			boxCaptured.find(
				(props) =>
					props.sx?.height ===
					`calc(100% - ${useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px)`,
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
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});
		const user = userEvent.setup();
		render(<IntegratedViewer />);
		const getInfoSlots = (): unknown[] => {
			const captures = (getFromGlobalRegistry("Box", namespace)?.getCaptured() ??
				[]) as BoxProps[];
			const infoArea = [...captures]
				.reverse()
				.find((props) => props.sx?.height === INTEGRATED_VIEWER_INFO_AREA_HEIGHT);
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
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});
		const view = render(<IntegratedViewer />);
		const initialProps = IntegratedMapSpy.mock.calls.at(-1)?.[0];
		act(() => initialProps?.onIsShowHeatMapChange(true));
		expect(screen.getByText("Color Map")).toBeTruthy();

		useResultNameSpy.mockReturnValue({
			resultName: "next-result",
			toolData,
			setResultName,
		});
		view.rerender(<IntegratedViewer />);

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
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});
		render(<IntegratedViewer />);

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

	test("isReviewModalOpenがfalseの場合はIntegratedSFovViewModalを表示", () => {
		// Arrange
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: false,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});

		// Act
		const { queryByText } = render(<IntegratedViewer />);

		// Assert
		expect(queryByText("IntegratedSFovViewModal")).not.toBeNull();
		expect(queryByText("ReviewModal")).toBeNull();
	});

	test("isReviewModalOpenがtrueの場合はReviewModalを表示", () => {
		// Arrange
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName,
		});
		useReviewModalSpy.mockReturnValue({
			isReviewModalOpen: true,
			setReviewModalOpen: vi.fn(),
			isReviewModalDisabled: false,
		});

		// Act
		const { queryByText } = render(<IntegratedViewer />);

		// Assert
		expect(queryByText("ReviewModal")).not.toBeNull();
		expect(queryByText("IntegratedSFovViewModal")).toBeNull();
	});
});
