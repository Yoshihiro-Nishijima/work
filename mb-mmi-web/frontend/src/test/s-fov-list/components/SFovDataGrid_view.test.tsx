import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { getTestRunURL } from "~/config";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import type { ResultsRecord } from "~/features/misc/types";
import { SFovDataGrid } from "~/features/s-fov-list/components/SFovDataGrid";
import * as useFovFilter from "~/features/s-fov-list/hooks/useFovFilter";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

// SizedContainer モック (ResizeObserver エラー回避のため即座に children 描画)
vi.mock("~/components/elements/SizedContainer", () => ({
	SizedContainer: ({ children }: { children: React.ReactNode }) => children,
}));

const useDefaultSelectedSFovSpy = vi.spyOn(
	useFovList,
	"useDefaultSelectedSFov",
);
useDefaultSelectedSFovSpy.mockReturnValue({
	hasSelectedSFov: true,
	initSelectedSFov: vi.fn(),
});
const setSelectedChipIndex = vi.fn();
vi.spyOn(useMapSelectionStatus, "useSetSelectedChip").mockReturnValue(
	setSelectedChipIndex,
);
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
useSFovViewModalSpy.mockReturnValue({
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen: vi.fn(),
});
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
useResultNameSpy.mockReturnValue({
	resultName: "name",
	toolData: "toolData",
	setResultName: vi.fn(),
});
const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListDefault = {
	fovList: [],
	total: 0,
	pagination: { page: 0, pageSize: 10 },
	selectedFov: [],
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useSetSFovListSpy = vi.spyOn(useFovList, "useSetSFovList");
const setFetchedFovListFn = vi.fn();
const setSelectedFovImageIdFn = vi.fn();
useSetSFovListSpy.mockReturnValue({
	setPagination: vi.fn(),
	sort: [],
	setSort: vi.fn(),
	columnVisibilityModel: undefined,
	setColumnVisibilityModel: vi.fn(),
	setSelectedFovImageId: setSelectedFovImageIdFn,
	setSelectedFovImageIdForTraining: vi.fn(),
	setFetchedFovList: setFetchedFovListFn,
	setFovList: vi.fn(),
});
const useFovFilterSpy = vi.spyOn(useFovFilter, "useFovFilter");
useFovFilterSpy.mockReturnValue({
	filter: {
		items: [],
		logicOperator: GridLogicOperator.And,
	},
	initFilterData: vi.fn(),
	setGridFilterData: vi.fn(),
	filterColumns: [],
	filterManagement: {
		items: [],
		logicOperator: GridLogicOperator.And,
	},
	setFilterManagement: vi.fn(),
});

const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
const resultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "",
	defectCount: 0,
	defectDensity: 0,
};
const refreshResultsRecord = vi.fn();
useResultsRecordSpy.mockReturnValue({
	resultsRecord,
	refreshResultsRecord,
});
const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const setSelectedDefectFn = vi.fn();
useSelectedDefectSpy.mockReturnValue({
	selectedDefect: {
		defectId: 1,
		topLeftX: 2,
		topLeftY: 3,
		bottomRightX: 4,
		bottomRightY: 5,
		abnormality: 6,
		defectClass: 7,
		gray: 8,
		grayDiff: 9,
		width: 10,
		height: 11,
		layers: [12],
		caughtBy: 13,
		src: "14",
		coordX: 15,
		coordY: 16,
		chipX: 17,
		chipY: 18,
		mFOVno: 19,
		sFOVno: 20,
		defectNo: 21,
		area: 22,
	},
	setSelectedDefect: setSelectedDefectFn,
});

describe("SFovDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	/**
	 * テストデータ生成
	 * @param count
	 * @returns
	 */
	function generateTestDataList(count: number): Fov[] {
		const datalist: Fov[] = [];
		for (let i = 1; i <= count; i++) {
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
		return datalist;
	}
	test("SFovDataGrid スナップショット 0件", () => {
		const total: number = 0;
		const fovList: Fov[] = [];
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});

		render(<SFovDataGrid />);

		// データがないことを確認
		expect(screen.queryByText("4")).toBeNull();
		expect(useFovListSpy).toBeCalledTimes(2);
	});

	test("SFovDataGrid IntegratedViewer表示確認", () => {
		const total: number = 0;
		const fovList: Fov[] = [];
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});

		render(<SFovDataGrid />);

		// DataGrid が描画されることを確認
		expect(screen.getByRole("grid")).toBeTruthy();
	});

	test("SFovDataGrid 1件", () => {
		const fovList: Fov[] = generateTestDataList(1);
		const total: number = 1;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});

		render(<SFovDataGrid />);

		// データがあることを確認
		expect(screen.queryByText("3,140,215")).not.toBeNull();

		// データがないことを確認
		expect(screen.queryByText("3,140,216")).toBeNull();
		expect(useFovListSpy).toBeCalledTimes(2);
	});

	test("選択中sFOVがある状態でmountしても選択Chipを上書きしない", () => {
		const fovList = generateTestDataList(1);
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total: 1,
			selectedFov: fovList[0],
		});

		render(<SFovDataGrid />);

		expect(setSelectedChipIndex).not.toHaveBeenCalled();
	});

	test("SFovDataGrid 2件", () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});

		render(<SFovDataGrid />);
		// データがあることを確認
		expect(screen.queryByText("3,140,215")).not.toBeNull();
		expect(screen.queryByText("3,140,216")).not.toBeNull();

		expect(useFovListSpy).toBeCalledTimes(2);
	});

	test("SFovDataGrid コンテキストメニュー Test Runクリック", async () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});
		window.open = vi.fn();

		render(<SFovDataGrid />);

		const user = userEvent.setup();
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("3,140,215"),
		});

		const contextTestRun = screen.getByText("Test Run");
		expect(contextTestRun).not.toBeNull();
		await user.click(contextTestRun);

		// window.open呼出確認
		expect(window.open).toBeCalledTimes(1);
		expect(window.open).toBeCalledWith(getTestRunURL("name", 1, 1), "Test Run");
	});
	test("SFovDataGrid コンテキストメニュー Test Runクリック mfovno=0の時は開かない", async () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		fovList[0].mfovno = 0;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});
		window.open = vi.fn();

		render(<SFovDataGrid />);

		const user = userEvent.setup();
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("3,140,215"),
		});

		const contextTestRun = screen.getByText("Test Run");
		expect(contextTestRun).not.toBeNull();
		await user.click(contextTestRun);

		expect(window.open).not.toBeCalled();
	});
	test("SFovDataGrid コンテキストメニュー Test Runクリック sfovno=0の時は開かない", async () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		fovList[0].sfovno = 0;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});
		window.open = vi.fn();

		render(<SFovDataGrid />);

		const user = userEvent.setup();
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("3,140,215"),
		});

		const contextTestRun = screen.getByText("Test Run");
		expect(contextTestRun).not.toBeNull();
		await user.click(contextTestRun);

		expect(window.open).not.toBeCalled();
	});
	// SFovDataGrid コンテキストメニュー sFOV Viewクリック のテストは、
	// URLの判定(isIntegratedViewerURL)がコンポーネントの外で行われるため、テスト不可能
	test("SFovDataGrid コンテキストメニュー IntegratedViewerURL以外ではsFOV Viewが表示されないこと", async () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});
		window.open = vi.fn();

		render(<SFovDataGrid />);

		const user = userEvent.setup();
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("3,140,215"),
		});

		const contextSFovView = screen.queryByText("sFOV View");
		expect(contextSFovView).toBeNull();
	});

	test("SFovDataGrid 選択行変更", async () => {
		const fovList: Fov[] = generateTestDataList(2);
		const total: number = 2;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});
		window.open = vi.fn();

		render(<SFovDataGrid />);

		const user = userEvent.setup();
		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("3,140,216"),
		});
		expect(setSelectedFovImageIdFn).toBeCalledWith(2);
		expect(setSelectedDefectFn).toBeCalledWith(undefined);
	});

	test("SFovDataGrid リフレッシュボタン確認", async () => {
		const fovList: Fov[] = generateTestDataList(10);
		const total: number = 10;
		useFovListSpy.mockReturnValue({
			...useFovListDefault,
			fovList,
			total,
			selectedFov: fovList[0],
		});

		const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
		const refreshResultsRecord = vi.fn();
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord,
		});

		render(<SFovDataGrid isGetResultsRecord />);

		// DataGrid が描画されることを確認
		expect(screen.getByRole("grid")).toBeTruthy();

		const user = userEvent.setup();
		vi.resetAllMocks();
		await user.click(screen.getByTestId("RefreshOutlinedIcon"));

		// リフレッシュボタン押下時は record と fovlist 再取得
		expect(setFetchedFovListFn).toBeCalledTimes(1);
		expect(refreshResultsRecord).toBeCalledTimes(1);
	});
});
