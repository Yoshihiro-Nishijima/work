import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as ToastModule from "~/components/elements/Toast";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";

// SizedContainer モック (ResizeObserver エラー回避のため即座に children 描画)
vi.mock("~/components/elements/SizedContainer", () => ({
	SizedContainer: ({ children }: { children: React.ReactNode }) => children,
}));

// ColumnAndFilterToolBar と sortToolTipText をモック(仕様変更に強くする)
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

import { getToolData } from "~/features/job-manager-info/api/getToolData";
import { ToolDataDataGrid } from "~/features/job-manager-info/components/ToolDataDataGrid";
import * as useDeleteToolDataHook from "~/features/job-manager-info/hooks/useDeleteToolData";
import * as useSearchResults from "~/features/job-manager-info/hooks/useSearchResults";
import { DEFAULT_SORT } from "~/features/job-manager-info/hooks/useSearchResults";
import * as useToolDataGridState from "~/features/job-manager-info/hooks/useToolDataGridState";
import {
	type Pagination,
	type ToolData,
	toGridSortModel,
} from "~/features/job-manager-info/types";
import { toLocalDateStr } from "~/utils/formatter";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

const useToolDataGridStateSpy = vi.spyOn(
	useToolDataGridState,
	"useToolDataGridState",
);
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);
const toolDataGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 10 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useToolDataGridStateSpy.mockReturnValue(toolDataGridState);

// ===== Helpers =============================================================
function buildToolData(
	name: string,
	overrides: Partial<ToolData> = {},
): ToolData {
	return {
		name,
		executionDate: 1668580200,
		class: name.replace(/^.*_/, "class_"),
		idw: "idw",
		idp: "idp",
		recipe: "recipe",
		port: "A",
		slotNo: 1,
		lotID: "",
		processID: "",
		operator: "",
		comment: "",
		imageNum: 1,
		diskSize: 0,
		isLocked: 0,
		...overrides,
	};
}

function generateTestDataList(
	total: number,
	limit: number,
): { total: number; datalist: ToolData[] } {
	const actualCount = Math.min(total, limit);
	const list: ToolData[] = [];
	for (let i = 1; i <= actualCount; i++) {
		list.push(buildToolData(`tool_${i}`, { class: `Sample_Class${i}` }));
	}
	return { total, datalist: list };
}

function mockSearchResults(
	list: ToolData[],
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
const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
const useDeleteToolDataSpy = vi.spyOn(
	useDeleteToolDataHook,
	"useDeleteToolData",
);
const toastSpy = vi.spyOn(ToastModule, "Toast");

// ===== Lifecycle ===========================================================
afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

// ===== Rendering & Basic Interaction Tests =================================
describe("ToolDataDataGrid 基本レンダリング", () => {
	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		mockSearchResults([], { page: 0, pageSize: 10 });
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn(),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData: vi.fn(),
		});

		// Act: コンポーネントをレンダリング
		render(<ToolDataDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"toolDataDataGrid",
		);
	});

	test("0件", () => {
		// Arrange
		mockSearchResults([], { page: 1, pageSize: 1 });

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		expect(screen.queryByText("class_1")).toBeNull();
		expect(useSearchResultsSpy).toHaveBeenCalledWith(
			getToolData,
			undefined,
			DEFAULT_SORT,
			toolDataGridState.pagination,
			undefined,
		);
	});

	test("1件", () => {
		// Arrange
		const list = [buildToolData("tool_01", { class: "Sample_Class1" })];
		mockSearchResults(list, { page: 0, pageSize: 10 });

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		expect(screen.queryByText("Sample_Class1")).not.toBeNull();
		expect(screen.queryByText("Sample_Class2")).toBeNull();
	});

	test("2件", () => {
		// Arrange
		const list = [
			buildToolData("tool_01", { class: "Sample_Class1" }),
			buildToolData("tool_02", { class: "Sample_Class2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 10 });

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		expect(screen.queryByText("Sample_Class1")).not.toBeNull();
		expect(screen.queryByText("Sample_Class2")).not.toBeNull();
	});

	test("11件ページング表示", () => {
		// Arrange
		const pageSize = 10;
		const { datalist: list, total } = generateTestDataList(11, pageSize);
		mockSearchResults(list, { page: 0, pageSize }, total);

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		expect(
			screen.queryByText(new RegExp(`${pageSize} of ${total}`)),
		).not.toBeNull();
		expect(screen.queryByText(`Sample_Class${total}`)).toBeNull();
	});
});

// ===== Context Menu Tests ==================================================
describe("ToolDataDataGrid コンテキストメニュー", () => {
	test("右クリックでメニュー表示", async () => {
		// Arrange
		const { datalist: list, total } = generateTestDataList(3, 10);
		mockSearchResults(list, { page: 0, pageSize: 10 }, total);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("Sample_Class2"),
		});

		// Assert
		expect(screen.getByText("Delete")).toBeDefined();
		expect(screen.getByText("Lock")).toBeDefined();
	});
});

// ===== Delete Menu Tests ===================================================
describe("ToolDataDataGrid Delete", () => {
	test("即削除成功", async () => {
		// Arrange
		const { datalist: list, total } = generateTestDataList(3, 50);
		mockSearchResults(list, { page: 0, pageSize: 50 }, total);
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("Sample_Class2"),
		});
		await user.click(screen.getByText("Delete"));

		// ダイアログ確認
		const confirmButton = await screen.findByRole("button", { name: "DELETE" });
		await user.click(confirmButton);

		// Assert
		expect(deleteToolData).toHaveBeenCalledWith(["tool_2"]);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.trigger.isOpen).toBe(true);
		expect(toastProps.severity).toBe("success");
		expect(toastProps.message).toBe("Delete succeeded.");
	});

	test("Cancelで未削除", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1" }),
			buildToolData("tool2", { class: "c2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));
		await user.click(screen.getByText("Cancel"));

		// Assert
		expect(deleteToolData).not.toHaveBeenCalled();
	});

	test("deleteToolData エラー", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1" }),
			buildToolData("tool2", { class: "c2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteToolData = vi.fn().mockResolvedValue("delete fail");
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));
		const confirmButton = await screen.findByRole("button", { name: "DELETE" });
		await user.click(confirmButton);

		// Assert
		expect(deleteToolData).toHaveBeenCalledWith(["tool1"]);
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("delete fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("単一選択・ロック済み行右クリック -> Deleteメニューが非活性", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 0 }),
			buildToolData("tool2", { class: "c2", isLocked: 1 }),
			buildToolData("tool3", { class: "c3", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c2"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// disabledはaria-disabledで確認
		expect(deleteMenu.getAttribute("aria-disabled")).not.toBeNull();
	});

	test("単一選択・未ロック行右クリック -> Deleteメニューが活性", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 0 }),
			buildToolData("tool2", { class: "c2", isLocked: 1 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// disabledでないことを確認
		expect(deleteMenu.getAttribute("aria-disabled")).toBeNull();
	});

	test("複数選択・ロック済み右クリック -> Deleteメニューが活性", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 1 }),
			buildToolData("tool2", { class: "c2", isLocked: 1 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		// 複数選択
		fireEvent.click(screen.getByText("c1"));
		fireEvent.click(screen.getByText("c2"), { ctrlKey: true });

		// 選択済み行を右クリック
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});

		// Assert
		const deleteMenu = screen.getByRole("menuitem", { name: "Delete" });
		expect(deleteMenu).toBeDefined();
		// 複数選択時は常に活性
		expect(deleteMenu.getAttribute("aria-disabled")).toBeNull();
	});
});

// ===== Lock / Unlock Menu Tests ============================================
describe("ToolDataDataGrid Lock/Unlock", () => {
	test("未ロック行右クリックで Lock メニュー表示し lockToolData 呼び出し", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 0 }),
			buildToolData("tool2", { class: "c2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockToolData = vi.fn().mockResolvedValue(undefined);
		const unlockToolData = vi.fn().mockResolvedValue(undefined);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData,
			unlockToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		const lockMenu = screen.getByText("Lock");
		expect(lockMenu).toBeDefined();
		await user.click(lockMenu);

		// Assert
		expect(lockToolData).toHaveBeenCalledWith("tool1");
		expect(unlockToolData).not.toHaveBeenCalled();
	});

	test("ロック済み行右クリックで Unlock メニュー表示し unlockToolData 呼び出し", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 1 }),
			buildToolData("tool2", { class: "c2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockToolData = vi.fn().mockResolvedValue(undefined);
		const unlockToolData = vi.fn().mockResolvedValue(undefined);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData,
			unlockToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		const unlockMenu = screen.getByText("Unlock");
		expect(unlockMenu).toBeDefined();
		await user.click(unlockMenu);

		// Assert
		expect(unlockToolData).toHaveBeenCalledWith("tool1");
		expect(lockToolData).not.toHaveBeenCalled();
	});

	test("Lock 失敗でエラートースト表示", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 0 }),
			buildToolData("tool2", { class: "c2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockToolData = vi.fn().mockResolvedValue("lock fail");
		const unlockToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData,
			unlockToolData,
			deleteToolData: vi.fn(),
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		const lockMenu = screen.getByText("Lock");
		await user.click(lockMenu);

		// Assert
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("lock fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("Unlock 失敗でエラートースト表示", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 1 }),
			buildToolData("tool2", { class: "c2", isLocked: 0 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockToolData = vi.fn().mockResolvedValue(undefined);
		const unlockToolData = vi.fn().mockResolvedValue("unlock fail");
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData,
			unlockToolData,
			deleteToolData: vi.fn(),
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		const unlockMenu = screen.getByText("Unlock");
		await user.click(unlockMenu);

		// Assert
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe("unlock fail");
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
	});

	test("複数選択時は Lock/Unlock メニュー非表示", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1", isLocked: 0 }),
			buildToolData("tool2", { class: "c2", isLocked: 1 }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const lockToolData = vi.fn();
		const unlockToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData,
			unlockToolData,
			deleteToolData: vi.fn(),
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);

		// tool1 選択
		fireEvent.click(screen.getByText("c1"));

		// ctrl+click で tool2 追加選択
		fireEvent.click(screen.getByText("c2"), { ctrlKey: true });

		// 選択中 tool2 を右クリック (複数選択状態)
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c2"),
		});

		// Assert
		expect(screen.queryByText("Lock")).toBeNull();
		expect(screen.queryByText("Unlock")).toBeNull();
		expect(screen.queryByText("Delete")).not.toBeNull();
	});
});

// ===== Multi-selection Delete Priority ====================================
describe("ToolDataDataGrid Delete Multi-selection 優先度", () => {
	test("複数選択 + 選択内行右クリック -> 全選択対象削除", async () => {
		// Arrange
		const { datalist: list, total } = generateTestDataList(3, 50);
		mockSearchResults(list, { page: 0, pageSize: 50 }, total);
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);

		// 最初の行クリック (単独選択)
		fireEvent.click(screen.getByText("Sample_Class1"));

		// ctrlKey付きクリックで複数選択
		fireEvent.click(screen.getByText("Sample_Class2"), { ctrlKey: true });

		// 選択内の Sample_Class2 を右クリック
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("Sample_Class2"),
		});
		await user.click(screen.getByText("Delete"));
		const deleteButton = await screen.findByRole("button", { name: "DELETE" });
		await user.click(deleteButton);

		// Assert
		expect(deleteToolData).toHaveBeenCalledWith(["tool_1", "tool_2"]);
	});

	test("複数選択 + 非選択行右クリック -> 右クリック行のみ削除", async () => {
		// Arrange
		const { datalist: list, total } = generateTestDataList(3, 50);
		mockSearchResults(list, { page: 0, pageSize: 50 }, total);
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			getResultsByToolData: vi.fn().mockResolvedValue([]),
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>DeleteToast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		fireEvent.click(screen.getByText("Sample_Class1"));
		fireEvent.click(screen.getByText("Sample_Class2"), { ctrlKey: true });

		// 非選択 Sample_Class3 を右クリック -> 単独対象化
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("Sample_Class3"),
		});
		await user.click(screen.getByText("Delete"));
		const deleteButton = await screen.findByRole("button", { name: "DELETE" });
		await user.click(deleteButton);

		// Assert
		expect(deleteToolData).toHaveBeenCalledWith(["tool_3"]);
	});
});

// ===== Two-stage Delete Confirmation Tests =====================================
describe("ToolDataDataGrid 2段階削除確認フロー", () => {
	test("getResultsByToolData が Result 一覧を返す場合、2段階確認ダイアログを表示", async () => {
		// Arrange
		const list = [
			buildToolData("tool1", { class: "c1" }),
			buildToolData("tool2", { class: "c2" }),
		];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const mockResults = [
			{
				name: "result1",
				executionDate: 1668580200,
				jobType: "Training",
				class: "ResultClass1",
				idw: "idw1",
				recipe: "recipe1",
			},
		];
		const getResultsByToolData = vi.fn().mockResolvedValue(mockResults);
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>Toast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// Assert - 確認ダイアログ1が表示される(UI反映を待つ)
		await screen.findByRole("dialog");
		expect(getResultsByToolData).toHaveBeenCalledWith(
			expect.arrayContaining(["tool1"]),
		);

		// Act - 確認ダイアログ1でOK押下
		const okButtons = screen.getAllByText("DELETE");
		await user.click(okButtons[0]);

		// Assert - 確認ダイアログ2が表示される
		await screen.findByText(/Please confirm that you wish to delete it/);

		// Act - 確認ダイアログ2でOK押下
		// ダイアログ遷移後のDELETEボタンを取得
		const finalOk = await screen.findByRole("button", { name: "DELETE" });
		await user.click(finalOk);

		// Assert - 削除が実行される
		await waitFor(
			() => {
				expect(deleteToolData).toHaveBeenCalledWith(["tool1"]);
			},
			{ timeout: 3000 },
		);
	});

	test("確認ダイアログ2でCancelを押下すると削除がキャンセルされる", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const mockResults = [
			{
				name: "result1",
				executionDate: 1668580200,
				jobType: "Training",
				class: "ResultClass1",
				idw: "idw1",
				recipe: "recipe1",
			},
		];
		const getResultsByToolData = vi.fn().mockResolvedValue(mockResults);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// 確認ダイアログ1でOK押下
		const firstOk = await screen.findByRole("button", { name: "DELETE" });
		await user.click(firstOk);

		// 確認ダイアログ2が表示されるのを待つ
		await screen.findByText(/Please confirm that you wish to delete it/);

		// 確認ダイアログ2でCancel押下
		const cancelButton = screen.getByRole("button", { name: "Cancel" });
		await user.click(cancelButton);

		// Assert - 削除が実行されない
		expect(deleteToolData).not.toHaveBeenCalled();
	});

	test("確認ダイアログ1のdialogContentに正しいメッセージが表示される", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const mockResults = [
			{
				name: "result1",
				executionDate: 1668580200,
				jobType: "Training",
				class: "ResultClass1",
				idw: "idw1",
				recipe: "recipe1",
			},
		];
		const getResultsByToolData = vi.fn().mockResolvedValue(mockResults);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// Assert - 確認ダイアログ1のdialogContentを検証
		// ダイアログ要素を取得して、その中だけで検証
		const dialog = await screen.findByRole("dialog");
		await within(dialog).findByText(
			/The following Result Data associated with the Tool Data will be deleted/,
		);
		expect(
			within(dialog).getByText(/Please confirm that you wish to process it/),
		).toBeDefined();
		// Result Infoの全フィールドを検証
		expect(
			within(dialog).getByText(
				new RegExp(toLocalDateStr(mockResults[0].executionDate)),
			),
		).toBeDefined();
		expect(
			within(dialog).getByText(new RegExp(mockResults[0].jobType)),
		).toBeDefined();
		expect(
			within(dialog).getByText(new RegExp(mockResults[0].class)),
		).toBeDefined();
		expect(
			within(dialog).getByText(new RegExp(mockResults[0].idw)),
		).toBeDefined();
		expect(
			within(dialog).getByText(new RegExp(mockResults[0].recipe)),
		).toBeDefined();
	});

	test("確認ダイアログ2のdialogContentに正しいメッセージが表示される", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const getResultsByToolData = vi.fn().mockResolvedValue([]);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// Assert - 確認ダイアログ2のdialogContentを検証
		// ダイアログ要素を取得して、その中だけで検証
		const dialog = await screen.findByRole("dialog");
		await within(dialog).findByText(
			/Please confirm that you wish to delete it/,
		);
		expect(
			within(dialog).getByText(
				/Most features \(e\.g\. RE-EXECUTE, Integrated Viewer\) will no longer be available/,
			),
		).toBeDefined();
	});

	test("getResultsByToolData が空配列を返す場合、即座に2段階目ダイアログを表示", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const getResultsByToolData = vi.fn().mockResolvedValue([]);
		const deleteToolData = vi.fn().mockResolvedValue(undefined);
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>Toast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// Assert - 確認ダイアログ1をスキップして、直接確認ダイアログ2が表示される(UI反映を待つ)
		const dialog2Message = await screen.findByText(
			/Please confirm that you wish to delete it/,
		);
		expect(getResultsByToolData).toHaveBeenCalledWith(
			expect.arrayContaining(["tool1"]),
		);
		expect(
			screen.queryByText(
				/The following Result Data associated with the Tool Data will be deleted/,
			),
		).toBeNull();
		expect(dialog2Message).toBeDefined();
	});

	test("getResultsByToolData がエラーメッセージを返す場合、エラートーストを表示", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const errorMsg = "Failed to fetch results";
		const getResultsByToolData = vi.fn().mockResolvedValue(errorMsg);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		toastSpy.mockReturnValue(<div>Toast</div>);
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// Assert - エラートーストが表示され、削除は実行されない
		await waitFor(() => {
			expect(getResultsByToolData).toHaveBeenCalledWith(
				expect.arrayContaining(["tool1"]),
			);
		});
		const toastProps = toastSpy.mock.calls.at(-1)?.[0];
		expect(toastProps).toBeDefined();
		if (!toastProps) throw new Error("toastProps undefined");
		expect(toastProps.message).toBe(errorMsg);
		expect(toastProps.severity).toBe("error");
		expect(toastProps.trigger.isOpen).toBe(true);
		expect(deleteToolData).not.toHaveBeenCalled();
	});

	test("確認ダイアログ1でCancelを押下すると削除がキャンセルされる", async () => {
		// Arrange
		const list = [buildToolData("tool1", { class: "c1" })];
		mockSearchResults(list, { page: 0, pageSize: 50 });
		const mockResults = [
			{
				name: "result1",
				executionDate: 1668580200,
				jobType: "Training",
				class: "ResultClass1",
				idw: "idw1",
				recipe: "recipe1",
			},
		];
		const getResultsByToolData = vi.fn().mockResolvedValue(mockResults);
		const deleteToolData = vi.fn();
		useDeleteToolDataSpy.mockReturnValue({
			lockToolData: vi.fn(),
			unlockToolData: vi.fn(),
			getResultsByToolData,
			deleteToolData,
		});
		const user = userEvent.setup();

		// Act
		render(<ToolDataDataGrid />);
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("c1"),
		});
		await user.click(screen.getByText("Delete"));

		// 確認ダイアログ1でCancel押下
		const cancelButton = screen.getByText("Cancel");
		await user.click(cancelButton);

		// Assert - 削除が実行されない
		expect(deleteToolData).not.toHaveBeenCalled();
	});
});

// ===== Header / Menu / Column Presence ==========================================
describe("ToolDataDataGrid ヘッダーメニュー/カラム存在確認", () => {
	test("ツールバー(モック)表示とカラムメニュー非表示の確認", () => {
		// Arrange
		mockSearchResults([], { page: 0, pageSize: 10 });

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		// カラムメニューが非表示
		expect(
			document.getElementsByClassName("MuiDataGrid-menuIconButton")[0],
		).not.toBeDefined();
		// カスタムツールバー(モック)が表示されていること
		expect(screen.queryByTestId("column-filter-toolbar")).toBeDefined();

		// ソートアイコンのアクセシブル名(aria-label)がモックロケールどおりであること
		expect(screen.queryAllByLabelText("MockSort")).toBeDefined();
	});

	test("カラム定義の確認", () => {
		// Arrange
		mockSearchResults([], { page: 0, pageSize: 10 });

		// Act
		render(<ToolDataDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "isLocked", headerText: "" },
			{ field: "executionDate", headerText: "Execution Date" },
			{ field: "class", headerText: "Class" },
			{ field: "idw", headerText: "IDW" },
			{ field: "idp", headerText: "IDP" },
			{ field: "recipe", headerText: "Recipe" },
			{ field: "port", headerText: "Port" },
			{ field: "slotNo", headerText: "Slot" },
			{ field: "lotID", headerText: "Lot ID" },
			{ field: "processID", headerText: "Process ID" },
			{ field: "operator", headerText: "Operator" },
			{ field: "comment", headerText: "Comment" },
			{ field: "imageNum", headerText: "Images" },
			{ field: "diskSize", headerText: "DiskSize" },
			{ field: "name", headerText: "ToolData" },
		]);
		// 検証用のカラム定義を取得
		const { headers } = getDataGridColumns(screen);
		// 初期ソート(executionDate desc)を検証
		expect(getColumnSort(headers, "executionDate")).toBe("descending");
	});
});
