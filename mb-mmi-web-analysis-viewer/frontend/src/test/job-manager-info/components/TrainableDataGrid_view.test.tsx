import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as DeleteConfirmDialog from "~/components/elements/DeleteConfirmDialog";
import { getTrainingsFetch } from "~/features/job-manager-info/api/getTrainings";
import { TrainableDataGrid } from "~/features/job-manager-info/components/TrainableDataGrid";
import * as useModelDataGridTabIdx from "~/features/job-manager-info/hooks/useModelDataGridTabIdx";
import * as useSearchResults from "~/features/job-manager-info/hooks/useSearchResults";
import { DEFAULT_SORT } from "~/features/job-manager-info/hooks/useSearchResults";
import * as useTrainableGridState from "~/features/job-manager-info/hooks/useTrainableGridState";
import {
	type TrainableModelData,
	toGridSortModel,
} from "~/features/job-manager-info/types";
import * as useTrainingQueue from "~/features/training-mode/hooks/useTrainingQueue";
import * as useSelectedModel from "~/features/training-param-setting/hooks/useSelectedModel";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";
import {
	assertDataGridColumns,
	getColumnSort,
	getDataGridColumns,
} from "~/utils/testDataGridColumns";

const useTrainableGridStateSpy = vi.spyOn(
	useTrainableGridState,
	"useTrainableGridState",
);
const useDataGridColumnOrderSpy = vi.spyOn(
	useDataGridColumnOrderModule,
	"useDataGridColumnOrder",
);
const trainableGridState = {
	columnVisibilityModel: {},
	setColumnVisibilityModel: vi.fn(),
	pagination: { page: 0, pageSize: 25 },
	setPagination: vi.fn(),
	sort: toGridSortModel(DEFAULT_SORT),
	setSort: vi.fn(),
	filterModel: { items: [] },
	setFilterModel: vi.fn(),
};
useTrainableGridStateSpy.mockReturnValue(trainableGridState);

describe("TrainableDataGrid Render確認", () => {
	const useSelectedModelSpy = vi.spyOn(useSelectedModel, "useSelectedModel");
	useSelectedModelSpy.mockReturnValue({
		selectedModel: undefined,
		setSelectedModel: vi.fn(),
	});
	const useSearchResultsSpy = vi.spyOn(useSearchResults, "useSearchResults");
	const useModelDataGridTabIdxSpy = vi.spyOn(
		useModelDataGridTabIdx,
		"useModelDataGridTabIdx",
	);
	const trainingType: "D2D" | "D2DB" | "ADC" = "D2D";
	const useModelDataGridTabIdxDefaultValue = {
		modelDataGridTabIdx: 0,
		setModelDataGridTabIdx: vi.fn(),
		trainingType,
	};

	const useSearchResultsDefaultValue = {
		total: 0,
		datalist: [],
		pagination: { page: 0, pageSize: 10 },
		setPagination: vi.fn(),
		setSort: vi.fn(),
		setFilter: vi.fn(),
		searchResultFetchData: vi.fn(),
	};

	const useDeleteTrainingModelSpy = vi.spyOn(
		useTrainingQueue,
		"useDeleteTrainingModel",
	);
	const doDeleteTrainingModel = vi.fn();
	const useTrainingQueueSpyDefaultValue = {
		setIsTrainingJobQueued: vi.fn(),
		doDeleteTrainingModel,
		isDeleted: undefined,
		resetDeleted: vi.fn(),
	};
	useDeleteTrainingModelSpy.mockReturnValue(useTrainingQueueSpyDefaultValue);

	const DeleteConfirmDialogSpy = vi.spyOn(
		DeleteConfirmDialog,
		"DeleteConfirmDialog",
	);
	DeleteConfirmDialogSpy.mockReturnValue(<div>DeleteConfirmDialog</div>);

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	/**
	 * テストデータ生成（API応答形式で返却）
	 * @param total - 全体のデータ件数
	 * @param limit - 生成するデータの上限（通常はpageSize）
	 * @returns API応答形式 { total, datalist }
	 */
	function generateTestDataList(
		total: number,
		limit: number,
	): { total: number; datalist: TrainableModelData[] } {
		const actualCount = Math.min(total, limit);
		const datalist: TrainableModelData[] = [];
		for (let i = 1; i < actualCount + 1; i++) {
			datalist.push({
				type: "D2D",
				status: 2,
				executionDate: 1668580200,
				modelName: `sample_trainingData${i}`,
				processTime: 67,
				imageNum: 364,
				error: "",
				recipe: `unique${i}`,
				resultName: `20221115_181000_yamasaki_Unique001_matching${i}`,
			});
		}
		return { total, datalist };
	}

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
		});
		useModelDataGridTabIdxSpy.mockReturnValue(
			useModelDataGridTabIdxDefaultValue,
		);
		const testType: "D2D" | "D2DB" | "ADC" = "D2D";

		// Act: コンポーネントをレンダリング
		render(<TrainableDataGrid type={testType} />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			`trainableDataGrid-${testType}`,
		);
	});

	test("TrainableDataGrid データ0件の場合、グリッドが表示されデータ行がないこと", async () => {
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			pagination: { page: 1, pageSize: 1 },
		});
		useModelDataGridTabIdxSpy.mockReturnValue(
			useModelDataGridTabIdxDefaultValue,
		);
		render(<TrainableDataGrid type="D2D" />);

		// ヘッダーが表示されることを確認
		expect(screen.queryByText("Execution Date")).not.toBeNull();
		expect(screen.queryByText("Model Name")).not.toBeNull();
		expect(screen.queryByText("Process Time")).not.toBeNull();

		// データがないことを確認
		expect(screen.queryByText("sample_trainingData1")).toBeNull();
		expect(useSearchResultsSpy).toHaveBeenCalledWith(
			getTrainingsFetch({ type: "D2D" }),
			60000,
			DEFAULT_SORT,
			trainableGridState.pagination,
			undefined,
		);
	});

	test("TrainableDataGrid データ1件の場合、該当データが表示されること", async () => {
		const total = 1;
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			...generateTestDataList(
				total,
				useSearchResultsDefaultValue.pagination.pageSize,
			),
		});
		useModelDataGridTabIdxSpy.mockReturnValue({
			...useModelDataGridTabIdxDefaultValue,
			modelDataGridTabIdx: 1,
			trainingType: "D2DB",
		});

		render(<TrainableDataGrid type="D2DB" />);

		// 1件目のデータがあることを確認
		expect(screen.queryByText("sample_trainingData1")).not.toBeNull();
		expect(screen.queryByText("unique1")).not.toBeNull();
		// 2件目のデータがないことを確認
		expect(screen.queryByText("sample_trainingData2")).toBeNull();
	});

	test("TrainableDataGrid データ2件の場合、両方のデータが表示されること", async () => {
		const total = 2;
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			...generateTestDataList(
				total,
				useSearchResultsDefaultValue.pagination.pageSize,
			),
		});
		useModelDataGridTabIdxSpy.mockReturnValue(
			useModelDataGridTabIdxDefaultValue,
		);

		render(<TrainableDataGrid type="D2D" />);

		// 両方のデータがあることを確認
		expect(screen.queryByText("sample_trainingData1")).not.toBeNull();
		expect(screen.queryByText("unique1")).not.toBeNull();
		expect(screen.queryByText("sample_trainingData2")).not.toBeNull();
		expect(screen.queryByText("unique2")).not.toBeNull();
	});
	test("TrainableDataGrid データ11件の場合、全データとページネーションが表示されること", async () => {
		const total = 11;
		const pagination = { page: 0, pageSize: 50 }; // pageSize を明示的に50に設定
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			...generateTestDataList(total, pagination.pageSize),
			pagination, // pageSize を明示的に50に設定
		});
		useModelDataGridTabIdxSpy.mockReturnValue({
			...useModelDataGridTabIdxDefaultValue,
			modelDataGridTabIdx: 1,
			trainingType: "D2DB",
		});

		render(<TrainableDataGrid type="D2DB" />);

		// 全データが表示されることを確認
		expect(screen.queryByText("sample_trainingData1")).not.toBeNull();
		expect(screen.queryByText("sample_trainingData10")).not.toBeNull();
		expect(screen.queryByText("sample_trainingData11")).not.toBeNull();
		// ページネーション表示の確認（全11件が1ページに表示される）
		expect(screen.queryByText("1–11 of 11")).not.toBeNull();
	});

	test("TrainableDataGrid 統合viewer画面(Trainging Mode)遷移", async () => {
		const total = 11;
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			...generateTestDataList(
				total,
				useSearchResultsDefaultValue.pagination.pageSize,
			),
		});
		useModelDataGridTabIdxSpy.mockReturnValue({
			...useModelDataGridTabIdxDefaultValue,
			modelDataGridTabIdx: 1,
			trainingType: "D2DB",
		});

		const user = userEvent.setup();
		window.open = vi.fn();

		render(<TrainableDataGrid type="D2DB" />);
		await user.pointer({
			keys: "[MouseRight]",
			target: screen.getByText("sample_trainingData2"),
		});
		await user.click(screen.getByText("Edit"));
		expect(window.open).toBeCalledWith(
			new URL(
				"http://localhost:3000/integrated-viewer/20221115_181000_yamasaki_Unique001_matching2?mode=training&trainingType=D2DB&modelName=sample_trainingData2",
			),
		);
	});

	test("TrainableDataGrid Delete確認ダイアログ確認", async () => {
		const total = 2;
		const { datalist, total: responseTotal } = generateTestDataList(
			total,
			useSearchResultsDefaultValue.pagination.pageSize,
		);
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			datalist,
			total: responseTotal,
		});
		useModelDataGridTabIdxSpy.mockReturnValue({
			...useModelDataGridTabIdxDefaultValue,
			modelDataGridTabIdx: 1,
			trainingType: "D2DB",
		});

		const user = userEvent.setup();
		render(<TrainableDataGrid type="D2DB" />);

		// 初期表示時の引数確認
		expect(DeleteConfirmDialogSpy.mock.calls[0][0].name).toBeUndefined();
		expect(DeleteConfirmDialogSpy.mock.calls[0][0].isOpen).toBeFalsy();
		// onConfirmDeleteを実行
		DeleteConfirmDialogSpy.mock.calls[0][0].onConfirmDelete();
		// nameが無いので何もしない
		expect(doDeleteTrainingModel).not.toBeCalled();
		doDeleteTrainingModel.mockClear();
		// onCancelは実行しても内部状態を更新するだけで確認できないので省略

		// 2行目で右クリックしてDeleteメニューを表示
		await user.pointer({
			keys: "[MouseRight]",
			target: screen.getByText(datalist[1].modelName),
		});
		// 右クリック時の引数確認
		expect(DeleteConfirmDialogSpy.mock.calls[1][0].name).toBe(
			datalist[1].modelName,
		);
		expect(DeleteConfirmDialogSpy.mock.calls[1][0].isOpen).toBeFalsy();
		// onConfirmDeleteを実行
		DeleteConfirmDialogSpy.mock.calls[1][0].onConfirmDelete();
		// nameがあるので削除APIが呼ばれる
		expect(doDeleteTrainingModel).toBeCalled();
		doDeleteTrainingModel.mockClear();

		// Deleteメニュークリック
		await user.click(screen.getByText("Delete"));
		// Deleteクリック時の引数確認
		expect(DeleteConfirmDialogSpy.mock.calls[2][0].name).toBe(
			datalist[1].modelName,
		);
		expect(DeleteConfirmDialogSpy.mock.calls[2][0].isOpen).toBeTruthy();
		// onConfirmDeleteを実行
		DeleteConfirmDialogSpy.mock.calls[2][0].onConfirmDelete();
		// nameがあるので削除APIが呼ばれる
		expect(doDeleteTrainingModel).toBeCalled();

		// 初回、右クリック、Deleteクリックの3回呼ばれる
		expect(DeleteConfirmDialogSpy).toBeCalledTimes(3);
	});

	test("TrainableDataGrid 選択行変更", async () => {
		const total = 11;
		const { datalist, total: responseTotal } = generateTestDataList(
			total,
			useSearchResultsDefaultValue.pagination.pageSize,
		);
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			datalist,
			total: responseTotal,
		});
		const setSelectedTrainableModelFn = vi.fn();
		useSelectedModelSpy.mockReturnValue({
			selectedModel: undefined,
			setSelectedModel: setSelectedTrainableModelFn,
		});
		const setIsTrainingJobQueuedFn = vi.fn();
		useDeleteTrainingModelSpy.mockReturnValue({
			...useTrainingQueueSpyDefaultValue,
			setIsTrainingJobQueued: setIsTrainingJobQueuedFn,
		});
		useModelDataGridTabIdxSpy.mockReturnValue({
			...useModelDataGridTabIdxDefaultValue,
			modelDataGridTabIdx: 1,
			trainingType: "D2DB",
		});

		const user = userEvent.setup();
		window.open = vi.fn();

		render(<TrainableDataGrid type="D2DB" />);
		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("sample_trainingData2"),
		});

		expect(setSelectedTrainableModelFn).toBeCalledWith(datalist[1]);
		expect(setIsTrainingJobQueuedFn).toBeCalledWith(false);
	});

	test("カラム定義の確認", () => {
		// Arrange
		const total = 3;
		useSearchResultsSpy.mockReturnValue({
			...useSearchResultsDefaultValue,
			...generateTestDataList(
				total,
				useSearchResultsDefaultValue.pagination.pageSize,
			),
		});
		useModelDataGridTabIdxSpy.mockReturnValue(
			useModelDataGridTabIdxDefaultValue,
		);

		// Act
		render(<TrainableDataGrid type="D2D" />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "status", headerText: "" },
			{ field: "executionDate", headerText: "Execution Date" },
			{ field: "modelName", headerText: "Model Name" },
			{ field: "processTime", headerText: "Process Time" },
			{ field: "error", headerText: "Error" },
			{ field: "imageNum", headerText: "Images" },
			{ field: "recipe", headerText: "Recipe" },
		]);

		// 初期ソート（executionDate desc）を検証
		const { headers } = getDataGridColumns(screen);
		expect(getColumnSort(headers, "executionDate")).toBe("descending");
	});
});
