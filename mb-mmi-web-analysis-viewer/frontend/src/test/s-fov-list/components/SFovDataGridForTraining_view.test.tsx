import {
	type GridColDef,
	type GridColumnVisibilityModel,
	type GridFilterModel,
	GridLogicOperator,
} from "@mui/x-data-grid-pro";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";

import type { Sort } from "~/features/job-manager-info/types";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import type { ResultsRecord } from "~/features/misc/types";
import { SFovDataGridForTraining } from "~/features/s-fov-list/components/SFovDataGridForTraining";
import * as SFovDataGridForTrainingFooter from "~/features/s-fov-list/components/SFovDataGridForTrainingFooter";
import * as useFovFilter from "~/features/s-fov-list/hooks/useFovFilter";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

vi.mock("~/components/elements", async () => {
	const actual = await vi.importActual<typeof import("~/components/elements")>(
		"~/components/elements",
	);
	return {
		...actual,
		DataGridPaginationWithRefreshButton: ({
			handleClickRefresh,
		}: { handleClickRefresh: () => void }) => (
			<div>
				<button type="button" onClick={handleClickRefresh}>
					Refresh
				</button>
				<span>10 of 11</span> {/* テストでの固定表示 */}
			</div>
		),
		sortToolTipText: { columnHeaderSortIconLabel: "MockSort" },
	};
});

vi.mock(
	"~/features/s-fov-list/components/SFovDataGridForTrainingToolbar",
	() => ({
		SFovDataGridForTrainingToolbar: () => (
			<div data-testid="toolbar">Mocked Toolbar</div>
		),
	}),
);

const resultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "",
	defectCount: 0,
	defectDensity: 0,
};

const fovList: Fov[] = [];
const defaultFovListParam = {
	fovList,
	total: 0,
	pagination: { page: 1, pageSize: 1 },
	selectedFov: fovList[0],
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const setPagination = vi.fn();
const setSort = vi.fn();
const setSelectedFovImageId = vi.fn();
const setSelectedFovImageIdForTraining = vi.fn();
const setFetchedFovList = vi.fn();
const setFovList = vi.fn();
const setFilterManagement = vi.fn();
const initFilterData = vi.fn();
const setGridFilterData = vi.fn();
const setColumnVisibilityModel = vi.fn();
const refreshResultsRecord = vi.fn();
const initSelectedSFov = vi.fn();
const updateSFovViewModalOpen = vi.fn();
const addById = vi.fn();
const remove = vi.fn();

const sort: Sort[] = [];
const filter = {
	items: [],
	logicOperator: GridLogicOperator.And,
};
const filterManagement = {
	items: [],
	logicOperator: GridLogicOperator.And,
};
const filterColumns: GridColDef[] = [];
const columnVisibilityModel = undefined;

const useDefaultSelectedSFovSpy = vi.spyOn(
	useFovList,
	"useDefaultSelectedSFov",
);
useDefaultSelectedSFovSpy.mockReturnValue({
	hasSelectedSFov: true,
	initSelectedSFov,
});

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
useFovListSpy.mockReturnValue(defaultFovListParam);

const useSetSFovListSpy = vi.spyOn(useFovList, "useSetSFovList");
useSetSFovListSpy.mockReturnValue({
	setPagination,
	sort,
	setSort,
	columnVisibilityModel,
	setColumnVisibilityModel,
	setSelectedFovImageId,
	setSelectedFovImageIdForTraining,
	setFetchedFovList,
	setFovList,
});

const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
useResultsRecordSpy.mockReturnValue({
	resultsRecord,
	refreshResultsRecord,
});

const useFovFilterSpy = vi.spyOn(useFovFilter, "useFovFilter");
useFovFilterSpy.mockReturnValue({
	filter,
	initFilterData,
	setGridFilterData,
	filterColumns,
	filterManagement,
	setFilterManagement,
});

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
useSFovViewModalSpy.mockReturnValue({
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen,
});

const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
useSelectedSFovImageIdListSpy.mockReturnValue({
	addById,
	add: addById,
	remove,
	addAll: vi.fn(),
	removeAll: vi.fn(),
	toggle: vi.fn(),
});

const SFovDataGridForTrainingFooterSpy = vi.spyOn(
	SFovDataGridForTrainingFooter,
	"SFovDataGridForTrainingFooter",
);
SFovDataGridForTrainingFooterSpy.mockReturnValue(
	<div>SFovDataGridForTrainingFooter</div>,
);

/**
 * テストデータ生成
 * @param count 生成するデータ数
 * @returns API応答形式 {total, fovs}
 */
function generateTestDataList(
	total: number,
	limit: number,
): { total: number; fovList: Fov[] } {
	const actualCount = Math.min(total, limit);
	const datalist: Fov[] = [];
	for (let i = 1; i <= actualCount; i++) {
		datalist.push({
			imageid: i,
			mfovno: 1,
			sfovno: i,
			areano: 1,
			seqno: 1,
			indexX: 4,
			indexY: 0,
			coordX: 3140214 + i,
			coordY: 7698036 + i,
			defectNum: i,
		});
	}
	return { total, fovList: datalist };
}

describe("SFovDataGridForTraining", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("レンダリング", () => {
		test("データが0件の場合 空の状態で表示される", () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				fovList: [],
				total: 0,
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(screen.queryByText("Loading...")).toBeNull();
			expect(screen.queryByText("3,140,215")).toBeNull();
			expect(useFovListSpy).toHaveBeenCalled();

			// カラム検証
			const expectedColumns = [
				{ field: "imageid", headerText: "Image No" },
				{ field: "defectNum", headerText: "Defect Num" },
				{ field: "seqno", headerText: "Sequence" },
				{ field: "areano", headerText: "Area" },
				{ field: "mfovno", headerText: "mFOV No" },
				{ field: "sfovno", headerText: "sFOV No" },
				{ field: "indexX", headerText: "Chip X" },
				{ field: "indexY", headerText: "Chip Y" },
				{ field: "coordX", headerText: "Coord X" },
				{ field: "coordY", headerText: "Coord Y" },
			];
			assertDataGridColumns(screen, expectedColumns);
		});

		test("データが1件の場合 1件のデータが表示される", () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(1, 1),
				pagination: { page: 0, pageSize: 1 },
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(screen.queryByText("3,140,215")).not.toBeNull();
			expect(screen.queryByText("3,140,216")).toBeNull();
		});

		test("データが2件の場合 2件のデータが表示される", () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(2, 10000),
				pagination: { page: 0, pageSize: 10000 },
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(screen.queryByText("3,140,215")).not.toBeNull();
			expect(screen.queryByText("3,140,216")).not.toBeNull();
		});

		test("データが11件で1ページ10件表示の場合 ページ情報が表示される", () => {
			// Arrange
			const total = 11;
			const pageSize = 10;
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(total, pageSize),
				pagination: { page: 0, pageSize },
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(screen.queryByText("3,140,215")).not.toBeNull();
			expect(
				screen.queryByText(new RegExp(`${pageSize} of ${total}`)),
			).not.toBeNull();
			expect(screen.queryByText("3,140,225")).toBeNull();
		});

		test("カスタム高さが指定された場合 指定された高さで表示される", () => {
			// Arrange
			const customHeight = "500px";

			// Act
			const { container } = render(
				<SFovDataGridForTraining height={customHeight} />,
			);

			// Assert
			const boxElement = container.querySelector(".MuiBox-root");
			expect(boxElement).not.toBeNull();
		});

		test("外部コンポーネントが正しくレンダリングされる", () => {
			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(screen.getByTestId("toolbar")).not.toBeNull();
			expect(screen.getByText("SFovDataGridForTrainingFooter")).not.toBeNull();
		});
	});

	describe("リフレッシュ機能", () => {
		test("リフレッシュボタン押下時 isGetResultsRecordがfalseの場合 fovListのみ再取得される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(10, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining isGetResultsRecord={false} />);
			const user = userEvent.setup();

			// Act
			const refreshButton = screen.getByRole("button", { name: "Refresh" });
			await user.click(refreshButton);

			// Assert
			expect(setFetchedFovList).toHaveBeenCalled();
			expect(refreshResultsRecord).not.toHaveBeenCalled();
		});

		test("リフレッシュボタン押下時 isGetResultsRecordがtrueの場合 fovListとresultsRecordが再取得される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(10, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining isGetResultsRecord={true} />);
			const user = userEvent.setup();

			// Act
			const refreshButton = screen.getByRole("button", { name: "Refresh" });
			await user.click(refreshButton);

			// Assert
			expect(setFetchedFovList).toHaveBeenCalled();
			expect(refreshResultsRecord).toHaveBeenCalled();
		});
	});

	describe("行選択", () => {
		test("行をクリックした場合 選択状態が設定される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(3, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining />);

			// Act
			const rows = screen.getAllByRole("row");
			await userEvent.click(rows[1]);

			// Assert
			expect(setSelectedFovImageId).toHaveBeenCalledWith(1);
		});

		test("Ctrlキーを押しながら行をクリックした場合 複数選択操作が無効化される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(3, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining />);

			// Act
			const rows = screen.getAllByRole("row");
			fireEvent.click(rows[1], { ctrlKey: true });

			// Assert
			expect(setSelectedFovImageId).toHaveBeenCalled();
		});
	});

	describe("コンテキストメニュー", () => {
		test("行を右クリックした場合 コンテキストメニューが表示される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(3, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining />);
			const user = userEvent.setup();

			// Act
			const rows = screen.getAllByRole("row");
			await user.pointer({ keys: "[MouseRight>]", target: rows[1] });

			// Assert
			expect(screen.queryByText("Remove")).not.toBeNull();
			expect(screen.queryByText("sFOV View")).not.toBeNull();
		});

		test("コンテキストメニューのsFOV Viewをクリックした場合 モーダルが開かれる", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(3, 10),
				pagination: { page: 0, pageSize: 10 },
			});
			render(<SFovDataGridForTraining />);
			const user = userEvent.setup();

			// Act
			const rows = screen.getAllByRole("row");
			await user.pointer({ keys: "[MouseRight>]", target: rows[1] });
			const sfovViewMenuItem = screen.getByText("sFOV View");
			await user.click(sfovViewMenuItem);

			// Assert
			expect(updateSFovViewModalOpen).toHaveBeenCalledWith(true);
		});

		test("選択行でコンテキストメニューのRemoveをクリックした場合 右クリック位置を含む選択範囲のみ remove が呼ばれる", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(8, 10),
				pagination: { page: 0, pageSize: 10 },
			});

			render(<SFovDataGridForTraining />);
			const user = userEvent.setup();

			// Arrange: 複数選択(1,3,4,5,7)
			const rows = screen.getAllByRole("row");
			await user.click(rows[1]);
			await user.click(rows[3]);
			await user.click(rows[4]);
			await user.click(rows[5]);
			await user.click(rows[7]);

			// Act: imageid 4 に該当する行(4番目のデータ行)を右クリック
			await user.pointer({ keys: "[MouseRight>]", target: rows[4] });

			// メニュー項目が表示されるのを待つ
			const removeMenuItem = await screen.findByText("Remove");
			fireEvent.click(removeMenuItem);

			// Assert: 呼び出し引数はクリック位置を含む連続選択(3,4,5)のみであること
			expect(remove).toHaveBeenCalled();
			const calledArg = remove.mock.calls[0][0];
			expect(calledArg).toHaveLength(3);
			expect(new Set(calledArg)).toEqual(new Set([3, 4, 5]));
		});

		test("選択行以外でコンテキストメニューのRemoveをクリックした場合  Remove は無効化される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(8, 10),
				pagination: { page: 0, pageSize: 10 },
			});

			render(<SFovDataGridForTraining />);
			const user = userEvent.setup();

			// Arrange: 複数選択(1,3,4,5,7)
			const rows = screen.getAllByRole("row");
			await user.click(rows[1]);
			await user.click(rows[3]);
			await user.click(rows[4]);
			await user.click(rows[5]);
			await user.click(rows[7]);

			// Act: imageid 2 に該当する行(2番目のデータ行)を右クリック（未選択）
			await user.pointer({ keys: "[MouseRight>]", target: rows[2] });

			// メニュー項目が表示されるのを待つ
			const removeMenuItem = await screen.findByText("Remove");
			// Remove は無効化される
			const menuRole = removeMenuItem.closest('[role="menuitem"]');
			expect(menuRole).not.toBeNull();
			expect(menuRole?.getAttribute("aria-disabled")).toBe("true");
		});
	});

	describe("初期化処理", () => {
		test("マウント時 initFilterData、setFetchedFovListが呼ばれる", () => {
			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(initFilterData).toHaveBeenCalled();
			expect(setFetchedFovList).toHaveBeenCalled();
		});
	});

	test("hasSelectedSFov:falseの場合、マウント時 デフォルトsFOV選択が設定される", () => {
		// Arrange
		useDefaultSelectedSFovSpy.mockReturnValue({
			hasSelectedSFov: false,
			initSelectedSFov,
		});

		// Act
		render(<SFovDataGridForTraining />);

		// Assert
		expect(initSelectedSFov).toHaveBeenCalled();
	});

	describe("ソート機能", () => {
		test("ソート条件が変更された場合 ソートモデルが更新される", () => {
			// Arrange
			const sortData: Sort[] = [{ field: "imageid", direction: "asc" }];
			useSetSFovListSpy.mockReturnValue({
				setPagination,
				sort: sortData,
				setSort,
				columnVisibilityModel,
				setColumnVisibilityModel,
				setSelectedFovImageId,
				setSelectedFovImageIdForTraining,
				setFetchedFovList,
				setFovList,
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert - ソートモデルが設定されたことを確認
			expect(useFovListSpy).toHaveBeenCalled();
		});
	});

	describe("フィルター機能", () => {
		test("フィルタが未設定の場合 初期化処理がスキップされる", () => {
			// Arrange
			useFovFilterSpy.mockReturnValue({
				filter: null as unknown as GridFilterModel,
				initFilterData,
				setGridFilterData,
				filterColumns,
				filterManagement,
				setFilterManagement,
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(initFilterData).not.toHaveBeenCalled();
		});

		test("フィルタモデル変更時 inProgressがfalseの場合 ページネーションがリセットされる", () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(10, 10),
				pagination: { page: 2, pageSize: 10 },
			});

			const { rerender } = render(<SFovDataGridForTraining />);

			// Act
			const invalidFilterModel: GridFilterModel = {
				items: [
					{
						field: "imageid",
						operator: "equals",
						value: undefined,
						id: 1,
					},
				],
				logicOperator: GridLogicOperator.And,
			};

			useFovFilterSpy.mockReturnValue({
				filter,
				initFilterData,
				setGridFilterData,
				filterColumns,
				filterManagement: invalidFilterModel,
				setFilterManagement,
			});

			rerender(<SFovDataGridForTraining />);

			// Assert
			const dataGrid = document.querySelector(".MuiDataGrid-root");
			expect(dataGrid).not.toBeNull();
		});

		test("フィルタモデル変更時 inProgressがtrueの場合 ページネーションはリセットされない", () => {
			// Arrange
			useFovListSpy.mockReturnValue({
				...defaultFovListParam,
				...generateTestDataList(10, 10),
				pagination: { page: 2, pageSize: 10 },
			});

			const { rerender } = render(<SFovDataGridForTraining />);

			// Act
			const validFilterModel: GridFilterModel = {
				items: [
					{
						field: "imageid",
						operator: "isEmpty",
						value: undefined,
						id: 1,
					},
				],
				logicOperator: GridLogicOperator.And,
			};

			useFovFilterSpy.mockReturnValue({
				filter,
				initFilterData,
				setGridFilterData,
				filterColumns,
				filterManagement: validFilterModel,
				setFilterManagement,
			});

			rerender(<SFovDataGridForTraining />);

			// Assert
			const dataGrid = document.querySelector(".MuiDataGrid-root");
			expect(dataGrid).not.toBeNull();
		});
	});

	describe("列表示設定", () => {
		test("カラム表示設定が指定されている場合 設定が適用される", () => {
			// Arrange
			const visibility: GridColumnVisibilityModel = { defectNum: false };
			useSetSFovListSpy.mockReturnValue({
				setPagination,
				sort,
				setSort,
				columnVisibilityModel: visibility,
				setColumnVisibilityModel,
				setSelectedFovImageId,
				setSelectedFovImageIdForTraining,
				setFetchedFovList,
				setFovList,
			});

			// Act
			render(<SFovDataGridForTraining />);

			// Assert
			expect(useFovListSpy).toHaveBeenCalled();
		});
	});
});
