import { cleanup, render, screen } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import { CreateDatasetView } from "~/features/ai-training/components/CreateDatasetView";
import * as DatasetCreationProgressModule from "../../../features/ai-training/components/DatasetCreationProgress";
import type { DatasetCreationProgressProps } from "../../../features/ai-training/components/DatasetCreationProgress";
import * as SourceDataGridModule from "../../../features/ai-training/components/SourceDataGrid";
import type { UseCreateDataset } from "../../../features/ai-training/hooks/useCreateDataset";
import * as useCreateDatasetParamModule from "../../../features/ai-training/hooks/useCreateDatasetParam";
import type { UseSourceList } from "../../../features/ai-training/hooks/useSourceList";
import type { DatasetSource } from "../../../features/ai-training/types";

const sourceDataGridSpy = vi.spyOn(SourceDataGridModule, "SourceDataGrid");
sourceDataGridSpy.mockReturnValue(<div>SourceDataGrid</div>);

const datasetCreationProgressSpy = vi.spyOn(
	DatasetCreationProgressModule,
	"DatasetCreationProgress",
);
datasetCreationProgressSpy.mockImplementation(
	(props: DatasetCreationProgressProps) => (
		<div>{props.visible && <div>Progress</div>}</div>
	),
);

const useCreateDatasetParamSpy = vi.spyOn(
	useCreateDatasetParamModule,
	"useCreateDatasetParam",
);

const createDatasetMock: UseCreateDataset = {
	status: "idle",
	isSubmitting: false,
	isCreating: false,
	isCancelling: false,
	isCancelled: false,
	isSuccess: false,
	isError: false,
	progress: 0,
	createdDatasetId: undefined,
	message: undefined,
	submit: vi.fn(),
	cancel: vi.fn(),
	reset: vi.fn(),
};

// 簡易 DatasetSource 生成
const makeDatasetSource = (id: number, name: string): DatasetSource => ({
	id,
	sourceType: "Dataset",
	dataset: {
		datasetName: name,
		createdDate: id,
		lastModifiedDate: id,
		datasetType: "ADC",
	},
});

const sourceListMock: UseSourceList = {
	removeSource: vi.fn(),
	removeAll: vi.fn(),
	moveUp: vi.fn(),
	moveDown: vi.fn(),
	message: undefined,
	lastAddSeq: 0,
	lastAddStatus: undefined,
	selectedSource: undefined,
	setSelectedSource: vi.fn(),
	addResultSource: vi.fn(),
	addDatasetSource: vi.fn(),
	replaceSources: vi.fn(),
	addable: true,
};

vi.mock("../../../features/ai-training/hooks/useCreateDataset", () => ({
	useCreateDataset: () => createDatasetMock,
}));
vi.mock("../../../features/ai-training/hooks/useSourceList", () => ({
	useSourceList: () => sourceListMock,
	MAX_SOURCES: 10,
}));

const baseUseCreateDatasetParamMock = () => ({
	datasetType: "ADC",
	setDatasetType: vi.fn(),
	resetDatasetType: vi.fn(),
	datasetName: "Dataset Name",
	setDatasetName: vi.fn(),
	resetDatasetName: vi.fn(),
	sourceList: [makeDatasetSource(1, "Design_A")],
	setSourceList: vi.fn(),
});

describe("CreateDatasetView", () => {
	const resetCreateMock = () => {
		createDatasetMock.status = "idle";
		createDatasetMock.isSubmitting = false;
		createDatasetMock.isCreating = false;
		createDatasetMock.isCancelling = false;
		createDatasetMock.isCancelled = false;
		createDatasetMock.isSuccess = false;
		createDatasetMock.isError = false;
		createDatasetMock.progress = 0;
		createDatasetMock.createdDatasetId = undefined;
		createDatasetMock.message = undefined;
	};

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetCreateMock();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	// 初期状態
	describe("初期状態", () => {
		beforeEach(() => {
			useCreateDatasetParamSpy.mockReturnValue(baseUseCreateDatasetParamMock());
		});
		test("初期描画", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.datasetName = "";
			mock.sourceList = [];
			useCreateDatasetParamSpy.mockReturnValue(mock);
			render(<CreateDatasetView />);
			const createBtn = screen.getByText("CREATE");
			expect((createBtn as HTMLButtonElement).disabled).toBe(true);
			const progress = screen.queryByText("Progress");
			expect(progress).toBeNull();
		});

		test("Dataset Nameは最大70文字まで入力できる", () => {
			// 準備
			const mock = baseUseCreateDatasetParamMock();
			mock.datasetName = "";
			useCreateDatasetParamSpy.mockReturnValue(mock);
			render(<CreateDatasetView />);
			const input = screen.getByLabelText("Dataset Name") as HTMLInputElement;

			// 検証
			expect(input.maxLength).toBe(70);
		});

		test("必須入力が揃うとCREATEボタンが有効になる", () => {
			useCreateDatasetParamSpy.mockReturnValue(baseUseCreateDatasetParamMock());
			render(<CreateDatasetView />);

			const createBtn = screen.getByText("CREATE");
			expect((createBtn as HTMLButtonElement).disabled).toBe(false);
		});
	});

	// 作成中
	describe("作成中", () => {
		test("各ボタン、Progressの状態確認", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			(createDatasetMock.isCreating as boolean) = true;
			render(<CreateDatasetView />);
			// CREATEボタンは非活性であること
			const createBtn = screen.getByText("CREATE");
			expect((createBtn as HTMLButtonElement).disabled).toBe(true);
			// Progressは表示されること
			const progress = screen.queryByText("Progress");
			expect(progress).not.toBeNull();
		});
	});

	// 作成完了
	describe("作成完了", () => {
		test("成功トーストが表示されること", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			(createDatasetMock.isSuccess as boolean) = true;
			(createDatasetMock.message as string) = "成功";
			render(<CreateDatasetView />);

			// 成功トーストが表示されること
			const toast = screen.getByText("成功");
			expect(toast).not.toBeNull();
		});

		test("成功トースト終了後に初期状態へ戻る", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);

			// 成功状態とメッセージでトースト表示を発火させる
			(createDatasetMock.isSuccess as boolean) = true;
			(createDatasetMock.message as string) = "成功";
			vi.useFakeTimers();

			const { rerender } = render(<CreateDatasetView />);

			// 成功トーストが表示されること
			const toast = screen.getByText("成功");
			expect(toast).not.toBeNull();

			// autoHideDuration 経過をシミュレート
			vi.advanceTimersByTime(5100);

			rerender(<CreateDatasetView />);
			// 各リセット処理を呼び出していることを確認
			expect(mock.resetDatasetName).toBeCalled();
			expect(mock.resetDatasetType).toBeCalled();
			expect(sourceListMock.removeAll).toHaveBeenCalled();
			expect(createDatasetMock.reset).toHaveBeenCalled();
			vi.useRealTimers();
		});
	});

	// キャンセル中
	describe("キャンセル中", () => {
		test("各ボタン、Progressの状態確認", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);

			(createDatasetMock.isCancelling as boolean) = true;
			render(<CreateDatasetView />);

			// CREATEボタンは非活性であること
			const createBtn = screen.getByText("CREATE");
			expect((createBtn as HTMLButtonElement).disabled).toBe(true);
			// Progressは表示されること
			const progress = screen.queryByText("Progress");
			expect(progress).not.toBeNull();
		});
	});

	// キャンセル完了
	describe("キャンセル完了", () => {
		test("各ボタン、Progressの状態確認", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);

			(createDatasetMock.isCancelled as boolean) = true;
			render(<CreateDatasetView />);

			// CREATEボタンは活性であること
			const createBtn = screen.getByText("CREATE");
			expect((createBtn as HTMLButtonElement).disabled).toBe(false);
			// Progressは表示されないこと
			const progress = screen.queryByText("Progress");
			expect(progress).toBeNull();
		});
	});

	// エラー / 作成中 トースト表示
	describe("トースト表示 (isError / isCreating)", () => {
		test("isError + message でトースト表示", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			(createDatasetMock.isError as boolean) = true;
			(createDatasetMock.message as string) = "ERROR_MESSAGE";
			render(<CreateDatasetView />);
			const toast = screen.getByText("ERROR_MESSAGE");
			expect(toast).not.toBeNull();
		});

		test("isCreating + message でトースト表示", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			(createDatasetMock.isCreating as boolean) = true;
			(createDatasetMock.message as string) = "CREATING_MESSAGE";
			render(<CreateDatasetView />);
			const toast = screen.getByText("CREATING_MESSAGE");
			expect(toast).not.toBeNull();
		});
	});
});
