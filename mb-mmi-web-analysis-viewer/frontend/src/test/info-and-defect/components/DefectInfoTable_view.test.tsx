import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { StyledTableInfo } from "~/components/elements";
import * as StyledTable from "~/components/elements";
import { DefectInfoTable } from "~/features/info-and-defect/components/DefectInfoTable";
import * as useImagesDefectInfo from "~/features/info-and-defect/hooks/useDefectInfo";

const styledTableSpy = vi.spyOn(StyledTable, "StyledTable");

// DefectInfoTableのローカル変数定義
const rowHeight = 20;
const tableHeight = 4 * (rowHeight + 12) + 2;

const useImagesDefectInfoSpy = vi.spyOn(
	useImagesDefectInfo,
	"useImagesDefectInfo",
);

describe("DefectInfoTable Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("DefectInfoTable データ表示確認", async () => {
		const defectInfoTable: StyledTableInfo[] = [
			{ item: "Defects", value: 100 },
			{ item: "Density", value: "658224 / mm²" },
		];

		useImagesDefectInfoSpy.mockReturnValue({ defectInfoTable });

		const { container } = render(<DefectInfoTable />);

		await waitFor(() => {
			expect(useImagesDefectInfoSpy).toBeCalledTimes(1);

			// 各値が表示されていることを確認
			expect(screen.queryByText("100")).not.toBeNull();
			expect(screen.queryByText("658224 / mm²")).not.toBeNull();

			// Box コンポーネントの height 検証
			const box = container.querySelector(".MuiBox-root");
			expect(box).not.toBeNull();
			const boxStyle = window.getComputedStyle(box as Element);
			expect(boxStyle.height).toBe(`${tableHeight}px`);
			expect(boxStyle.overflow).toBe("auto");

			// StyledTableに正しいpropsが渡されていることを確認
			const styledTable = styledTableSpy.mock.calls[0][0];
			expect(styledTable.dataList).toStrictEqual(defectInfoTable);
		});
	});

	test("DefectInfoTable 空のデータで描画確認", () => {
		const defectInfoTable: StyledTableInfo[] = [];

		useImagesDefectInfoSpy.mockReturnValue({ defectInfoTable });

		const { container } = render(<DefectInfoTable />);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		// テーブルは存在するが行がないことを確認
		const rows = container.querySelectorAll("tbody tr");
		expect(rows.length).toBe(0);
	});
});
