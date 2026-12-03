import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as ToastModule from "~/components/elements/Toast";
import { getAnalysisViewerURL, getIntegratedViewerURL } from "~/config";
import { getResults } from "~/features/job-manager-info/api/getResults";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";

// SizedContainer モック (ResizeObserver エラー回避のため即座に children 描画)
vi.mock("~/components/elements/SizedContainer", () => ({
	SizedContainer: ({ children }: { children: React.ReactNode }) => children,
}));
// ColumnAndFilterToolBar と sortToolTipText をモック（仕様変更に強くする）
vi.mock("~/components/elements", async () => {
	const actual = await vi.importActual<typeof import("~/components/elements")>(
		"~/components/elements",
	);
	return {
		...actual,
		ColumnAndFilterToolBar: () => (
			<div data-testid="column-filter-toolbar">Mocked Toolbar</div>
		),
		sortToolTipText: { columnHeaderSortIconLabel: "MockSort" },
	};
});
import * as reupload from "~/features/job-manager-info/api/re-upload";
import * as ReUploadToasts from "~/features/job-manager-info/components/ReUploadToasts";
// component & hooks
import { ResultsDataGrid } from "~/features/job-manager-info/components/ResultsDataGrid";
import * as useDeleteResultHook from "~/features/job-manager-info/hooks/useDeleteResult";
import * as useResultsGridState from "~/features/job-manager-info/hooks/useResultsGridState";
import * as useSearchResults from "~/features/job-manager-info/hooks/useSearchResults";
import { DEFAULT_SORT } from "~/features/job-manager-info/hooks/useSearchResults";
import * as useSelectedJobInfo from "~/features/job-manager-info/hooks/useSelectedJobInfo";

import {
	type Pagination,
	type Result,
	toGridSortModel,
} from "~/features/job-manager-info/types";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

const useResultsGridStateSpy = vi.spyOn(
	useResultsGridState,
	"useResultsGridState",
);
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);
const resultsGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 10 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useResultsGridStateSpy.mockReturnValue(resultsGridState);

// ===== Helpers =============================================================
function buildResult(name: string, overrides: Partial<Result> = {}): Result {
	return {
		name,
		toolData: "toolData1",
		status: 0,
		processTime: 10,
		executionDate: 1111111111,
		reExecuted: 0,
		class: "cls",
		idw: "idw",
		idp: "idp",
		recipe: name.replace(/^.*matching/, "unique"),
		port: "A",
		slotNo: 1,
		lotID: "",
		processID: "",
		jobType: "Trainable D2DB",
		operator: "",
		comment: "",
		imageNum: 1,
		error: "",
		diskSize: 0,
		isLocked: 0,
		...overrides,
	};
}

function generateTestDataList(
	total: number,
	limit: number,
): { total: number; datalist: Result[] } {
	const actualCount = Math.min(total, limit);
	const list: Result[] = [];
	for (let i = 1; i < actualCount + 1; i++) {
		list.push(
			buildResult(
				`20221116_153000_yamasaki_Unique001_matching${(`0${i}`).slice(-2)}`,
				{ reExecuted: 1, recipe: `unique${i}` },
			),
		);
	}
	return { total, datalist: list };
}

function mockSelectedJobInfo() {
	const ret = {
		selectedToolDataJobName: "",
		setSelectedToolDataJobName: vi.fn(),
		selectedResultsJobName: "",
		setSelectedResultsJobName: vi.fn(),
		selectedDesignJobName: "",
		setSelectedDesignJobName: vi.fn(),
		selectedNodeJobName: "",
		setSelectedNodeJobName: vi.fn(),
	};
	useSelectedJobInfoSpy.mockReturnValue(ret);
	return ret;
}

function mockSearchResults(
	list: Result[],
	pagination: Pagination,
	total?: number,
) {
	useSearchResultsSpy.mockReturnValue({
		total: total ?? list.length,
		datalist: list,
		pagination,
		setPagination: vi.fn(),
		setSort: vi.fn(),
		setFilter: vi.fn(),
		searchResultFetchData: vi.fn(),
	});
}

// ===== Spies ===============================================================
const useSelectedJobInfoSpy = vi.spyOn(
	useSelectedJobInfo,
	"useSelectedJobInfo",
);
const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
const useDeleteResultSpy = vi.spyOn(useDeleteResultHook, "useDeleteResult");
const reuploadSpy = vi.spyOn(reupload, "reupload");
const reUploadToastsSpy = vi.spyOn(ReUploadToasts, "ReUploadToasts");
const toastSpy = vi.spyOn(ToastModule, "Toast");

// ===== Lifecycle ===========================================================
afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

// ===== Rendering & Basic Interaction Tests =================================
describe("ResultsDataGrid 基本レンダリング", () => {
	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		mockSelectedJobInfo();
		mockSearchResults([], { page: 0, pageSize: 10 });
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			checkLastResults: vi.fn(),
			deleteResults: vi.fn(),
		});

		// Act: コンポーネントをレンダリング
		render(<ResultsDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"resultsDataGrid",
		);
	});

	test("0件", () => {
		mockSelectedJobInfo();
		mockSearchResults([], { page: 1, pageSize: 1 });
		render(<ResultsDataGrid />);
		expect(screen.queryByText("unique1")).toBeNull();
		// 行はヘッダーのみ (MUI DataGrid は header row + no rows overlay の可能性)
		// 少なくともデータセル unique1 が存在しないことを確認済み。
		expect(useSearchResultsSpy).toHaveBeenCalledWith(
			getResults,
			undefined,
			DEFAULT_SORT,
			resultsGridState.pagination,
			undefined,
		);
	});

	test("1件", () => {
		mockSelectedJobInfo();
		const total = 1;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		render(<ResultsDataGrid />);
		expect(screen.queryByText("unique1")).not.toBeNull();
		expect(screen.queryByText("unique2")).toBeNull();
	});

	test("2件", () => {
		mockSelectedJobInfo();
		const total = 2;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		render(<ResultsDataGrid />);
		expect(screen.queryByText("unique2")).not.toBeNull();
		expect(screen.queryByText("unique1")).not.toBeNull();
	});

	test("11件ページング表示", () => {
		mockSelectedJobInfo();
		const total = 11;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		render(<ResultsDataGrid />);
		expect(
			screen.queryByText(new RegExp(`${pagination.pageSize} of ${total}`)),
		).not.toBeNull();
		expect(screen.queryByText(`unique${total}`)).toBeNull();
	});
});

// ===== Context Menu Tests (Viewers & ADC) ==================================
describe("ResultsDataGrid コンテキストメニュー Viewer/ADC", () => {
	test("Integrated Viewer 起動", async () => {
		mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});
		const menuItem = screen.getByText("Integrated Viewer");
		await user.click(menuItem);
		expect(menuItem).toBeDefined();
		expect(openSpy).toHaveBeenCalledWith(getIntegratedViewerURL(list[1].name));
	});

	test("Analysis ViewerをResult名付きURLで別タブ起動しメニュー順を維持", async () => {
		mockSelectedJobInfo();
		const { datalist: list } = generateTestDataList(3, 10);
		mockSearchResults(list, { page: 0, pageSize: 10 });
		const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});

		const menuItems = screen
			.getAllByRole("menuitem")
			.map((item) => item.textContent);
		expect(menuItems.indexOf("Analysis Viewer")).toBe(
			menuItems.indexOf("Integrated Viewer") + 1,
		);
		expect(menuItems.indexOf("Result Viewer")).toBe(
			menuItems.indexOf("Analysis Viewer") + 1,
		);
		await user.click(screen.getByRole("menuitem", { name: "Analysis Viewer" }));
		expect(openSpy).toHaveBeenCalledWith(getAnalysisViewerURL(list[1].name), "_blank");
	});

	test("Result Viewer 起動", async () => {
		mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		window.open = vi.fn();
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});
		const rv = screen.getByText("Result Viewer");
		await user.click(rv);
		expect(rv).toBeDefined();
	});

	test("ADC - Annotation 活性", async () => {
		mockSelectedJobInfo();
		const total = 2;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique1"),
		});
		const item = screen.getByText("ADC - Annotation");
		expect(item.getAttribute("aria-disabled")).toBeNull();
	});

	test("ADC - Annotation 非活性", async () => {
		mockSelectedJobInfo();
		const total = 2;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		// 非活性条件
		list[0].jobType = "Matching";
		mockSearchResults(list, pagination, responseTotal);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique1"),
		});
		const item = screen.getByText("ADC - Annotation");
		expect(item.getAttribute("aria-disabled")).not.toBeNull();
	});
});

// ===== Re-upload Tests =====================================================
describe("ResultsDataGrid Re-upload", () => {
	test("Re-upload 1 成功", async () => {
		mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		reuploadSpy.mockResolvedValue("");
		reUploadToastsSpy.mockReturnValue(<div>ReUploadToasts</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});
		await user.click(screen.getByText("Re-upload 1"));
		// トースト描画を待機
		await screen.findByText("ReUploadToasts");
		const toastProps = reUploadToastsSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.successOpened).toBe(true);
		expect(toastProps.failureOpened).toBe(false);
	});

	test("Re-upload 1 APIエラー(正常応答内)", async () => {
		mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		reuploadSpy.mockResolvedValue("error");
		reUploadToastsSpy.mockReturnValue(<div>ReUploadToasts</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});
		await user.click(screen.getByText("Re-upload 1"));
		await screen.findByText("ReUploadToasts");
		const toastProps = reUploadToastsSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.failureText).toBe("error");
		expect(toastProps.successOpened).toBe(false);
	});

	test("Re-upload 1 Promise reject", async () => {
		mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		reuploadSpy.mockRejectedValue(new Error("error"));
		reUploadToastsSpy.mockReturnValue(<div>ReUploadToasts</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("unique2"),
		});
		await user.click(screen.getByText("Re-upload 1"));
		await screen.findByText("ReUploadToasts");
		const toastProps = reUploadToastsSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.failureText).toBe("failed to execute re-upload");
		expect(toastProps.failureOpened).toBe(true);
	});
});

// ===== Delete Menu & Cascade Tests ========================================
describe("ResultsDataGrid Delete", () => {
	test("ToolDataなし: 即削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
			buildResult("res3", { recipe: "r3" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r2"),
		});
		await user.click(screen.getByText("Delete"));
		expect(checkLastResults).toHaveBeenCalledWith(["res2"]);
		expect(deleteResults).toHaveBeenCalledWith(["res2"]);
		// トースト成功: open=true, severity=success
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.trigger.isOpen).toBe(true);
		expect(toastProps.severity).toBe("success");
		expect(toastProps.message).toBe("Delete succeeded.");
	});

	test("ToolDataあり: ダイアログ経由削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue(["td1"]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		await user.click(screen.getByText("Delete"));
		const okButton = screen.getByText("Delete Both");
		await user.click(okButton);
		expect(deleteResults).toHaveBeenCalledWith(["res1"]);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.trigger.isOpen).toBe(true);
		expect(toastProps.severity).toBe("success");
		expect(toastProps.message).toBe("Delete succeeded.");
	});

	test("ToolDataあり: Cancelで未削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue(["td1"]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		await user.click(screen.getByText("Delete"));
		await user.click(screen.getByText("Cancel"));
		expect(deleteResults).not.toHaveBeenCalled();
	});

	test("checkLastResults エラー -> 未削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue("error message");
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		await user.click(screen.getByText("Delete"));
		expect(deleteResults).not.toHaveBeenCalled();
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("error message");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("deleteResults エラー -> 未削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue("delete fail");
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		await user.click(screen.getByText("Delete"));
		expect(deleteResults).toHaveBeenCalledWith(["res1"]);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("delete fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("単一選択・ロック済み行右クリック -> Deleteメニューが非活性", async () => {
		// Arrange
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 0 }),
			buildResult("res2", { recipe: "r2", isLocked: 1 }),
			buildResult("res3", { recipe: "r3", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();

		// Act
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r2"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// disabledはaria-disabledで確認
		expect(deleteMenu.getAttribute("aria-disabled")).not.toBeNull();
	});

	test("単一選択・未ロック行右クリック -> Deleteメニューが活性", async () => {
		// Arrange
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 0 }),
			buildResult("res2", { recipe: "r2", isLocked: 1 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();

		// Act
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// disabledでないことを確認
		expect(deleteMenu.getAttribute("aria-disabled")).toBeNull();
	});

	test("複数選択・一部ロック済み右クリック -> Deleteメニューが活性", async () => {
		// Arrange
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 1 }),
			buildResult("res2", { recipe: "r2", isLocked: 0 }),
			buildResult("res3", { recipe: "r3", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();

		// Act
		render(<ResultsDataGrid />);
		// 複数選択
		fireEvent.click(screen.getByText("r1"));
		fireEvent.click(screen.getByText("r2"), { ctrlKey: true });

		// 選択済み行を右クリック
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// 複数選択時は常に活性
		expect(deleteMenu.getAttribute("aria-disabled")).toBeNull();
	});
});

// ===== Lock / Unlock Menu Tests ===========================================
describe("ResultsDataGrid Lock/Unlock", () => {
	test("未ロック行右クリックで Lock メニュー表示し lockResult 呼び出し", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 0 }),
			buildResult("res2", { recipe: "r2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockResult = vi.fn().mockResolvedValue(undefined);
		const unlockResult = vi.fn().mockResolvedValue(undefined);
		const deleteResults = vi.fn();
		const checkLastResults = vi.fn();
		useDeleteResultSpy.mockReturnValue({
			lockResult,
			unlockResult,
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		const lockMenu = screen.getByText("Lock");
		expect(lockMenu).toBeDefined();
		await user.click(lockMenu);
		expect(lockResult).toHaveBeenCalledWith("res1");
		expect(unlockResult).not.toHaveBeenCalled();
	});

	test("ロック済み行右クリックで Unlock メニュー表示し unlockResult 呼び出し", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 1 }),
			buildResult("res2", { recipe: "r2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockResult = vi.fn().mockResolvedValue(undefined);
		const unlockResult = vi.fn().mockResolvedValue(undefined);
		const deleteResults = vi.fn();
		const checkLastResults = vi.fn();
		useDeleteResultSpy.mockReturnValue({
			lockResult,
			unlockResult,
			deleteResults,
			checkLastResults,
		});
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		const unlockMenu = screen.getByText("Unlock");
		expect(unlockMenu).toBeDefined();
		await user.click(unlockMenu);
		expect(unlockResult).toHaveBeenCalledWith("res1");
		expect(lockResult).not.toHaveBeenCalled();
	});

	test("Lock 失敗でエラートースト表示", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 0 }),
			buildResult("res2", { recipe: "r2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockResult = vi.fn().mockResolvedValue("lock fail");
		const unlockResult = vi.fn().mockResolvedValue(undefined);
		useDeleteResultSpy.mockReturnValue({
			lockResult,
			unlockResult,
			deleteResults: vi.fn(),
			checkLastResults: vi.fn(),
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		const lockMenu = screen.getByText("Lock");
		await user.click(lockMenu);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("lock fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("Unlock 失敗でエラートースト表示", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 1 }),
			buildResult("res2", { recipe: "r2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockResult = vi.fn().mockResolvedValue(undefined);
		const unlockResult = vi.fn().mockResolvedValue("unlock fail");
		useDeleteResultSpy.mockReturnValue({
			lockResult,
			unlockResult,
			deleteResults: vi.fn(),
			checkLastResults: vi.fn(),
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r1"),
		});
		const unlockMenu = screen.getByText("Unlock");
		await user.click(unlockMenu);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("unlock fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("複数選択時は Lock/Unlock メニュー非表示", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1", isLocked: 0 }),
			buildResult("res2", { recipe: "r2", isLocked: 1 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockResult = vi.fn();
		const unlockResult = vi.fn();
		useDeleteResultSpy.mockReturnValue({
			lockResult,
			unlockResult,
			deleteResults: vi.fn(),
			checkLastResults: vi.fn().mockResolvedValue([]),
		});
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		// res1 選択
		fireEvent.click(screen.getByText("r1"));
		// ctrl+click で res2 追加選択
		fireEvent.click(screen.getByText("r2"), { ctrlKey: true });
		// 選択中 res2 を右クリック (複数選択状態)
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r2"),
		});
		expect(screen.queryByText("Lock")).toBeNull();
		expect(screen.queryByText("Unlock")).toBeNull();
	});
});

// ===== Multi-selection Delete Priority ====================================
describe("ResultsDataGrid Delete Multi-selection 優先度", () => {
	test("複数選択 + 選択内行右クリック -> 全選択対象削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
			buildResult("res3", { recipe: "r3" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		// 最初の行クリック (単独選択)
		fireEvent.click(screen.getByText("r1"));
		// ctrlKey付きクリックで複数選択
		fireEvent.click(screen.getByText("r2"), { ctrlKey: true });
		// 選択内の r2 を右クリック
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r2"),
		});
		await user.click(screen.getByText("Delete"));
		expect(checkLastResults).toHaveBeenCalledWith(["res1", "res2"]);
		expect(deleteResults).toHaveBeenCalledWith(["res1", "res2"]);
	});

	test("複数選択 + 非選択行右クリック -> 右クリック行のみ削除", async () => {
		mockSelectedJobInfo();
		const list = [
			buildResult("res1", { recipe: "r1" }),
			buildResult("res2", { recipe: "r2" }),
			buildResult("res3", { recipe: "r3" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteResults = vi.fn().mockResolvedValue(undefined);
		const checkLastResults = vi.fn().mockResolvedValue([]);
		useDeleteResultSpy.mockReturnValue({
			lockResult: vi.fn(),
			unlockResult: vi.fn(),
			deleteResults,
			checkLastResults,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		fireEvent.click(screen.getByText("r1"));
		fireEvent.click(screen.getByText("r2"), { ctrlKey: true });
		// 非選択 r3 を右クリック -> 単独対象化
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("r3"),
		});
		await user.click(screen.getByText("Delete"));
		expect(checkLastResults).toHaveBeenCalledWith(["res3"]);
		expect(deleteResults).toHaveBeenCalledWith(["res3"]);
	});
});

// ===== Selection Change ====================================================
describe("ResultsDataGrid 行選択", () => {
	test("行クリックで選択変更", async () => {
		const selected = mockSelectedJobInfo();
		const total = 3;
		const pagination: Pagination = { page: 0, pageSize: 10 };
		const { datalist: list, total: responseTotal } = generateTestDataList(
			total,
			pagination.pageSize,
		);
		mockSearchResults(list, pagination, responseTotal);
		const user = userEvent.setup();
		render(<ResultsDataGrid />);
		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("unique2"),
		});
		expect(selected.setSelectedResultsJobName).toBeCalledWith(list[1].name);
	});
});

// ===== Header / Menu Presence ==============================================
describe("ResultsDataGrid ヘッダーメニュー/カラム存在確認", () => {
	test("ツールバー（モック）表示とカラムメニュー非表示の確認", () => {
		// Arrange
		mockSelectedJobInfo();
		mockSearchResults([], { page: 0, pageSize: 10 });

		// Act
		render(<ResultsDataGrid />);

		// Assert
		// カラムメニューが非表示
		expect(
			document.getElementsByClassName("MuiDataGrid-menuIconButton")[0],
		).not.toBeDefined();
		// カスタムツールバー（モック）が表示されていること
		expect(screen.queryByTestId("column-filter-toolbar")).toBeDefined();
		// ソートアイコンのアクセシブル名（複数アイコン想定）
		expect(screen.queryAllByLabelText("MockSort")).toBeDefined();
	});

	test("カラム定義の確認", () => {
		// Arrange
		mockSelectedJobInfo();
		mockSearchResults([], { page: 0, pageSize: 10 });

		// Act
		render(<ResultsDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "status", headerText: "" },
			{ field: "isLocked", headerText: "" },
			{ field: "executionDate", headerText: "Execution Date" },
			{ field: "jobType", headerText: "Job Type" },
			{ field: "processTime", headerText: "Process Time" },
			{ field: "reExecuted", headerText: "Re-executed" },
			{ field: "imageNum", headerText: "Images" },
			{ field: "diskSize", headerText: "DiskSize" },
			{ field: "class", headerText: "Class" },
			{ field: "recipe", headerText: "Recipe" },
			{ field: "comment", headerText: "Comment" },
			{ field: "idw", headerText: "IDW" },
			{ field: "idp", headerText: "IDP" },
			{ field: "port", headerText: "Port" },
			{ field: "slotNo", headerText: "Slot" },
			{ field: "lotID", headerText: "Lot ID" },
			{ field: "processID", headerText: "Process ID" },
			{ field: "operator", headerText: "Operator" },
			{ field: "name", headerText: "Name" },
			{ field: "error", headerText: "Error" },
		]);

		// 初期ソート（executionDate desc）を検証
		const { headers } = getDataGridColumns(screen);
		expect(getColumnSort(headers, "executionDate")).toBe("descending");
	});
});
