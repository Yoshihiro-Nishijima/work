import { cleanup, render } from "@testing-library/react";
import type React from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "ReviewModal.test";
vi.mock("@mui/material/Modal", () => {
	const handle = defineComponentCapture("Modal", {
		testId: "modal-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "MODAL";
		},
		namespace: "ReviewModal.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const boxHandle = defineComponentCapture("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "ReviewModal.test",
	});
	const stackHandle = defineComponentCapture("Stack", {
		testId: "stack-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "STACK";
		},
		namespace: "ReviewModal.test",
	});
	registerToGlobalRegistry(boxHandle);
	registerToGlobalRegistry(stackHandle);
	return {
		...actual,
		Box: boxHandle.comp,
		Stack: stackHandle.comp,
	};
});

const AllotmentMock = vi.fn();
const AllotmentPaneMock = vi.fn();

vi.mock("allotment", () => {
	const AllotmentComponent = (props: {
		vertical?: boolean;
		children?: React.ReactNode;
	}) => {
		AllotmentMock(props);
		return <div data-testid="allotment-mock">{props.children}</div>;
	};
	AllotmentComponent.Pane = (props: {
		minSize?: number;
		maxSize?: number;
		children?: React.ReactNode;
	}) => {
		AllotmentPaneMock(props);
		return <div data-testid="allotment-pane-mock">{props.children}</div>;
	};
	return { Allotment: AllotmentComponent };
});

import * as useDefect from "~/features/info-and-defect/hooks/useDefect";
import * as useMapAreaInfo from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as TitleBarWithCloseButton from "~/features/integrated-viewer-sfov-view/components/TitleBarWithCloseButton";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as SFovViewMap from "~/features/map/layouts/SFovViewMap";
import * as SFovViewImage from "~/features/s-fov-image/layouts/SFovViewImage";
import * as SFovInfoDataGrid from "~/features/s-fov-info/components/SFovInfoDataGrid";
import * as useReviewSFov from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import { ReviewModal } from "~/features/training-mode-sfov-view/layouts/ReviewModal";
import * as TrainingModeMenu from "~/features/training-mode/components/TrainingModeMenu";

const TitleBarWithCloseButtonSpy = vi.spyOn(
	TitleBarWithCloseButton,
	"TitleBarWithCloseButton",
);
TitleBarWithCloseButtonSpy.mockReturnValue(<div>TitleBarWithCloseButton</div>);
const TrainingModeMenuSpy = vi.spyOn(TrainingModeMenu, "TrainingModeMenu");
TrainingModeMenuSpy.mockReturnValue(<div>TrainingModeMenu</div>);
const SFovViewImageSpy = vi.spyOn(SFovViewImage, "SFovViewImage");
SFovViewImageSpy.mockReturnValue(<div>SFovViewImage</div>);
const SFovViewMapSpy = vi.spyOn(SFovViewMap, "SFovViewMap");
SFovViewMapSpy.mockReturnValue(<div>SFovViewMap</div>);
const SFovInfoDataGridSpy = vi.spyOn(SFovInfoDataGrid, "SFovInfoDataGrid");
SFovInfoDataGridSpy.mockReturnValue(<div>SFovInfoDataGrid</div>);
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const setReviewModalOpen = vi.fn();
useReviewModalSpy.mockReturnValue({
	isReviewModalOpen: true,
	setReviewModalOpen,
	isReviewModalDisabled: false,
});

const useReviewSFovSpy = vi.spyOn(useReviewSFov, "useReviewSFov");
const clearHistory = vi.fn();
useReviewSFovSpy.mockReturnValue({
	reviewFovList: [],
	rowSelectionModel: [],
	setShowingSFov: vi.fn(),
	removeFromSelection: vi.fn(),
	undoSelection: vi.fn(),
	showPrevSFov: vi.fn(),
	showNextSFov: vi.fn(),
	clearHistory,
	isUndoDisabled: false,
	isRemoveDisabled: false,
	isPrevDisabled: false,
	isNextDisabled: false,
	setSortModel: vi.fn(),
});
const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const setDefect = vi.fn();
useDefectSpy.mockReturnValue({
	total: 0,
	defectList: [],
	selectedDefect: undefined,
	setSelectedDefect: vi.fn(),
	updateTestRunDefect: vi.fn(),
	setDefect,
	filteredDefects: [],
	setFilteredDefects(_) {},
});

describe("ReviewModal", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		resetGlobalCaptureRegistry(namespace);
		useSFovViewModalSpy.mockReset();
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("初期表示", () => {
		// Arrange
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: true,
			updateSFovViewModalOpen: vi.fn(),
		});

		// Act
		render(<ReviewModal />);

		// Assert
		expect(TitleBarWithCloseButtonSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "Training Mode  --- Review ---",
			}),
			{},
		);
		expect(TrainingModeMenuSpy).toHaveBeenCalled();
		expect(SFovViewImageSpy).toHaveBeenCalled();
		expect(SFovViewMapSpy).toHaveBeenCalled();
		expect(SFovInfoDataGridSpy).toHaveBeenCalled();
		expect(setDefect).toHaveBeenCalled();

		// Modal 検証
		const modalHandle = getFromGlobalRegistry("Modal", namespace);
		const modalCaptured = modalHandle?.getCaptured() ?? [];
		expect(modalCaptured).toHaveLength(1);
		const modalProps = modalCaptured[0] as Record<string, unknown>;
		expect(modalProps).toBeDefined();
		expect(modalProps?.open).toBe(true);
		expect(modalProps.sx).toMatchObject({
			position: "absolute",
			top: `${useMapAreaInfo.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px`,
			width: "100%",
			height: "100vh",
			border: "2px solid #000",
		});

		// Box 検証
		const boxHandle = getFromGlobalRegistry("Box", namespace);
		const capturedBoxCalls = (boxHandle?.getCaptured() ?? []) as Array<
			Record<string, unknown>
		>;
		expect(capturedBoxCalls.length).toBe(3);
		expect(capturedBoxCalls[0].sx).toMatchObject({
			height: `calc(100vh - ${useMapAreaInfo.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px)`,
			width: "100%",
		});
		expect(capturedBoxCalls[1].sx).toMatchObject({
			position: "fixed",
			right: 0,
			top: useMapAreaInfo.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT + 30,
			bottom: 0,
			display: "flex",
			flexDirection: "column",
			backgroundColor: "white",
		});
		expect(capturedBoxCalls[2].sx).toMatchObject({
			width: "100%",
			flexGrow: 1,
			overflow: "auto",
			scrollbarWidth: "thin",
			"&::-webkit-scrollbar": {
				width: "8px",
			},
		});

		// Stack 検証
		const stackHandle = getFromGlobalRegistry("Stack", namespace);
		const stackCaptured = (stackHandle?.getCaptured() ?? []) as Array<
			Record<string, unknown>
		>;
		expect(stackCaptured.length).toBe(1);
		const stackProps = stackCaptured[0] as Record<string, unknown>;
		expect(stackProps.sx).toMatchObject({
			width: "100%",
			flexGrow: 1,
			overflow: "hidden",
		});

		// Allotment 検証
		expect(AllotmentMock).toHaveBeenCalledTimes(1);
		expect(AllotmentMock).toHaveBeenCalledWith({
			defaultSizes: [300, 700, useMapAreaInfo.INTEGRATED_VIEWER_MAP_INFO_WIDTH],
			children: expect.anything(),
		});

		expect(AllotmentPaneMock).toHaveBeenCalledTimes(3);
		expect(AllotmentPaneMock).toHaveBeenNthCalledWith(2, {
			maxSize: Number.POSITIVE_INFINITY,
			children: expect.anything(),
		});
		expect(AllotmentPaneMock).toHaveBeenNthCalledWith(3, {
			maxSize: useMapAreaInfo.INTEGRATED_VIEWER_MAP_INFO_WIDTH,
			minSize: useMapAreaInfo.INTEGRATED_VIEWER_MAP_INFO_WIDTH,
			children: expect.anything(),
		});
	});

	test("閉じる操作で setReviewModalOpen と clearHistory が呼ばれる", () => {
		// Arrange
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: true,
			updateSFovViewModalOpen: vi.fn(),
		});

		// Act
		render(<ReviewModal />);

		// Assert - TitleBarWithCloseButtonに渡されたonClickEventハンドラを取得
		expect(TitleBarWithCloseButtonSpy).toHaveBeenCalled();
		const onClickHandler =
			TitleBarWithCloseButtonSpy.mock.calls[0][0].onClickEvent;

		// Act - ハンドラ呼び出し
		onClickHandler();

		// Assert
		expect(setReviewModalOpen).toHaveBeenCalledWith(false);
		expect(clearHistory).toHaveBeenCalled();
	});
});
