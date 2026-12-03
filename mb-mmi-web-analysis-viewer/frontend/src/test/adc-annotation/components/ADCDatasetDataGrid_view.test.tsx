import type { GridFilterModel } from "@mui/x-data-grid-pro";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ADCDataGridToolbar from "~/features/adc-annotation/components/ADCDataGridToolbar";
import { ADCDatasetDataGrid } from "~/features/adc-annotation/components/ADCDatasetDataGrid";
import * as useDatasetDefect from "~/features/adc-annotation/hooks/useDatasetDefect";
import type { DatasetDefect } from "~/features/adc-annotation/types";
import * as DefectViewColumns from "~/features/defect-list/components/DefectViewColumns";
import type { Pagination } from "~/features/job-manager-info/types";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

// 各モックの準備
/**
 * テストデータ生成（API応答形式で返却）
 * (行選択にabnormalityの値を使用するため100000を加算)
 * @param total - 全体のデータ件数
 * @param limit - 生成するデータの上限（通常はpageSize）
 * @returns API応答形式 { total, results }
 */
function generateTestDataList(
	total: number,
	limit: number,
): { total: number; defectList: DatasetDefect[] } {
	const actualCount = Math.min(total, limit);
	const defectList: DatasetDefect[] = [];
	for (let i = 1; i <= actualCount; i++) {
		defectList.push({
			datasetId: i,
			defectClass: i,
			abnormality: 100000 + i,
			gray: i * 100,
			grayDiff: i,
			layers: [i, i + 1],
			width: i,
			height: i,
			caughtBy: i,
			topLeftX: i,
			topLeftY: i,
			bottomRightX: i,
			bottomRightY: i,
			chipX: i,
			chipY: i,
			coordX: 254524,
			coordY: 3689585,
			mFOVno: i,
			sFOVno: i,
			defectNo: i,
			area: i,
			toolExecutionDate: 1668580100,
			resultExecutionDate: 1668590100,
			toolName: `tool-${i}`,
			resultName: `result-${i}`,
			className: `Class ${i}`,
			recipeName: `Recipe ${i}`,
			category: ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const)[(i - 1) % 10],
			predicted: i,
			defectId: 0,
			src: "",
		});
	}
	return { total, defectList };
}

const useDatasetDefectSpy = vi.spyOn(useDatasetDefect, "useDatasetDefect");
const setDatasetDefect = vi.fn();

const defectViewCoumnsSpy = vi.spyOn(DefectViewColumns, "useDefectViewColumns");
// DefectViewColumns.tsxからコピペして検証に必要な項目だけ抜粋
const columns = [
	{ field: "defectId", headerName: "ID", type: "number" },
	{ field: "src", headerName: "Thumbnail", type: "number" },
	{ field: "defectClass", headerName: "Class No.", type: "singleSelect" },
	{ field: "defectClassName", headerName: "Class Name", type: "singleSelect" },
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
defectViewCoumnsSpy.mockReturnValue(columns);

type SetupMocksParams = {
	total: number;
	pagination?: Pagination;
};

// テストごとに違うデータを返すためのモック設定関数
const defaultPagination: Pagination = { page: 0, pageSize: 10 };
const setupMocks = ({
	total,
	pagination: paginationValue = defaultPagination,
}: SetupMocksParams): void => {
	useDatasetDefectSpy.mockReturnValue({
		...generateTestDataList(total, paginationValue.pageSize),
		pagination: paginationValue,
		setDatasetDefect,
		setPagination: vi.fn(),
		sort: [],
		filter: undefined,
		setSort: vi.fn(),
		setFilter: vi.fn(),
	});
};
// ------------------------------------------

const adcDataGridToolbarSpy = vi.spyOn(
	ADCDataGridToolbar,
	"ADCDataGridToolbar",
);
adcDataGridToolbarSpy.mockReturnValue(<div data-testid="ADCDataGridToolbar" />);

describe("ADCDatasetDataGridList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("マウント時に setDatasetDefect を呼ぶ", async () => {
		// Arrange
		setupMocks({ total: 0 });

		// Act
		render(<ADCDatasetDataGrid />);
		await waitFor(() => expect(setDatasetDefect).toBeCalled());
	});

	test("カラム定義およびツールバーの確認", () => {
		// Arrange
		setupMocks({ total: 0 });

		// Act
		render(<ADCDatasetDataGrid />);

		// Assert
		assertDataGridColumns(screen, [
			{ field: "datasetId", headerText: "ID" },
			{ field: "toolExecutionDate", headerText: "Tool" },
			{ field: "resultExecutionDate", headerText: "Result" },
			{ field: "defectId", headerText: "DefectId" },
			{ field: "className", headerText: "Class" },
			{ field: "recipeName", headerText: "Recipe" },
			{ field: "abnormality", headerText: "Abnormality" },
			{ field: "width", headerText: "Width" },
			{ field: "height", headerText: "Height" },
			{ field: "gray", headerText: "GrayScale" },
			{ field: "grayDiff", headerText: "GrayScaleDiff" },
			{ field: "layers", headerText: "Layer" },
			{ field: "caughtBy", headerText: "Type" },
			{ field: "area", headerText: "Area" },
			{ field: "mFOVno", headerText: "mFOV No" },
			{ field: "sFOVno", headerText: "sFOV No" },
			{ field: "chipX", headerText: "Chip X" },
			{ field: "chipY", headerText: "Chip Y" },
			{ field: "coordX", headerText: "Coord X" },
			{ field: "coordY", headerText: "Coord Y" },
			{ field: "category", headerText: "Category" },
			{ field: "predicted", headerText: "Predicted" },
		]);

		expect(adcDataGridToolbarSpy).toBeCalledWith(
			expect.arrayContaining([
				expect.objectContaining({ field: "datasetId", headerName: "ID" }),
				expect.objectContaining({
					field: "toolExecutionDate",
					headerName: "Tool",
				}),
				expect.objectContaining({
					field: "resultExecutionDate",
					headerName: "Result",
				}),
				expect.objectContaining({ field: "defectId", headerName: "DefectId" }),
				expect.objectContaining({ field: "className", headerName: "Class" }),
				expect.objectContaining({ field: "recipeName", headerName: "Recipe" }),
				expect.objectContaining({
					field: "abnormality",
					headerName: "Abnormality",
				}),
				expect.objectContaining({ field: "width", headerName: "Width" }),
				expect.objectContaining({ field: "height", headerName: "Height" }),
				expect.objectContaining({ field: "gray", headerName: "GrayScale" }),
				expect.objectContaining({
					field: "grayDiff",
					headerName: "GrayScaleDiff",
				}),
				expect.objectContaining({ field: "layers", headerName: "Layer" }),
				expect.objectContaining({ field: "caughtBy", headerName: "Type" }),
				expect.objectContaining({ field: "area", headerName: "Area" }),
				expect.objectContaining({ field: "mFOVno", headerName: "mFOV No" }),
				expect.objectContaining({ field: "sFOVno", headerName: "sFOV No" }),
				expect.objectContaining({ field: "chipX", headerName: "Chip X" }),
				expect.objectContaining({ field: "chipY", headerName: "Chip Y" }),
				expect.objectContaining({ field: "coordX", headerName: "Coord X" }),
				expect.objectContaining({ field: "coordY", headerName: "Coord Y" }),
				expect.objectContaining({ field: "category", headerName: "Category" }),
				expect.objectContaining({
					field: "predicted",
					headerName: "Predicted",
				}),
			]),
		);
	});

	test("データが0件の場合 表示確認", () => {
		// Arrange
		setupMocks({ total: 0 });

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();
		const toolbarColumns = adcDataGridToolbarSpy.mock.calls.at(0)?.[0];
		expect(toolbarColumns).toBeDefined();
		if (toolbarColumns == null) throw new Error("toolbarColumns undefined");
		expect(Array.isArray(toolbarColumns)).toBe(true);
		expect(toolbarColumns.length).toBeGreaterThan(0);
		expect(toolbarColumns[0]).toHaveProperty("field");

		// データがないことを確認
		expect(screen.queryByText("Tool 1")).toBeNull();
		expect(screen.queryByText("No rows")).not.toBeNull();
		expect(screen.queryByText("0–0 of 0")).not.toBeNull();
	});

	test("データが1件の場合 表示確認", () => {
		// Arrange
		setupMocks({ total: 1 });

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();

		// データがあることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		// データがないことを確認
		expect(screen.queryByText("200")).toBeNull();
		expect(screen.queryByText("1–1 of 1")).not.toBeNull();
	});

	test("データが2件の場合 表示確認", () => {
		// Arrange
		setupMocks({ total: 2 });

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();

		// データがあることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		expect(screen.queryByText("200")).not.toBeNull();
		expect(screen.queryByText("1–2 of 2")).not.toBeNull();
	});

	test("データが1ページに収まらない場合 表示確認", async () => {
		// Arrange
		setupMocks({ total: 100 });

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();

		// データがあることを確認
		expect(screen.queryAllByText("100")).not.toBeNull();
		expect(screen.queryByText("1,000")).not.toBeNull();

		expect(screen.queryByText("1,100")).toBeNull();
		expect(screen.queryByText("1–10 of 100")).not.toBeNull();
	});

	test("選択行変更", async () => {
		// Arrange
		setupMocks({ total: 100 });
		const user = userEvent.setup();

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();

		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("100,002"),
		});
	});

	test("リフレッシュボタン確認 ", async () => {
		// Arrange
		setupMocks({ total: 100 });

		// Act
		render(<ADCDatasetDataGrid />);
		expect(screen.queryByTestId("ADCDataGridToolbar")).not.toBeNull();

		// リフレッシュボタンが存在することを確認
		expect(screen.queryByTestId("RefreshOutlinedIcon")).not.toBeNull();

		// 初期表示でsetDefectが呼び出されるので一旦クリア
		setDatasetDefect.mockClear();
		const user = userEvent.setup();
		await user.click(screen.getByTestId("RefreshOutlinedIcon"));

		// リフレッシュボタン押下時はsetDatasetDefectを呼び出し
		expect(setDatasetDefect).toBeCalled();
	});
});

describe("convertFilterField (内部ロジック検証)", () => {
	// 本来private関数なのでユニットテストの対象外だが
	// 処理内容を検証したいのでコピペして確認する
	const fieldConvertMap: Record<string, string> = {
		defectClassName: "defectClass",
	};
	const convertFilterField = (
		model?: GridFilterModel,
	): GridFilterModel | undefined => {
		if (model == null) return undefined;
		return {
			...model,
			items: model.items.map((item) => ({
				...item,
				field: fieldConvertMap[item.field] || item.field,
			})),
		};
	};

	test("引数 undefined", () => {
		const outputModel = convertFilterField(undefined);
		expect(outputModel).toBeUndefined();
	});

	test("変換Mapに存在しない場合、field名を変換しないこと", () => {
		const inputModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const expectModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const outputModel = convertFilterField(inputModel);
		expect(outputModel).toStrictEqual(expectModel);
	});

	test("変換Mapに存在する場合、field名を変換すること", () => {
		const inputModel: GridFilterModel = {
			items: [{ field: "defectClassName", value: 0, operator: "is" }],
		};
		const expectModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const outputModel = convertFilterField(inputModel);
		expect(outputModel).toStrictEqual(expectModel);
	});
});
