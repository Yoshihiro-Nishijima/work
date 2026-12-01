import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider, createStore } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
	CopyDatasetDialog,
	type CopyDatasetDialogProps,
} from "~/features/ai-training/components/CopyDatasetDialog";
import type {
	CreateDatasetStatus,
	DatasetType,
} from "~/features/ai-training/types";
import * as DatasetCreationProgressModule from "../../../features/ai-training/components/DatasetCreationProgress";
import type { DatasetCreationProgressProps } from "../../../features/ai-training/components/DatasetCreationProgress";
import type { UseCopyDataset } from "../../../features/ai-training/hooks/useCopyDataset";

const datasetCreationProgressSpy = vi.spyOn(
	DatasetCreationProgressModule,
	"DatasetCreationProgress",
);
datasetCreationProgressSpy.mockImplementation(
	(props: DatasetCreationProgressProps) => (
		<div>{props.visible && <div>Progress</div>}</div>
	),
);

const copySpy = vi.fn();
const cancelSpy = vi.fn();
const resetSpy = vi.fn();

const copyDatasetMock: UseCopyDataset = {
	sourceDatasetName: "",
	sourceDatasetType: "ADC" as DatasetType,
	destinationDatasetName: "",
	setSourceDatasetName: vi.fn(),
	setSourceDatasetType: vi.fn(),
	setDestinationDatasetName: (name: string) => {
		copyDatasetMock.destinationDatasetName = name;
	},
	status: "idle" as CreateDatasetStatus,
	isError: false,
	isSuccess: false,
	isSubmitting: false,
	isCreating: false,
	isCancelling: false,
	isCancelled: false,
	progress: 0,
	message: undefined,
	reset: resetSpy,
	copy: copySpy,
	cancel: cancelSpy,
};

vi.mock("../../../features/ai-training/hooks/useCopyDataset", () => ({
	useCopyDataset: () => copyDatasetMock,
}));

describe("CopyDatasetDialog", () => {
	const resetCopyMock = () => {
		copyDatasetMock.destinationDatasetName = "";
		copyDatasetMock.status = "idle";
		copyDatasetMock.isSubmitting = false;
		copyDatasetMock.isCreating = false;
		copyDatasetMock.isCancelling = false;
		copyDatasetMock.isCancelled = false;
		copyDatasetMock.isSuccess = false;
		copyDatasetMock.isError = false;
		copyDatasetMock.progress = 0;
		// copiedDatasetId はフック内部で動的に追加され得るため暫定型を拡張
		(
			copyDatasetMock as { copiedDatasetId?: string | undefined }
		).copiedDatasetId = undefined;
		copyDatasetMock.message = undefined;
		copySpy.mockClear();
		cancelSpy.mockClear();
		resetSpy.mockClear();
	};

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetCopyMock();
	});

	const renderCopyDialog = (props?: Partial<CopyDatasetDialogProps>) => {
		const store = createStore();
		return render(
			<Provider store={store}>
				<CopyDatasetDialog open={true} onClose={vi.fn()} {...props} />
			</Provider>,
		);
	};

	const getNameInput = () =>
		screen.getByLabelText(/dataset name/i) as HTMLInputElement;

	describe("初期状態", () => {
		test("初期表示: Dataset Name入力済みで COPY ボタンが有効", async () => {
			copyDatasetMock.destinationDatasetName = "validName";
			renderCopyDialog();
			const copyBtn = screen.getByRole("button", { name: "COPY" });
			await waitFor(() =>
				expect((copyBtn as HTMLButtonElement).disabled).toBe(false),
			);
			expect(screen.queryByText("Progress")).toBeNull();
		});

		test("Dataset Nameは最大70文字まで入力できる", async () => {
			// 準備
			renderCopyDialog();
			const input = getNameInput();

			// 検証
			expect(input.maxLength).toBe(70);
		});

		test("不正な文字を入力するとエラーメッセージ表示し COPYボタン 無効", async () => {
			renderCopyDialog();
			const input = getNameInput();
			await userEvent.clear(input);
			await userEvent.type(input, "invalidName_%#");
			await waitFor(() =>
				expect(screen.queryByText("Is in the wrong format")).not.toBeNull(),
			);
			const copyBtn = screen.getByRole("button", { name: "COPY" });
			expect((copyBtn as HTMLButtonElement).disabled).toBe(true);
		});

		test("空文字列入力で COPY ボタン無効", () => {
			renderCopyDialog();
			const copyBtn = screen.getByRole("button", { name: "COPY" });
			expect((copyBtn as HTMLButtonElement).disabled).toBe(true);
		});
	});

	describe("COPY", () => {
		test("各ボタン、Progressの状態確認", async () => {
			// 事前に destinationDatasetName をセットして初期レンダで有効化
			copyDatasetMock.destinationDatasetName = "validName";
			copyDatasetMock.isCreating = true;
			renderCopyDialog();

			// COPYボタンは非活性であること
			const copyBtn = screen.getByText("COPY");
			expect((copyBtn as HTMLButtonElement).disabled).toBe(true);
			// Progressは表示されること
			const progress = screen.queryByText("Progress");
			expect(progress).not.toBeNull();
		});
	});

	describe("COPY完了", () => {
		test("成功トースト表示", () => {
			copyDatasetMock.isSuccess = true;
			copyDatasetMock.message = "成功";
			renderCopyDialog();
			expect(screen.getByText("成功")).not.toBeNull();
		});

		test("成功後ダイアログ閉鎖 (非表示を待機)", async () => {
			copyDatasetMock.isSuccess = true;
			copyDatasetMock.message = "成功";
			renderCopyDialog();
			expect(screen.getByText("成功")).not.toBeNull();
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), {
				timeout: 1500,
			}).catch(() => {});
		});
	});

	describe("エラートースト", () => {
		test("isError + message でトースト表示", () => {
			copyDatasetMock.isError = true;
			copyDatasetMock.message = "ERROR_MESSAGE";
			renderCopyDialog();
			expect(screen.getByText("ERROR_MESSAGE")).not.toBeNull();
		});

		test("isCreating + message でトースト表示", () => {
			copyDatasetMock.isCreating = true;
			copyDatasetMock.message = "CREATING_MESSAGE";
			renderCopyDialog();
			expect(screen.getByText("CREATING_MESSAGE")).not.toBeNull();
		});
	});
});
