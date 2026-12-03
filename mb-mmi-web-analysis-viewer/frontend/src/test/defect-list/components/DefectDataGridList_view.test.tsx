import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getTestRunURL } from "~/config";

import * as WithSortableHeaderTooltip from "~/components/elements/DataGrid/WithSortableHeaderTooltip";
import { DefectDataGridList } from "~/features/defect-list/components/DefectDataGridList";
import * as DefectDataGridToolBar from "~/features/defect-list/components/DefectDataGridToolBar";
import * as DefectViewColumns from "~/features/defect-list/components/DefectViewColumns";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import type { Pagination } from "~/features/job-manager-info/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

// 各モックの準備
/**
 * テストデータ生成（API応答形式で返却）
 * (行選択にabnormalityの値を使用するため100000を加算)
 * @param total - 全体のデータ件数
 * @param limit - 生成するデータの上限（通常はpageSize）
 * @returns API応答形式 { total, defectList }
 */
function generateTestDataList(
	total: number,
	limit: number,
): { total: number; defectList: DefectRecord[] } {
	const actualCount = Math.min(total, limit);
	const defectList: DefectRecord[] = [];
	for (let i = 1; i <= actualCount; i++) {
		defectList.push({
			topLeftX: i,
			topLeftY: i,
			bottomRightX: i,
			bottomRightY: i,
			defectId: i,
			abnormality: 100000 + i,
			gray: i * 100,
			grayDiff: i,
			width: i,
			height: i,
			layers: [i, i + 1],
			caughtBy: 1,
			mFOVno: i,
			sFOVno: i,
			src: `/api/capture-rate-calculator/clipping-defects-row/${i}.png`,
			coordX: 254524,
			coordY: 3689585,
			chipX: i,
			chipY: i,
			defectNo: i,
			defectClass: i,
			area: i,
		});
	}
	return { total, defectList };
}

const resultName = "name";
const toolData = "toolData";
const setDefect = vi.fn();
const setSelectedChipIndex = vi.fn();
const setSelectedDefect = vi.fn();
const updateSFovViewModalOpen = vi.fn();

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
useResultNameSpy.mockReturnValue({
	resultName,
	toolData,
	setResultName: vi.fn(),
});

const useDefectSpy = vi.spyOn(useDefect, "useDefect");

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
useSelectedDefectSpy.mockReturnValue({
	selectedDefect: undefined,
	setSelectedDefect,
});

const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
useMapSelectionStatusSpy.mockReturnValue({
	selectedChipIndex: new Point(0, 0),
	setSelectedChipIndex,
	selectedSfovPixelPoint: undefined,
	selectedDefectPixelPoint: undefined,
	isFirstSelect: true,
	setIsFirstSelect: vi.fn(),
});

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
useSFovViewModalSpy.mockReturnValue({
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen,
});

const withSortableHeaderTooltipSpy = vi.spyOn(
	WithSortableHeaderTooltip,
	"WithSortableHeaderTooltip",
);
withSortableHeaderTooltipSpy.mockImplementation((cols) => cols);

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

const defectDataGridToolBarSpy = vi.spyOn(
	DefectDataGridToolBar,
	"DefectDataGridToolBar",
);
defectDataGridToolBarSpy.mockReturnValue(
	<div data-testid="DefectDataGridToolBar" />,
);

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
	useDefectSpy.mockReturnValue({
		...generateTestDataList(total, paginationValue.pageSize),
		filter: undefined,
		pagination: paginationValue,
		setSort: vi.fn(),
		setFilter: vi.fn(),
		setDefect,
		sort: [],
		setPagination: vi.fn(),
	});
};
// ------------------------------------------

describe("DefectDataGridLis", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("カラム定義およびツールバーの確認(useDefectViewColumnsの返り値)", async () => {
		// Arrange
		const total: number = 0;
		setupMocks({ total });

		// Act
		render(<DefectDataGridList />);
		expect(useDefectSpy).toHaveBeenCalledWith({ defectClass: null });

		// Assert
		// srcカラム列はないことを確認
		assertDataGridColumns(screen, [
			{ field: "defectId", headerText: "ID" },
			{ field: "defectClass", headerText: "Class No." },
			{ field: "defectClassName", headerText: "Class Name" },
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
		]);
		// DefectDataGridToolBarの表示確認
		expect(defectDataGridToolBarSpy).toBeCalledWith(
			expect.objectContaining(columns.filter((col) => col.field !== "src")),
		);
	});

	test("データが0件の場合 表示確認", async () => {
		const total: number = 0;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// データがないことを確認
		expect(screen.queryByText("1")).toBeNull();
		expect(screen.queryByText("No rows")).not.toBeNull();
		expect(screen.queryByText("0–0 of 0")).not.toBeNull();
	});

	test("データが1件の場合 表示確認", async () => {
		const total: number = 1;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// 1件目のデータが表示されることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		// 2件目以降のデータは存在しないことを確認
		expect(screen.queryByText("200")).toBeNull();
		// ページング表示の確認
		expect(screen.queryByText("1–1 of 1")).not.toBeNull();
	});

	test("データが2件の場合 表示確認", async () => {
		const total: number = 2;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// 1～2件目のデータが表示されることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		expect(screen.queryByText("200")).not.toBeNull();
		// 3件目以降のデータは存在しないことを確認
		expect(screen.queryByText("300")).toBeNull();
		// ページング表示の確認
		expect(screen.queryByText("1–2 of 2")).not.toBeNull();
	});

	test("データが1ページに収まらない場合 表示確認", async () => {
		const total: number = 100;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// 1～10件目のデータが表示されることを確認（gray値 = i * 100）
		// 1件目: gray = 100
		expect(screen.queryByText("100")).not.toBeNull();
		// 10件目: gray = 1000
		expect(screen.queryByText("1,000")).not.toBeNull();
		// 11件目以降のデータは生成されていないため表示されない
		// 11件目: gray = 1100
		expect(screen.queryByText("1,100")).toBeNull();
		// ページング表示の確認
		expect(screen.queryByText("1–10 of 100")).not.toBeNull();
	});

	test("コンテキストメニューTestRun画面起動 ", async () => {
		const total: number = 100;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();

		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("100,002"),
		});

		const contextTestRun = screen.getByText("Test Run");
		expect(contextTestRun).not.toBeNull();
		await user.click(contextTestRun);
		// window.open呼出確認
		expect(window.open).toBeCalledTimes(1);
		expect(window.open).toBeCalledWith(
			getTestRunURL(resultName, 2, 2),
			"Test Run",
		);
	});

	test("コンテキストメニューsFOV View画面起動 ", async () => {
		const total: number = 100;
		setupMocks({ total });

		render(<DefectDataGridList />);

		const user = userEvent.setup();

		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("100,002"),
		});

		const contextSFovView = screen.getByText("sFOV View");
		expect(contextSFovView).not.toBeNull();
		await user.click(contextSFovView);

		expect(updateSFovViewModalOpen).toBeCalledWith(true);
	});

	test("選択行変更", async () => {
		const total: number = 100;
		const defectList = generateTestDataList(
			total,
			defaultPagination.pageSize,
		).defectList;
		setupMocks({ total });

		const user = userEvent.setup();
		render(<DefectDataGridList />);

		// 2行目を選択
		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("100,002"),
		});

		expect(setSelectedDefect).toBeCalledWith(defectList[1]);
		expect(setSelectedChipIndex).toBeCalledWith(
			new Point(defectList[1].chipX, defectList[1].chipY),
		);
	});

	test("リフレッシュボタン確認 ", async () => {
		const total: number = 100;
		setupMocks({ total });

		render(<DefectDataGridList />);

		// 初期表示でsetDefectが呼び出されるので一旦クリア
		setDefect.mockClear();
		const user = userEvent.setup();
		await user.click(screen.getByTestId("RefreshOutlinedIcon"));

		// リフレッシュボタン押下時はsetDefectを呼び出し
		expect(setDefect).toBeCalled();
	});
});
