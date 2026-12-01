import type { SxProps, Theme } from "@mui/material";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";
import { DefectDataGrid } from "~/features/info-and-defect/components/DefectDataGrid";
import * as useDefect from "~/features/info-and-defect/hooks/useDefect";

describe("DefectDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	const verifyColumnHeaders = () => {
		const expectedColumns = [
			"ID",
			"Class No.",
			"Class Name",
			"Abnormality",
			"Width",
			"Height",
			"GrayScale",
			"GrayScaleDiff",
			"Layer",
			"Type",
			"Area",
			"mFOV No",
			"sFOV No",
			"Chip X",
			"Chip Y",
			"Coord X",
			"Coord Y",
		];

		for (const columnName of expectedColumns) {
			expect(screen.queryByText(columnName)).not.toBeNull();
		}
	};

	/**
	 * テストデータ生成
	 * 行選択の識別のため、、abnormalityに100000を加算
	 * @param count
	 * @returns
	 */
	function generateTestDataList(count: number): DefectRecord[] {
		const datalist: DefectRecord[] = [];
		for (let i = 1; i < count + 1; i++) {
			datalist.push({
				defectId: i,
				topLeftX: i,
				topLeftY: i,
				bottomRightX: i,
				bottomRightY: i,
				abnormality: 100000 + i,
				defectClass: i,
				gray: i * 100,
				grayDiff: i,
				width: i,
				height: i,
				layers: [i, i + 1],
				caughtBy: 1,
				src: "sfov-thumbnail-clip.png",
				coordX: 254524,
				coordY: 3689585,
				chipX: 4,
				chipY: 0,
				mFOVno: 1,
				sFOVno: 1,
				defectNo: 1,
				area: 1,
			});
		}
		return datalist;
	}

	const gridStyle: SxProps<Theme> = {
		height: "calc(100% - 178px)",
	};
	const defectDisplayRowList: DefectDisplayRow[] = [
		{ filterNo: 0, name: "Necking", color: "#00000F" },
		{ filterNo: 1, name: "Bridging", color: "#0000FF" },
		{ filterNo: 2, name: "Missing", color: "#000FFF" },
	];
	const selectedDefectDisplayNo = 0;
	const setSelectedDefect = vi.fn();
	const updateTestRunDefect = vi.fn();
	const setDefect = vi.fn();
	const setSelectedDefectDisplayNo = vi.fn();

	const useDefectSpy = vi.spyOn(useDefect, "useDefect");
	const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");
	test("DefectDataGrid データが0件の場合 描画確認", () => {
		const total: number = 0;
		const defectList: DefectRecord[] = [];
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);

		expect(screen.getByTestId("ColumnIconIcon")).not.toBeNull();
		expect(screen.getByTestId("FilterListIcon")).not.toBeNull();
		verifyColumnHeaders();

		expect(screen.queryByText("1")).toBeNull();
		expect(screen.queryByText("No rows")).not.toBeNull();
		expect(useDefectSpy).toBeCalledTimes(1);
		expect(setDefect).toBeCalledTimes(1);
	});

	test("DefectDataGrid データが1件の場合 描画確認", () => {
		const total: number = 1;
		const defectList: DefectRecord[] = generateTestDataList(1);
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);

		expect(screen.getByTestId("ColumnIconIcon")).not.toBeNull();
		expect(screen.getByTestId("FilterListIcon")).not.toBeNull();
		verifyColumnHeaders();
		// データが1件のみあることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		expect(screen.queryByText("200")).toBeNull();
		expect(screen.queryByText("No rows")).toBeNull();
		expect(useDefectSpy).toBeCalledTimes(1);
		expect(setDefect).toBeCalledTimes(1);
	});

	test("DefectDataGrid データが2件の場合 描画確認", async () => {
		const total: number = 2;
		const defectList: DefectRecord[] = generateTestDataList(2);
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);
		expect(screen.getByTestId("ColumnIconIcon")).not.toBeNull();
		expect(screen.getByTestId("FilterListIcon")).not.toBeNull();
		verifyColumnHeaders();

		// データがあることを確認
		expect(screen.queryByText("100")).not.toBeNull();
		expect(screen.queryByText("200")).not.toBeNull();
		expect(screen.queryByText("No rows")).toBeNull();
		expect(useDefectSpy).toBeCalledTimes(1);
		expect(setDefect).toBeCalledTimes(1);
	});

	test("DefectDataGrid データが100件の場合 描画確認", async () => {
		const total: number = 100;
		const defectList: DefectRecord[] = generateTestDataList(100);
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);
		expect(screen.getByTestId("ColumnIconIcon")).not.toBeNull();
		expect(screen.getByTestId("FilterListIcon")).not.toBeNull();
		verifyColumnHeaders();

		await waitFor(() => {
			// データがあることを確認
			expect(screen.queryAllByText("100")).not.toBeNull();
			expect(screen.queryByText("10,000")).not.toBeNull();
			expect(screen.queryByText("No rows")).toBeNull();
			expect(useDefectSpy).toBeCalledTimes(1);
			expect(setDefect).toBeCalledTimes(1);
		});
	});

	test("DefectDataGrid 行選択の動作を確認", async () => {
		const total: number = 100;
		const defectList: DefectRecord[] = generateTestDataList(100);
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		const user = userEvent.setup();
		render(<DefectDataGrid sx={gridStyle} />);

		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("100,002"),
		});

		expect(setSelectedDefect).toBeCalledWith(defectList[1]);
	});

	test("DefectDataGrid グリッドヘッダーメニューが表示されないことを確認", () => {
		const total: number = 1;
		const defectList: DefectRecord[] = generateTestDataList(1);
		const selectedDefect: DefectRecord | undefined = undefined;

		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);

		expect(
			document.getElementsByClassName("MuiDataGrid-menuIconButton")[0],
		).not.toBeDefined();

		expect(screen.queryByTitle("Sort")).toBeDefined();
		expect(screen.getByTestId("ColumnIconIcon")).not.toBeNull();
		expect(screen.getByTestId("FilterListIcon")).not.toBeNull();
		verifyColumnHeaders();
		expect(useDefectSpy).toBeCalledTimes(1);
	});

	test("DefectDataGrid defectIdがない場合 defectNoを使うことを確認", async () => {
		// defectIdを削除してdefectNoのみにする（TestRun結果想定）
		const removeDefectId = (defectList: DefectRecord[]): DefectRecord[] =>
			defectList.map((defect, index) => ({
				...defect,
				defectId: undefined as unknown as number,
				defectNo: index + 1,
			}));

		const defectListWithoutId = removeDefectId(generateTestDataList(2));

		useDefectSpy.mockReturnValue({
			total: 2,
			defectList: defectListWithoutId,
			selectedDefect: undefined,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		const user = userEvent.setup();
		render(<DefectDataGrid sx={gridStyle} />);

		await waitFor(() => {
			expect(screen.queryByText("100,001")).not.toBeNull();
			expect(screen.queryByText("100,002")).not.toBeNull();
		});

		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByText("100,002"),
		});

		expect(setSelectedDefect).toHaveBeenCalledTimes(1);

		expect(setSelectedDefect.mock.calls[0][0].defectId).toBeUndefined();
		expect(setSelectedDefect.mock.calls[0][0].defectNo).toBe(2);
	});

	test("DefectDataGrid defectClassによってClass Nameが変わることを確認", async () => {
		const defectList: DefectRecord[] = generateTestDataList(3);
		// defectClassを上から順に0、5、11に設定
		defectList[0].defectClass = 0;
		defectList[1].defectClass = 5;
		defectList[2].defectClass = 11;
		defectList[0].abnormality = 3;
		defectList[1].abnormality = 2;
		defectList[2].abnormality = 1;
		useDefectSpy.mockReturnValue({
			total: 3,
			defectList,
			selectedDefect: undefined,
			setSelectedDefect,
			updateTestRunDefect,
			setDefect,
			filteredDefects: [],
			setFilteredDefects(_) {},
		});
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDataGrid sx={gridStyle} />);

		await waitFor(() => {
			const cells = document.querySelectorAll('[data-field="defectClassName"]');

			// defectClass = 0 の場合、Class Nameが空欄
			expect(cells[1]?.textContent).toBe("");
			// defectClass = 5 の場合、Class NameがCAT+defectClass
			expect(cells[2]?.textContent).toBe(`CAT${defectList[1].defectClass}`);
			// defectClass = 11 の場合、Class NameがUnknown
			expect(cells[3]?.textContent).toBe("Unknown");
		});
	});
});
