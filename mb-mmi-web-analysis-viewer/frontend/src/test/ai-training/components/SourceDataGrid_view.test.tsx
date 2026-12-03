import { cleanup, render, screen, waitFor } from "@testing-library/react";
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
import type { DatasetSource } from "~/features/ai-training/types";
import { SourceDataGrid } from "../../../features/ai-training/components/SourceDataGrid";
import * as useCreateDatasetParamModule from "../../../features/ai-training/hooks/useCreateDatasetParam";
import * as useSourceList from "../../../features/ai-training/hooks/useSourceList";

const useSourceListSpy = vi.spyOn(useSourceList, "useSourceList");
const useCreateDatasetParamSpy = vi.spyOn(
	useCreateDatasetParamModule,
	"useCreateDatasetParam",
);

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

const baseUseSourceListMock = () => ({
	removeSource: vi.fn(),
	removeAll: vi.fn(),
	moveUp: vi.fn(),
	moveDown: vi.fn(),
	addResultSource: vi.fn().mockReturnValue("success"),
	addDatasetSource: vi.fn().mockReturnValue("success"),
	selectedSource: undefined as undefined | DatasetSource,
	setSelectedSource: vi.fn(),
	message: undefined as string | undefined,
	lastAddSeq: 0,
	lastAddStatus: undefined as undefined | "success" | "warning" | "error",
	replaceSources: vi.fn(),
	addable: true,
});

const baseUseCreateDatasetParamMock = () => ({
	datasetType: "ADC",
	setDatasetType: vi.fn(),
	resetDatasetType: vi.fn(),
	datasetName: "ds-1",
	setDatasetName: vi.fn(),
	resetDatasetName: vi.fn(),
	sourceList: [
		makeDatasetSource(1, "Design_A"),
		makeDatasetSource(2, "Design_B"),
		makeDatasetSource(3, "Design_C"),
	],
	setSourceList: vi.fn(),
});

describe("SourceDataGrid", () => {
	beforeEach(() => {});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	describe("move-up/move-down/removeボタン", () => {
		test("行選択なしの場合、ボタン非活性", () => {
			useSourceListSpy.mockReturnValue(baseUseSourceListMock());
			useCreateDatasetParamSpy.mockReturnValue(baseUseCreateDatasetParamMock());
			render(<SourceDataGrid />);
			expect(
				(screen.getByTestId("move-up-btn") as HTMLButtonElement).disabled,
			).toBe(true);
			expect(
				(screen.getByTestId("move-down-btn") as HTMLButtonElement).disabled,
			).toBe(true);
			expect(
				(screen.getByTestId("remove-btn") as HTMLButtonElement).disabled,
			).toBe(true);
		});

		test("行選択ありの場合、ボタン活性", () => {
			const mock = baseUseSourceListMock();
			const paramMock = baseUseCreateDatasetParamMock();
			mock.selectedSource = paramMock.sourceList[0];
			useSourceListSpy.mockReturnValue(mock);
			useCreateDatasetParamSpy.mockReturnValue(paramMock);
			render(<SourceDataGrid />);
			expect(
				(screen.getByTestId("move-up-btn") as HTMLButtonElement).disabled,
			).toBe(false);
			expect(
				(screen.getByTestId("move-down-btn") as HTMLButtonElement).disabled,
			).toBe(false);
			expect(
				(screen.getByTestId("remove-btn") as HTMLButtonElement).disabled,
			).toBe(false);
			expect(
				(screen.getByTestId("clear-btn") as HTMLButtonElement).disabled,
			).toBe(false);
		});

		test("moveUp/moveDown/removeクリックで各関数が呼ばれる", () => {
			const mock = baseUseSourceListMock();
			const paramMock = baseUseCreateDatasetParamMock();
			mock.selectedSource = paramMock.sourceList[0];
			useSourceListSpy.mockReturnValue(mock);
			useCreateDatasetParamSpy.mockReturnValue(paramMock);
			render(<SourceDataGrid />);

			const moveUpBtn = screen.getByTestId("move-up-btn") as HTMLButtonElement;
			const moveDownBtn = screen.getByTestId(
				"move-down-btn",
			) as HTMLButtonElement;
			const removeBtn = screen.getByTestId("remove-btn") as HTMLButtonElement;

			moveUpBtn.click();
			expect(mock.moveUp).toBeCalledTimes(1);

			moveDownBtn.click();
			expect(mock.moveDown).toBeCalledTimes(1);

			removeBtn.click();
			expect(mock.removeSource).toBeCalledTimes(1);
		});
	});

	describe("clearボタン", () => {
		test("データ0件の場合、ボタン非活性", () => {
			const mock = baseUseSourceListMock();
			const paramMock = baseUseCreateDatasetParamMock();
			paramMock.sourceList = [];
			useSourceListSpy.mockReturnValue(mock);
			useCreateDatasetParamSpy.mockReturnValue(paramMock);
			render(<SourceDataGrid />);
			expect(
				(screen.getByTestId("clear-btn") as HTMLButtonElement).disabled,
			).toBe(true);
		});

		test("データ1件の場合、ボタン活性", () => {
			const mock = baseUseSourceListMock();
			const paramMock = baseUseCreateDatasetParamMock();
			paramMock.sourceList = [makeDatasetSource(1, "Design_A")];
			useSourceListSpy.mockReturnValue(mock);
			useCreateDatasetParamSpy.mockReturnValue(paramMock);
			render(<SourceDataGrid />);
			expect(
				(screen.getByTestId("clear-btn") as HTMLButtonElement).disabled,
			).toBe(false);
		});

		test("Clear クリックで removeAll 呼ばれる", () => {
			const mock = baseUseSourceListMock();
			const paramMock = baseUseCreateDatasetParamMock();
			useSourceListSpy.mockReturnValue(mock);
			useCreateDatasetParamSpy.mockReturnValue(paramMock);
			render(<SourceDataGrid />);
			const clearBtn = screen.getByTestId("clear-btn") as HTMLButtonElement;
			clearBtn.click();
			expect(mock.removeAll).toBeCalledTimes(1);
		});
	});

	describe("Helpボタン", () => {
		test("ホバーでツールチップに優先順位/上限メッセージが表示される", async () => {
			const user = userEvent.setup();
			useSourceListSpy.mockReturnValue(baseUseSourceListMock());
			useCreateDatasetParamSpy.mockReturnValue(baseUseCreateDatasetParamMock());
			render(<SourceDataGrid />);

			// Arrange: Helpアイコンボタンを取得
			const helpButton = screen.getByTestId("help-button");

			// Act: ホバー
			await user.hover(helpButton);

			// Assert: Tooltipのコンテンツを確認（部分一致でテキストを検索）
			await waitFor(() => {
				const tooltipText1 = screen.queryByText(
					"If result or dataset contains the same sample, the one above takes priority.",
					{ exact: false },
				);
				const tooltipText2 = screen.queryByText(
					"A maximum of 10 data can be added.",
					{ exact: false },
				);

				expect(tooltipText1).toBeTruthy();
				expect(tooltipText2).toBeTruthy();
			});
		});
	});
});
