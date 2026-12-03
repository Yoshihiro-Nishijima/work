import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as ProgressBar from "~/components/elements/ProgressBar";
import { CancelMenu } from "~/features/progress-monitor/components/CancelMenu";
import { JobProgressDataGrid } from "~/features/progress-monitor/components/JobProgressDataGrid";
import { ShowImagesMenu } from "~/features/progress-monitor/components/ShowImagesMenu";
import * as useJobProgressGridState from "~/features/progress-monitor/hooks/useJobProgressGridState";
import * as useJobProgressInfo from "~/features/progress-monitor/hooks/useJobProgressInfo";
import { splitProgressInfo } from "~/features/progress-monitor/hooks/useJobProgressInfo";
import type { JobProgressInfo } from "~/features/progress-monitor/types";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

// SizedContainer モック (ResizeObserver エラー回避のため即座に children 描画)
vi.mock("~/components/elements/SizedContainer", () => ({
	SizedContainer: ({ children }: { children: React.ReactNode }) => children,
}));

// DiskAvailableToolBarをmemo化に対応したモックに変更
vi.mock("~/features/progress-monitor/components/DiskAvailableToolBar", () => ({
	DiskAvailableToolBar: vi.fn(
		(props: {
			hiddenFilterButton?: boolean;
			additionalButton?: JSX.Element;
		}) => (
			<div data-testid="mock-disk-toolbar">
				ToolbarMock hiddenFilterButton={String(props.hiddenFilterButton)}{" "}
				hasAdditional={String(props.additionalButton != null)}
			</div>
		),
	),
}));

// ShowImagesMenuとCancelMenuをモック化（vi.mockの中で直接定義）
vi.mock("~/features/progress-monitor/components/ShowImagesMenu", () => ({
	ShowImagesMenu: vi.fn(({ onClose }: { onClose?: () => void }) => (
		<div data-testid="mock-show-images" onClick={onClose}>
			SHOW IMAGES
		</div>
	)),
}));

vi.mock("~/features/progress-monitor/components/CancelMenu", () => ({
	CancelMenu: vi.fn(({ onClose }: { onClose?: () => void }) => (
		<div data-testid="mock-cancel" onClick={onClose}>
			Cancel
		</div>
	)),
}));

const useJobProgressInfoSpy = vi.spyOn(
	useJobProgressInfo,
	"useJobProgressInfo",
);

const useJobProgressGridStateSpy = vi.spyOn(
	useJobProgressGridState,
	"useJobProgressGridState",
);
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);
const mockSetColumnVisibilityModel = vi.fn();
useJobProgressGridStateSpy.mockReturnValue({
	columnVisibilityModel: {},
	setColumnVisibilityModel: mockSetColumnVisibilityModel,
});

describe("JobProgressDataGrid 表示/挙動確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const progressBarSpy = vi.spyOn(ProgressBar, "ProgressBar");
	progressBarSpy.mockImplementation(({ value }: { value?: number }) => (
		<div>ProgressBar:{value ?? "-"}</div>
	));
	// 行由来の進捗 (value > 0) の ProgressBar 呼び出しのみカウント
	const countRowProgressBars = () =>
		progressBarSpy.mock.calls.filter(
			([arg]) => typeof arg.value === "number" && arg.value > 0,
		).length;

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos: [],
			rowSelection: [],
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx: vi.fn(),
			cancelable: false,
			cancel: vi.fn(),
		});

		// Act: コンポーネントをレンダリング
		render(<JobProgressDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"jobProgressDataGrid",
		);
	});

	test("toolbar slot に DiskAvailableToolBar が指定され hiddenFilterButton=true 追加ボタン含有を検証", () => {
		const jobProgressInfos: object[] = [];
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});

		render(<JobProgressDataGrid />);

		// vi.mockでモック化されたDiskAvailableToolBarの出力を確認
		const mockToolbar = screen.getByTestId("mock-disk-toolbar");
		expect(mockToolbar).not.toBeNull();

		// hiddenFilterButton=true と additionalButton == null の条件を確認
		expect(mockToolbar.textContent).toContain("hiddenFilterButton=true");
		expect(mockToolbar.textContent).toContain("hasAdditional=false");
	});
	test("空データ: 行が表示されず 行由来 ProgressBar 呼び出しなし", () => {
		const jobProgressInfos: object[] = [];
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});

		render(<JobProgressDataGrid />);
		expect(screen.queryByText("Running (1/10)")).toBeNull();
		// Toolbar(DiskAvailable) 由来は初期2回想定 (value=0) -> 行由来は 0 件
		expect(countRowProgressBars()).toBe(0);
	});

	test("1件データ: ステータス行 + 進捗行が表示され 行由来 ProgressBar 1回", () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});
		render(<JobProgressDataGrid />);
		expect(screen.queryByText("Running (1/10)")).not.toBeNull();
		expect(screen.queryByText("Running (5/10)")).toBeNull();
		// 進捗行 (2行目) の推定完了表示
		expect(screen.getByText("Estimated Completion:")).not.toBeNull();
		expect(countRowProgressBars()).toBe(1);
	});

	test("2件データ: 各ジョブ進捗行の ProgressBar 行由来 2回", () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
			{
				idx: 1,
				id: 2,
				name: "name2",
				status: "Running (5/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 5,
				progress: 80,
				estimatedFinishDate: 1670275168,
				cancelable: false,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});
		render(<JobProgressDataGrid />);
		expect(screen.queryByText("Running (1/10)")).not.toBeNull();
		expect(screen.queryByText("Running (5/10)")).not.toBeNull();
		expect(screen.getAllByText("Estimated Completion:").length).toBe(2);
		expect(countRowProgressBars()).toBe(2);
	});

	test("コンテキストメニュー: ShowImagesMenuとCancelMenuにonClose(handleClose)が渡される", async () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
			{
				idx: 1,
				id: 2,
				name: "name2",
				status: "Running (5/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 5,
				progress: 80,
				estimatedFinishDate: 1670275168,
				cancelable: false,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: testData[0],
			setSelectedJobProgressIdx,
			cancelable: true,
			cancel: vi.fn(),
		});

		render(<JobProgressDataGrid />);
		fireEvent.contextMenu(screen.getByText("Running (1/10)"));

		// ShowImagesMenuコンポーネントが表示されることを確認
		const showImagesMenu = screen.getByTestId("mock-show-images");
		expect(showImagesMenu).not.toBeNull();

		// CancelMenuコンポーネントも表示されることを確認
		const cancelMenu = screen.getByTestId("mock-cancel");
		expect(cancelMenu).not.toBeNull();

		// ShowImagesMenuとCancelMenuにonCloseが渡されていることを確認
		expect(ShowImagesMenu).toHaveBeenCalled();
		const showImagesMenuCalls = vi.mocked(ShowImagesMenu).mock.calls;
		const showImagesMenuLastCall =
			showImagesMenuCalls[showImagesMenuCalls.length - 1];
		expect(showImagesMenuLastCall[0]).toHaveProperty("onClose");
		expect(typeof showImagesMenuLastCall[0].onClose).toBe("function");

		expect(CancelMenu).toHaveBeenCalled();
		const cancelMenuCalls = vi.mocked(CancelMenu).mock.calls;
		const cancelMenuLastCall = cancelMenuCalls[cancelMenuCalls.length - 1];
		expect(cancelMenuLastCall[0]).toHaveProperty("onClose");
		expect(typeof cancelMenuLastCall[0].onClose).toBe("function");
	});

	test("コンテキストメニュー: onClose呼び出しでメニューが閉じる", async () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: testData[0],
			setSelectedJobProgressIdx,
			cancelable: true,
			cancel: vi.fn(),
		});

		const user = userEvent.setup();

		render(<JobProgressDataGrid />);

		// コンテキストメニューを開く
		fireEvent.contextMenu(screen.getByText("Running (1/10)"));

		// メニューが表示されていることを確認
		expect(screen.getByTestId("mock-show-images")).not.toBeNull();
		expect(screen.getByTestId("mock-cancel")).not.toBeNull();

		// ShowImagesMenuのonCloseを呼び出す（クリックイベントでonCloseが実行される）
		await user.click(screen.getByTestId("mock-show-images"));

		// メニューが閉じられたことを確認（メニュー項目が存在しなくなる）
		expect(screen.queryByTestId("mock-show-images")).toBeNull();
		expect(screen.queryByTestId("mock-cancel")).toBeNull();
	});

	test("行選択: 'Running (5/10)' クリックで setSelectedJobProgressIdx に 2", async () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
			{
				idx: 1,
				id: 2,
				name: "name2",
				status: "Running (5/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 5,
				progress: 80,
				estimatedFinishDate: 1670275168,
				cancelable: false,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});

		const user = userEvent.setup();

		render(<JobProgressDataGrid />);
		await user.click(screen.getByText("Running (5/10)"));
		expect(setSelectedJobProgressIdx).toHaveBeenCalledWith(2);
	});

	test("カラムメニュー非表示 (disableColumnMenu) の確認", () => {
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
			{
				idx: 1,
				id: 2,
				name: "name2",
				status: "Running (5/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 5,
				progress: 80,
				estimatedFinishDate: 1670275168,
				cancelable: false,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});

		render(<JobProgressDataGrid />);
		expect(
			document.getElementsByClassName("MuiDataGrid-menuIconButton")[0],
		).toBeUndefined();
	});

	test("カラム定義の確認", () => {
		// Arrange
		const testData: JobProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				name: "name1",
				status: "Running (1/10)",
				processStatus: "Executing Engine",
				executionDate: 1669275168,
				jobType: "Trainable D2DB",
				class: "class",
				idw: "idw",
				idp: "idp",
				recipe: "",
				port: "A",
				slotNo: 1,
				lotID: "lot",
				processID: "process",
				operator: "operator",
				numberOfImages: 10,
				numberOfFinished: 1,
				progress: 10,
				estimatedFinishDate: 1669275168,
				cancelable: true,
			},
		];

		const jobProgressInfos: object[] = testData.flatMap(
			(val: JobProgressInfo, idx: number) => splitProgressInfo(val, idx * 2),
		);
		const rowSelection: number[] = [];
		const setSelectedJobProgressIdx = vi.fn();
		useJobProgressInfoSpy.mockReturnValue({
			jobProgressInfos,
			rowSelection,
			selectedJobProgress: undefined,
			setSelectedJobProgressIdx,
			cancelable: false,
			cancel: vi.fn(),
		});

		// Act
		render(<JobProgressDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "status", headerText: "Status" },
			{ field: "processStatus", headerText: "Process Status" },
			{ field: "executionDate", headerText: "Execution Date" },
			{ field: "class", headerText: "Class" },
			{ field: "idw", headerText: "IDW" },
			{ field: "idp", headerText: "IDP" },
			{ field: "recipe", headerText: "Recipe" },
			{ field: "port", headerText: "Port" },
			{ field: "slotNo", headerText: "Slot" },
			{ field: "lotID", headerText: "Lot ID" },
			{ field: "processID", headerText: "Process ID" },
			{ field: "jobType", headerText: "Job Type" },
			{ field: "operator", headerText: "Operator" },
		]);
	});
});
