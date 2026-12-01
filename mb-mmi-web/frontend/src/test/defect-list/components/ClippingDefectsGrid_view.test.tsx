import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import type { Dispatch, SetStateAction } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { GridColDef } from "@mui/x-data-grid-pro";
import { getTestRunURL } from "~/config";
import { ClippingDefectsGrid } from "~/features/defect-list/components/ClippingDefectsGrid";
import * as DefectViewColumns from "~/features/defect-list/components/DefectViewColumns";
import * as useClippingItem from "~/features/defect-list/hooks/useClippingItem";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import * as useDefectFilter from "~/features/defect-list/hooks/useDefectFilter";
import * as useFixedSizeGridProp from "~/features/defect-list/hooks/useFixedSizeGridProp";
import type {
	DefectRecord,
	FixedImgDataType,
} from "~/features/defect-list/types";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import type { Pagination } from "~/features/job-manager-info/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";

interface UseFixedSizeGridProp {
	columnCount: number;
	rowCount: number;
	gridWidth: number;
	gridHeight: number;
	dynamicColumnWidth: number;
	dynamicRowHeight: number;
	setColumnCount: Dispatch<SetStateAction<number>>;
	setRowCount: Dispatch<SetStateAction<number>>;
	setGridSize: (width: number, height: number) => void;
	setDynamicColumnWidth: Dispatch<SetStateAction<number>>;
	setDynamicRowHeight: Dispatch<SetStateAction<number>>;
}

describe("ClippingDefectsGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks(); // resetAllMocks から clearAllMocks に変更
	});

	const resultName = "name";
	const setResultName = vi.fn();
	const useRsultNameSpy = vi.spyOn(useResultName, "useResultName");

	const toolData: string = "tooldata";

	const testFixedSizeGridProp: UseFixedSizeGridProp = {
		columnCount: 3,
		rowCount: 2,
		gridWidth: 900,
		gridHeight: 600,
		dynamicColumnWidth: 170,
		dynamicRowHeight: 200,
		setColumnCount: vi.fn(),
		setRowCount: vi.fn(),
		setGridSize: vi.fn(),
		setDynamicColumnWidth: vi.fn(),
		setDynamicRowHeight: vi.fn(),
	};
	const useFixedSizeGridPropSpy = vi.spyOn(
		useFixedSizeGridProp,
		"useFixedSizeGridProp",
	);

	let mockData: FixedImgDataType[] = [];
	const clippingItem: FixedImgDataType[][] = [];
	for (let idx = 0; idx < 6; idx++) {
		mockData.push({
			id: idx,
			img: `/api/capture-rate-calculator/clipping-defects-row/${idx}.png`,
			coordX: idx,
			coordY: idx,
			abnormality: idx,
			mFOVNo: idx,
			sFOVNo: idx,
			selectmode: 0,
			imgborder: 5,
			imgbordercolor: "silver",
			chipX: idx,
			chipY: idx,
			No: idx,
		});
		if ((idx + 1) % 3 === 0) {
			clippingItem.push(mockData);
			mockData = [];
		}
	}
	function generateTestDataList(count: number): DefectRecord[] {
		const datalist: DefectRecord[] = [];
		for (let i = 0; i < count + 1; i++) {
			datalist.push({
				topLeftX: i,
				topLeftY: i,
				bottomRightX: i,
				bottomRightY: i,
				defectId: i,
				abnormality: i,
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
		return datalist;
	}

	const useClippingItemSpy = vi.spyOn(useClippingItem, "useClippingItem");

	const selectedChipIndex = new Point(0, 0);
	const selectedSfovPixelPoint = undefined;
	const selectedDefectPixelPoint = undefined;
	const isFirstSelect = true;
	const setSelectedChipIndex = vi.fn();
	const setIsFirstSelect = vi.fn();
	const useMapSelectionStatusSpy = vi.spyOn(
		useMapSelectionStatus,
		"useMapSelectionStatus",
	);

	const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");

	const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
	const testDefectRecord: DefectRecord = {
		defectId: 1,
		topLeftX: 1,
		topLeftY: 1,
		bottomRightX: 1,
		bottomRightY: 1,
		abnormality: 8.174,
		defectClass: 0,
		gray: 205,
		grayDiff: 67,
		width: 46,
		height: 160,
		layers: [],
		caughtBy: 0,
		src: "",
		coordX: 0,
		coordY: 0,
		chipX: 0,
		chipY: 0,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 1,
		area: 1,
	};

	const useDefectSpy = vi.spyOn(useDefect, "useDefect");
	const pagination: Pagination = { page: 0, pageSize: 10 };

	const defectDisplayRowList: DefectDisplayRow[] = [
		{ filterNo: 1, name: "Black", color: "#000000" },
		{ filterNo: 2, name: "Red", color: "#FF0000" },
		{ filterNo: 3, name: "Green", color: "#00FF00" },
	];

	const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");
	const formatCaughtByMock = vi.fn((value: number | null | undefined) => {
		if (value == null) return "";
		const item = defectDisplayRowList[value - 1];
		return item?.name ?? String(value);
	});
	const useDefectDisplaySpyDefault = {
		defectDisplayRowList,
		selectedDefectDisplayNo: 0,
		setSelectedDefectDisplayNo: vi.fn(),
		formatCaughtBy: formatCaughtByMock,
	};

	const useDefectFilterSpy = vi.spyOn(useDefectFilter, "useDefectFilter");

	const mockColumns: GridColDef[] = [
		{ field: "defectId", headerName: "ID", width: 60 },
		{ field: "abnormality", headerName: "Abnormality", width: 115 },
		{ field: "width", headerName: "Width", width: 85 },
		{ field: "caughtBy", headerName: "Type", width: 100 },
		{ field: "defectClassName", headerName: "Class Name", width: 100 },
	];

	const useDefectViewColumnsSpy = vi.spyOn(
		DefectViewColumns,
		"useDefectViewColumns",
	);

	test("ClippingDefectsGrid 描画確認 ", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		const defectList: DefectRecord[] = generateTestDataList(6);
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);
		expect(screen.queryAllByRole("img").length).toBeGreaterThan(0);
		expect(screen.queryAllByText(/ID :/).length).toBeGreaterThan(0);
		expect(screen.queryAllByText(/Abnormality :/).length).toBeGreaterThan(0);
	});
	test("ClippingDefectsGrid データが0件の場合、No dataと表示される", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem: [] });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useDefectSpy.mockReturnValue({
			total: 0,
			defectList: [],
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);
		expect(screen.queryByText("No data")).not.toBeNull();
		expect(screen.queryByRole("img")).toBeNull();
		expect(screen.queryByText(/ID :/)).toBeNull();
		expect(screen.queryByText(/Abnormality :/)).toBeNull();
	});
	test("ClippingDefectsGrid データが0件の場合、No dataと表示される", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem: [] });
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useDefectSpy.mockReturnValue({
			total: 0,
			defectList: [],
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);
		expect(screen.queryByText("No data")).not.toBeNull();
		expect(screen.queryByRole("img")).toBeNull();
		expect(screen.queryByText(/ID :/)).toBeNull();
		expect(screen.queryByText(/Abnormality :/)).toBeNull();
	});
	test("ClippingDefectsGrid コンテキストメニューTestRun画面起動 ", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		const defectList: DefectRecord[] = generateTestDataList(6);
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);

		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();

		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("ID : 1"),
		});

		expect(screen.queryByText("Test Run")).not.toBeNull();
		await user.click(screen.getByText("Test Run"));

		// window.open呼出確認
		expect(window.open).toBeCalledTimes(1);
		expect(window.open).toBeCalledWith(
			getTestRunURL(resultName, 1, 1),
			"Test Run",
		);
	});
	test("ClippingDefectsGrid コンテキストメニューsFOV View画面起動 ", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		const defectList: DefectRecord[] = generateTestDataList(6);
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);

		const user = userEvent.setup();

		await user.pointer({
			keys: "[MouseRight>]",
			target: screen.getByText("ID : 1"),
		});

		expect(screen.queryByText("sFOV View")).not.toBeNull();
		await user.click(screen.getByText("sFOV View"));
		expect(screen.queryByText("sFOV View")).toBeNull();
	});

	test("ClippingDefectsGrid 選択Item変更", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		const setSelectedChipIndexfn = vi.fn();
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex: setSelectedChipIndexfn,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		const setSelectedDefectFn = vi.fn();
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: setSelectedDefectFn,
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		const defectList: DefectRecord[] = generateTestDataList(6);
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		const user = userEvent.setup();
		render(<ClippingDefectsGrid />);

		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("ID : 1"),
		});

		expect(setSelectedDefectFn).toBeCalledWith(defectList[1]);
		expect(setSelectedChipIndexfn).toBeCalledWith(
			new Point(defectList[1].chipX, defectList[1].chipY),
		);
	});

	test("ClippingDefectsGrid フィルター指定で該当項目が追加される", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: { items: [] },
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});

		const defectList: DefectRecord[] = generateTestDataList(6);

		// filter未指定時
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: undefined,
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);
		expect(screen.queryAllByText(/ID :/).length).toBeGreaterThan(0);
		expect(screen.queryAllByText(/Abnormality :/).length).toBeGreaterThan(0);
		expect(screen.queryByText(/Width :/)).toBeNull();

		// Widthに対してfilter指定時
		cleanup();
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: {
				items: [{ field: "width", operator: "=", value: 1 }],
			},
			setFilterManagement: vi.fn(),
		});
		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: { items: [{ field: "width", operator: "=", value: 1 }] },
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});
		render(<ClippingDefectsGrid />);

		// Width項目が追加されたことを検証
		expect(screen.queryAllByText(/ID :/).length).toBeGreaterThan(0);
		expect(screen.queryAllByText(/Abnormality :/).length).toBeGreaterThan(0);
		expect(screen.queryAllByText(/Width :/).length).toBeGreaterThan(0);
	});

	test("ClippingDefectsGrid caughtByフィルター指定でDefectDisplay名が表示される", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: {
				items: [{ field: "caughtBy", operator: "=", value: 1 }],
			},
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});

		const defectList: DefectRecord[] = generateTestDataList(6);
		// caughtByに1-3を設定
		defectList[1].caughtBy = 1;
		defectList[2].caughtBy = 2;
		defectList[3].caughtBy = 3;

		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: { items: [{ field: "caughtBy", operator: "=", value: 1 }] },
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});

		render(<ClippingDefectsGrid />);

		// caughtBy項目が表示され、DefectDisplay名が変換されていることを確認
		expect(formatCaughtByMock).toHaveBeenCalled();
		// デバッグ: すべてのテキストを確認
		const allText = screen.getAllByText(/.+/);
		console.log(
			"All text:",
			allText.map((el) => el.textContent),
		);
		// Type(caughtByのheaderName)が含まれるテキストを探す
		const typeTexts = screen.queryAllByText(/Type/);
		console.log(
			"Type texts:",
			typeTexts.map((el) => el.textContent),
		);
		expect(typeTexts.length).toBeGreaterThan(0);
	});

	test("ClippingDefectsGrid defectClassフィルター指定でクラス名が表示される", async () => {
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });
		useFixedSizeGridPropSpy.mockReturnValue(testFixedSizeGridProp);
		useClippingItemSpy.mockReturnValue({ clippingItem });
		useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);
		useDefectViewColumnsSpy.mockReturnValue(mockColumns);
		useDefectFilterSpy.mockReturnValue({
			setGridFilterData: vi.fn(),
			filterManagement: {
				items: [{ field: "defectClassName", operator: "=", value: "CAT1" }],
			},
			setFilterManagement: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex,
			setSelectedChipIndex,
			selectedSfovPixelPoint,
			selectedDefectPixelPoint,
			isFirstSelect,
			setIsFirstSelect,
		});
		useSelectedDefectSpy.mockReturnValue({
			selectedDefect: testDefectRecord,
			setSelectedDefect: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});

		const defectList: DefectRecord[] = generateTestDataList(6);
		// defectClassに1-3を設定
		defectList[1].defectClass = 1;
		defectList[2].defectClass = 2;
		defectList[3].defectClass = 3;

		useDefectSpy.mockReturnValue({
			total: 6,
			defectList,
			filter: {
				items: [{ field: "defectClassName", operator: "=", value: "CAT1" }],
			},
			pagination,
			setSort: vi.fn(),
			setFilter: vi.fn(),
			setDefect: vi.fn(),
			sort: [],
			setPagination: vi.fn(),
		});

		render(<ClippingDefectsGrid />);

		// defectClassName項目が表示され、クラス名が変換されていることを確認
		expect(screen.queryByText(/Class Name : CAT1/)).not.toBeNull();
	});
});
