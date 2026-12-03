import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "DefectDataGridThumbnail_view.test";

vi.mock("~/components/elements", async (importOriginal) => {
	const actual = await importOriginal<typeof import("~/components/elements")>();
	return {
		...actual,
		DataGridPaginationWithRefreshButton: ({
			handleClickRefresh,
		}: {
			handleClickRefresh: () => void;
		}) => (
			<button
				type="button"
				data-testid="refresh-button"
				onClick={handleClickRefresh}
			/>
		),
	};
});

vi.mock("@mui/x-data-grid-pro", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/x-data-grid-pro")>();
	const dataGridProHandle = defineComponentCapture<
		ComponentProps<typeof actual.DataGridPro>
	>("DataGridPro", {
		namespace: "DefectDataGridThumbnail_view.test",
	});
	registerToGlobalRegistry(dataGridProHandle);
	const MockedDataGridPro = (
		props: ComponentProps<typeof actual.DataGridPro>,
	) => {
		dataGridProHandle.comp(props);
		const Pagination = props.slots?.pagination;
		return (
			<div data-testid={dataGridProHandle.testId}>
				{Pagination ? <Pagination /> : null}
			</div>
		);
	};

	return {
		...actual,
		DataGridPro: MockedDataGridPro,
	};
});

import type {
	DataGridPro,
	GridCallbackDetails,
	GridFilterModel,
} from "@mui/x-data-grid-pro";
import * as ClippingDefectsGrid from "~/features/defect-list/components/ClippingDefectsGrid";
import { DefectDataGridThumbnail } from "~/features/defect-list/components/DefectDataGridThumbnail";
import * as DefectDataGridToolBar from "~/features/defect-list/components/DefectDataGridToolBar";
import * as DefectViewColumns from "~/features/defect-list/components/DefectViewColumns";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import * as useDefectFilter from "~/features/defect-list/hooks/useDefectFilter";
import * as useFixedSizeGridProp from "~/features/defect-list/hooks/useFixedSizeGridProp";
import * as pagingQueryParam from "~/features/misc/types/pagingQueryParam";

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

const triggerResize = (
	target: Element,
	width: number,
	height: number,
): void => {
	if (!_callbackResize || !_instanceResize) {
		throw new Error("ResizeObserver is not initialized");
	}
	const entry = {
		target,
		contentRect: {
			width,
			height,
		} as DOMRectReadOnly,
	} as ResizeObserverEntry;
	_callbackResize([entry], _instanceResize);
};

// 各モックの準備
const ClippingDefectsGridSpy = vi.spyOn(
	ClippingDefectsGrid,
	"ClippingDefectsGrid",
);
ClippingDefectsGridSpy.mockReturnValue(
	<div data-testid="ClippingDefectsGrid" />,
);
const defectDataGridToolBarSpy = vi.spyOn(
	DefectDataGridToolBar,
	"DefectDataGridToolBar",
);
defectDataGridToolBarSpy.mockReturnValue(
	<div data-testid="DefectDataGridToolBar" />,
);

const useFixedSizeGridPropSpy = vi.spyOn(
	useFixedSizeGridProp,
	"useFixedSizeGridProp",
);
const gridHeight = 600;
const gridWidth = 900;
const dynamicColumnWidth = 170;
const dynamicRowHeight = 200;
const setColumnCount = vi.fn();
const setRowCount = vi.fn();
const setGridSize = vi.fn();

useFixedSizeGridPropSpy.mockReturnValue({
	columnCount: 3,
	rowCount: 2,
	gridWidth,
	gridHeight,
	dynamicColumnWidth,
	dynamicRowHeight,
	setColumnCount,
	setRowCount,
	setGridSize,
	setDynamicColumnWidth: vi.fn(),
	setDynamicRowHeight: vi.fn(),
});

const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const setDefect = vi.fn();
const setPagination = vi.fn();
useDefectSpy.mockReturnValue({
	total: 0,
	defectList: [],
	sort: [],
	filter: undefined,
	pagination: { pageSize: 10000, page: 0 },
	setPagination,
	setSort: vi.fn(),
	setFilter: vi.fn(),
	setDefect,
});

const useDefectFilterSpy = vi.spyOn(useDefectFilter, "useDefectFilter");
const setFilterManagement = vi.fn();
const setGridFilterData = vi.fn();
useDefectFilterSpy.mockReturnValue({
	setGridFilterData,
	filterManagement: undefined,
	setFilterManagement,
});

const useDefectViewColumnsSpy = vi.spyOn(
	DefectViewColumns,
	"useDefectViewColumns",
);
const columns = [
	{ field: "defectId", headerName: "ID", type: "number" },
	{ field: "src", headerName: "Thumbnail", type: "number" },
	{ field: "defectClass", headerName: "Class No.", type: "singleSelect" },
	{
		field: "defectClassName",
		headerName: "Class Name",
		type: "singleSelect",
	},
	{ field: "abnormality", headerName: "Abnormality", type: "number" },
	{ field: "width", headerName: "Width", type: "number" },
	{ field: "height", headerName: "Height", type: "number" },
	{ field: "gray", headerName: "GrayScale", type: "number" },
	{ field: "grayDiff", headerName: "GrayScaleDiff", type: "number" },
	{ field: "layers", headerName: "Layer", type: "string" },
	{ field: "caughtBy", headerName: "Type", type: "singleSelect" },
	{ field: "area", headerName: "Area", type: "number" },
	{ field: "mFOVno", headerName: "mFOV No", type: "number" },
	{ field: "sFOVno", headerName: "sFOV No", type: "number" },
	{ field: "chipX", headerName: "Chip X", type: "number" },
	{ field: "chipY", headerName: "Chip Y", type: "number" },
	{ field: "coordX", headerName: "Coord X", type: "number" },
	{ field: "coordY", headerName: "Coord Y", type: "number" },
];
useDefectViewColumnsSpy.mockReturnValue(columns);

const isFilterPendingSpy = vi.spyOn(pagingQueryParam, "isFilterPending");

// ------------------------------------

describe("DefectDataGridThumbnail", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});

	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	const getToolbarGridProps = (): ComponentProps<typeof DataGridPro> => {
		const captured = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getCaptured() as ComponentProps<typeof DataGridPro>[] | undefined;
		if (!captured || captured.length !== 2) {
			throw new Error("DataGridPro props are not captured");
		}
		return captured[0];
	};

	test("初期表示", async () => {
		// Arrange
		isFilterPendingSpy.mockReturnValue(true);

		// Act
		render(<DefectDataGridThumbnail />);

		// Assert
		expect(useFixedSizeGridPropSpy).toBeCalled();
		expect(useDefectSpy).toHaveBeenCalledWith({ defectClass: null });
		expect(useDefectFilterSpy).toBeCalled();
		expect(useDefectViewColumnsSpy).toBeCalled();
		const toolbarGrid = getToolbarGridProps();
		const Toolbar = toolbarGrid.slots?.toolbar;
		if (Toolbar) render(<Toolbar />);

		expect(defectDataGridToolBarSpy).toBeCalledWith(columns);
		// 初期表示時に呼ばれる
		expect(setDefect).toBeCalled();
	});

	test("リサイズ時の挙動", async () => {
		// Arrange
		isFilterPendingSpy.mockReturnValue(true);
		const resizedWidth = gridWidth + 1;
		const resizedHeight = gridHeight + 1;

		// Act
		const { container } = render(<DefectDataGridThumbnail />);
		const panel = container.querySelector("div[style*='calc(100% - 100px)']");
		if (!panel) {
			throw new Error("Panel element is not found");
		}
		triggerResize(panel, resizedWidth, resizedHeight);

		// Assert
		await waitFor(() => {
			expect(setGridSize).toBeCalledWith(resizedWidth, resizedHeight);
			expect(setColumnCount).toBeCalledWith(
				Math.trunc(resizedWidth / dynamicColumnWidth),
			);
			expect(setRowCount).toBeCalledWith(
				Math.trunc(resizedHeight / dynamicRowHeight),
			);
		});
	});

	test("リフレッシュボタン押下 ", async () => {
		// Arrange
		isFilterPendingSpy.mockReturnValue(true);

		// Act
		render(<DefectDataGridThumbnail />);
		//初期表示で呼ばれているので一旦クリア
		setDefect.mockClear();
		const user = userEvent.setup();
		await user.click(screen.getByTestId("refresh-button"));

		// Assert
		await waitFor(() => {
			expect(setDefect).toBeCalled();
		});
	});

	test("フィルタ変更時の挙動 変更中 ", async () => {
		// Arrange
		isFilterPendingSpy.mockReturnValue(false);

		// Act
		render(<DefectDataGridThumbnail />);
		const filterModel: GridFilterModel = { items: [] };
		const callbackDetails: GridCallbackDetails<"filter"> = {
			reason: "upsertFilterItems",
		};
		const toolbarGrid = getToolbarGridProps();
		toolbarGrid.onFilterModelChange?.(filterModel, callbackDetails);

		// Assert
		expect(setPagination).toBeCalledWith({ pageSize: 10000, page: 0 });
		expect(setGridFilterData).toBeCalledWith(filterModel, false);
	});

	test("フィルタ変更時の挙動 変更完了 ", async () => {
		// Arrange
		isFilterPendingSpy.mockReturnValue(true);

		// Act
		render(<DefectDataGridThumbnail />);
		const filterModel: GridFilterModel = { items: [] };
		const callbackDetails: GridCallbackDetails<"filter"> = {
			reason: "upsertFilterItems",
		};
		const toolbarGrid = getToolbarGridProps();
		toolbarGrid.onFilterModelChange?.(filterModel, callbackDetails);

		// Assert
		expect(setPagination).not.toBeCalled();
		expect(setGridFilterData).toBeCalledWith(filterModel, true);
	});
});
