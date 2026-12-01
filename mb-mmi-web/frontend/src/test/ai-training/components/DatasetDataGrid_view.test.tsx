import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getDatasets } from "~/features/ai-training/api/getDatasets";
import * as CopyDatasetDialog from "~/features/ai-training/components/CopyDatasetDialog";
import * as useDatasetGridState from "~/features/ai-training/hooks/useDatasetGridState";
import { DATASET_DEFAULT_SORT } from "~/features/ai-training/hooks/useDatasetGridState";
import { toGridSortModel } from "~/features/job-manager-info/types/converter";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";
import * as DeleteConfirmDialogModule from "../../../components/elements/DeleteConfirmDialog";
import * as ToastModule from "../../../components/elements/Toast";
import { DatasetDataGrid } from "../../../features/ai-training/components/DatasetDataGrid";
import * as useCopyDataset from "../../../features/ai-training/hooks/useCopyDataset";
import type { UseCopyDataset } from "../../../features/ai-training/hooks/useCopyDataset";
import * as useDeleteDataset from "../../../features/ai-training/hooks/useDeleteDataset";
import * as useSourceList from "../../../features/ai-training/hooks/useSourceList";
import type { Dataset } from "../../../features/ai-training/types";
import * as useSearchResults from "../../../features/job-manager-info/hooks/useSearchResults";

const useDatasetGridStateSpy = vi.spyOn(
	useDatasetGridState,
	"useDatasetGridState",
);
const datasetGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 25 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DATASET_DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useDatasetGridStateSpy.mockReturnValue(datasetGridState);

const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
const useSourceListSpy = vi.spyOn(useSourceList, "useSourceList");
const useDeleteDatasetSpy = vi.spyOn(useDeleteDataset, "useDeleteDataset");
const useCopyDatasetSpy = vi.spyOn(useCopyDataset, "useCopyDataset");
const deleteConfirmDialogSpy = vi.spyOn(
	DeleteConfirmDialogModule,
	"DeleteConfirmDialog",
);
const copyDatasetDialogSpy = vi.spyOn(CopyDatasetDialog, "CopyDatasetDialog");
const toastSpy = vi.spyOn(ToastModule, "Toast");
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);

interface MockDeleteDialogProps {
	name?: string;
	isOpen: boolean;
	onConfirmDelete: () => void;
	onCancel: () => void;
}
deleteConfirmDialogSpy.mockImplementation(
	({ name, isOpen, onConfirmDelete, onCancel }: MockDeleteDialogProps) => {
		return isOpen ? (
			<div data-testid="delete-dialog">
				<span>{name}</span>
				<button type="button" onClick={onConfirmDelete}>
					CONFIRM
				</button>
				<button type="button" onClick={onCancel}>
					CANCEL
				</button>
			</div>
		) : (
			<></>
		);
	},
);

interface MockToastProps {
	message?: string;
	trigger?: { isOpen: boolean };
}
toastSpy.mockImplementation(({ message, trigger }: MockToastProps) => {
	return trigger?.isOpen ? <div data-testid="toast">{message}</div> : <></>;
});

const makeDataset = (
	name: string,
	overrides: Partial<Dataset> = {},
): Dataset => ({
	datasetName: name,
	datasetType: "ADC",
	createdDate: Date.now(),
	lastModifiedDate: Date.now(),
	...overrides,
});

const baseSearchResultsMock = (
	datasets: Dataset[] = [
		makeDataset("dataset-1"),
		makeDataset("dataset-2"),
		makeDataset("dataset-3"),
	],
) => ({
	total: datasets.length,
	datalist: datasets,
	pagination: { pageSize: 50, page: 0 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter: vi.fn(),
	searchResultFetchData: vi.fn(),
});

const baseSourceListMock: useSourceList.UseSourceList = {
	removeSource: vi.fn(),
	removeAll: vi.fn(),
	moveUp: vi.fn(),
	moveDown: vi.fn(),
	addResultSource: vi.fn(),
	addDatasetSource: vi.fn(),
	selectedSource: undefined,
	setSelectedSource: vi.fn(),
	lastAddSeq: 0,
	lastAddStatus: undefined,
	message: undefined,
	replaceSources: vi.fn(),
	addable: true,
};

const copyDatasetMock: UseCopyDataset = {
	sourceDatasetName: "",
	setSourceDatasetName: vi.fn(),
	sourceDatasetType: "ADC",
	setSourceDatasetType: vi.fn(),
	destinationDatasetName: "",
	setDestinationDatasetName: vi.fn(),
	status: "idle",
	isSubmitting: false,
	isCreating: false,
	isCancelling: false,
	isCancelled: false,
	isSuccess: false,
	isError: false,
	progress: 0,
	copiedDatasetId: undefined,
	message: undefined,
	copy: vi.fn(),
	cancel: vi.fn(),
	reset: vi.fn(),
};

const makeDeleteHookMock = (
	impl?: Partial<useDeleteDataset.UseDeleteDataset>,
): useDeleteDataset.UseDeleteDataset => ({
	isDeleted: undefined,
	deleteByName: vi.fn(),
	resetDeleted: vi.fn(),
	...impl,
});

describe("DatasetDataGrid", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		// Act: コンポーネントをレンダリング
		render(<DatasetDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"datasetDataGrid",
		);
	});

	test("カラム定義検証", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);

		// フィールド名と見出しが期待通りか検証
		assertDataGridColumns(screen, [
			{ field: "createdDate", headerText: "Created Date" },
			{ field: "lastModifiedDate", headerText: "Last Modified Date" },
			{ field: "datasetName", headerText: "Dataset Name" },
			{ field: "datasetType", headerText: "Dataset Type" },
		]);

		// 検証用のカラム定義を取得
		const { headers } = getDataGridColumns(screen);
		// 初期ソート（createdDate desc）を検証
		expect(getColumnSort(headers, "createdDate")).toBe("descending");
	});

	test("SearchResultsの呼び出し確認", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());

		render(<DatasetDataGrid />);

		expect(useSearchResultsSpy).toBeCalledWith(
			getDatasets,
			10000,
			DATASET_DEFAULT_SORT,
			datasetGridState.pagination,
			undefined,
		);
	});

	test("初期描画(3件)", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		expect(screen.getByText("Dataset Name")).toBeTruthy();
		expect(screen.getByText("dataset-1")).toBeTruthy();
		expect(screen.getByText("dataset-2")).toBeTruthy();
		expect(screen.getByText("dataset-3")).toBeTruthy();
	});

	test("初期描画(0件)", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock([]));
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());

		render(<DatasetDataGrid />);
		expect(screen.queryByText("dataset-1")).toBeNull();
	});

	test("行右クリックでメニュー表示/閉じる", async () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);

		// datasetType:ADC
		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		expect(screen.getByText("Add to Source List")).toBeTruthy();
		expect(screen.getByText("Edit & Create Model")).toBeTruthy();
		expect(screen.getByText("Copy")).toBeTruthy();
		expect(screen.getByText("Delete")).toBeTruthy();

		const menuPaper = screen.getByRole("menu");
		fireEvent.contextMenu(menuPaper);
		await waitFor(() => {
			expect(screen.queryByText("Add to Source List")).toBeNull();
			expect(screen.queryByText("Edit & Create Model")).toBeNull();
			expect(screen.queryByText("Copy")).toBeNull();
			expect(screen.queryByText("Delete")).toBeNull();
		});
	});

	test("addable が true の場合、Add to Source Listメニューは活性", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = { ...baseSourceListMock, addable: true };
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);

		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);

		// Add to Source Listメニューは活性
		const addMenuItem = screen
			.getByText("Add to Source List")
			.closest("li") as HTMLElement;
		expect(addMenuItem.getAttribute("aria-disabled")).toBeNull();

		// 他のメニューは活性のまま
		const copyMenuItem = screen.getByText("Copy").closest("li") as HTMLElement;
		const deleteMenuItem = screen
			.getByText("Delete")
			.closest("li") as HTMLElement;
		expect(copyMenuItem.getAttribute("aria-disabled")).toBeNull();
		expect(deleteMenuItem.getAttribute("aria-disabled")).toBeNull();
	});

	test("addable が false の場合、Add to Source Listメニューは非活性", () => {
		const searchMock = baseSearchResultsMock();
		const sourceMock = { ...baseSourceListMock, addable: false };
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(sourceMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);

		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);

		// Add to Source Listメニューは非活性
		const addMenuItem = screen
			.getByText("Add to Source List")
			.closest("li") as HTMLElement;
		expect(addMenuItem.getAttribute("aria-disabled")).toBe("true");

		// 他のメニューは活性のまま
		const copyMenuItem = screen.getByText("Copy").closest("li") as HTMLElement;
		const deleteMenuItem = screen
			.getByText("Delete")
			.closest("li") as HTMLElement;
		expect(copyMenuItem.getAttribute("aria-disabled")).toBeNull();
		expect(deleteMenuItem.getAttribute("aria-disabled")).toBeNull();
	});

	test("Add to Source List で addDatasetSource 呼ばれる", () => {
		const srcMock: useSourceList.UseSourceList = {
			...baseSourceListMock,
			addDatasetSource: vi.fn(),
		};
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(srcMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-2")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Add to Source List"));
		expect(srcMock.addDatasetSource).toBeCalledTimes(1);
	});

	test("Delete 選択で確認ダイアログ表示", () => {
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-3")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Delete"));
		// モック化したダイアログが開く
		expect(screen.getByTestId("delete-dialog")).toBeTruthy();
	});

	test("Delete 確定で deleteByName 呼び出し", () => {
		const deleteByName = vi.fn();
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock({ deleteByName }));
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Delete"));

		// Delete確定
		const confirmBtn = screen.getByText("CONFIRM");
		fireEvent.click(confirmBtn);
		expect(deleteByName).toBeCalledTimes(1);
	});

	test("Delete キャンセルで deleteByName 呼ばれない", () => {
		const deleteByName = vi.fn();
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock({ deleteByName }));
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-2")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Delete"));
		// Deleteキャンセル
		const cancelBtn = screen.getByText("CANCEL");
		fireEvent.click(cancelBtn);
		expect(deleteByName).not.toBeCalled();
	});

	test("isDeleted true で再検索(searchResultFetchData)呼ばれる", () => {
		const searchMock = baseSearchResultsMock();
		const resetDeleted = vi.fn();
		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		// 初回レンダーは isDeleted undefined -> effect 発火なし
		// 2回目レンダーで isDeleted true を想定
		let isDeletedValue: boolean | undefined = undefined;
		useDeleteDatasetSpy.mockImplementation(() => {
			return makeDeleteHookMock({
				isDeleted: isDeletedValue,
				resetDeleted,
			});
		});

		const { rerender } = render(<DatasetDataGrid />);
		expect(searchMock.searchResultFetchData).not.toBeCalled();

		isDeletedValue = true;
		rerender(<DatasetDataGrid />);
		expect(searchMock.searchResultFetchData).toBeCalledTimes(1);
		expect(resetDeleted).toBeCalledTimes(1);
	});

	test("lastAddSeq 変化で Toast 表示", () => {
		const sourceMock: useSourceList.UseSourceList = {
			...baseSourceListMock,
			lastAddSeq: 2,
			lastAddStatus: "success",
			message: "added",
		};
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock());
		useSourceListSpy.mockReturnValue(sourceMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const toastEl = screen.getByTestId("toast");
		expect(toastEl.textContent).toBe("added");
	});

	test("Copy メニュー選択で CopyDatasetDialog表示", async () => {
		const datasets = baseSearchResultsMock().datalist;
		useSearchResultsSpy.mockReturnValue(baseSearchResultsMock(datasets));
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);
		// biome-ignore lint/suspicious/noExplicitAny: <explanation>
		copyDatasetDialogSpy.mockImplementation((props: any) => {
			return props.open ? <div data-testid="copy-dialog-open" /> : <></>;
		});

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Copy"));

		await waitFor(() => {
			expect(copyDatasetMock.setSourceDatasetName).toHaveBeenCalledWith(
				"dataset-1",
			);
			expect(copyDatasetMock.setDestinationDatasetName).toHaveBeenCalledWith(
				"dataset-1_copy",
			);
			expect(copyDatasetMock.setSourceDatasetType).toHaveBeenCalledWith("ADC");

			// ダイアログが open=true で一度は描画されている
			expect(screen.getByTestId("copy-dialog-open")).toBeTruthy();
			// Spy 呼び出しの最後の props
			const lastCallArgs = copyDatasetDialogSpy.mock.calls.at(-1)?.[0];
			expect(lastCallArgs?.open).toBe(true);
		});
	});

	test("CopyDatasetDialog onClose(false) で dialog 閉じ & 再フェッチなし", async () => {
		const searchMock = baseSearchResultsMock();
		const onCloseCalls: boolean[] = [];
		// biome-ignore lint/suspicious/noExplicitAny: <explanation>
		copyDatasetDialogSpy.mockImplementation((props: any) => {
			// open 状態に応じて閉じボタンを表示
			return props.open ? (
				<div data-testid="copy-dialog-open">
					<button
						type="button"
						onClick={() => {
							props.onClose(false);
							onCloseCalls.push(false);
						}}
					>
						CLOSE_FALSE
					</button>
				</div>
			) : (
				<div data-testid="copy-dialog-closed" />
			);
		});

		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Copy"));

		// onClose(false) 発火
		fireEvent.click(screen.getByText("CLOSE_FALSE"));

		// ダイアログ閉じ後の再レンダーで open=false の呼び出しがあること
		await waitFor(() => {
			const lastCallArgs = copyDatasetDialogSpy.mock.calls.at(-1)?.[0];
			expect(lastCallArgs?.open).toBe(false);
		});

		expect(onCloseCalls).toContain(false);
		expect(searchMock.searchResultFetchData).not.toHaveBeenCalled();
	});

	test("CopyDatasetDialog onClose(true) で再フェッチ呼び出し", async () => {
		const searchMock = baseSearchResultsMock();
		const onCloseCalls: boolean[] = [];
		// biome-ignore lint/suspicious/noExplicitAny: <explanation>
		copyDatasetDialogSpy.mockImplementation((props: any) => {
			return props.open ? (
				<div data-testid="copy-dialog-open">
					<button
						type="button"
						onClick={() => {
							props.onClose(true);
							onCloseCalls.push(true);
						}}
					>
						CLOSE_TRUE
					</button>
				</div>
			) : (
				<div data-testid="copy-dialog-closed" />
			);
		});

		useSearchResultsSpy.mockReturnValue(searchMock);
		useSourceListSpy.mockReturnValue(baseSourceListMock);
		useDeleteDatasetSpy.mockReturnValue(makeDeleteHookMock());
		useCopyDatasetSpy.mockReturnValue(copyDatasetMock);

		render(<DatasetDataGrid />);
		const row = screen
			.getByText("dataset-1")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(row);
		fireEvent.click(screen.getByText("Copy"));

		fireEvent.click(screen.getByText("CLOSE_TRUE"));

		await waitFor(() => {
			expect(searchMock.searchResultFetchData).toHaveBeenCalledTimes(1);
			const lastCallArgs = copyDatasetDialogSpy.mock.calls.at(-1)?.[0];
			expect(lastCallArgs?.open).toBe(false);
		});
		expect(onCloseCalls).toContain(true);
	});
});
