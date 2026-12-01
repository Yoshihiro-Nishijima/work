import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as StyledTable from "~/components/elements";
import type { StyledTableInfo } from "~/components/elements";
import type { DefectRecord } from "~/features/defect-list/types";
import { DefectInfoDataGrid } from "~/features/integrated-viewer-map-info/components/DefectInfoDataGrid";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import type { modeFov } from "~/features/recipe/types";
import * as useSFovInfo from "~/features/s-fov-info/hooks/useSFovInfo";
const styledTableSpy = vi.spyOn(StyledTable, "StyledTable");

const rowHeight = 18;
const tableHeight = 15 * (rowHeight + 12) + 2;

describe("DefectInfoDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	const defect: DefectRecord = {
		defectId: 1,
		abnormality: 8.482,
		gray: 211,
		grayDiff: 67,
		layers: [1, 2, 3],
		width: 42,
		height: 168,
		caughtBy: 1,
		topLeftX: 2470,
		topLeftY: 4156,
		bottomRightX: 2490,
		bottomRightY: 4239,
		src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
		chipX: 4,
		chipY: 0,
		coordX: 3224245.68,
		coordY: 7635724.1,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 1,
		defectClass: 0,
		area: 1,
	};
	const fov: modeFov = {
		imageNo: 0,
		mfovNo: 0,
		sfovNo: 0,
		areaNo: 0,
		chipX: 0,
		chipY: 0,
		sfovX: 99_999_999,
		sfovY: 99_999_999,
		seqNo: 0,
		pixelSize: 0,
		scanMode: "",
		frame: 0,
	};

	const defectAdditionalInfoTable: StyledTableInfo[] = [
		{ item: "DefectID", value: defect.defectId },
		{ item: "Abnormality", value: defect.abnormality },
		{ item: "Class No.", value: defect.defectClass },
		{ item: "Gray [0-255]", value: defect.gray },
		{ item: "Gray Diff", value: defect.grayDiff },
		{ item: "Height [nm]", value: defect.height },
		{ item: "Width [nm]", value: defect.width },
		{ item: "Layer", value: defect.layers.join(",") },
		{ item: "CoordinateX [nm]", value: defect.coordX.toLocaleString() },
		{ item: "CoordinateY [nm]", value: defect.coordY.toLocaleString() },
		{ item: "Chip (x, y)", value: `${defect.chipX}, ${defect.chipY}` },
		{ item: "mFOV No.", value: defect.mFOVno },
		{ item: "sFOV No.", value: defect.sFOVno },
		{ item: "sFOV CoordX [nm]", value: fov.sfovX.toLocaleString() ?? "" },
		{ item: "sFOV CoordY [nm]", value: fov.sfovY.toLocaleString() ?? "" },
	];

	test("DefectInfoDataGrid 表示確認(defect選択あり)", async () => {
		const selectedDefect = defect;
		const setSelectedDefect = vi.fn();

		setSelectedDefect(selectedDefect);
		const useSelectedDefectspy = vi.spyOn(
			useSelectedDefect,
			"useSelectedDefect",
		);
		useSelectedDefectspy.mockReturnValue({ selectedDefect, setSelectedDefect });
		const useDFovInfoSpy = vi.spyOn(useSFovInfo, "useSFovInfo");
		useDFovInfoSpy.mockReturnValue(fov);

		const { container } = render(<DefectInfoDataGrid />);

		expect(useSelectedDefectspy).toBeCalledTimes(1);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		const styledTable = styledTableSpy.mock.calls[0][0];
		expect(styledTable.dataList).toStrictEqual(defectAdditionalInfoTable);
		expect(styledTable.rowHeight).toEqual(rowHeight);
	});

	test("DefectInfoDataGrid 表示確認(defect選択なし)", async () => {
		const selectedDefect = undefined;
		const setSelectedDefect = vi.fn();

		setSelectedDefect(selectedDefect);
		const useSelectedDefectspy = vi.spyOn(
			useSelectedDefect,
			"useSelectedDefect",
		);
		useSelectedDefectspy.mockReturnValue({ selectedDefect, setSelectedDefect });
		const useDFovInfoSpy = vi.spyOn(useSFovInfo, "useSFovInfo");
		useDFovInfoSpy.mockReturnValue(fov);

		const { container } = render(<DefectInfoDataGrid />);

		expect(useSelectedDefectspy).toBeCalledTimes(1);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		const styledTable = styledTableSpy.mock.calls[0][0];
		expect(styledTable.dataList).toStrictEqual([]);
		expect(styledTable.rowHeight).toEqual(rowHeight);
	});
});
