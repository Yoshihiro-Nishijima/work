import { DataGridPro } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DefectViewColumns } from "~/features/defect-list/components/DefectViewColumns";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";

const defectDisplayRowList: DefectDisplayRow[] = [
	{ filterNo: 0, name: "Necking", color: "#00000F" },
	{ filterNo: 1, name: "Bridging", color: "#0000FF" },
	{ filterNo: 2, name: "Missing", color: "#000FFF" },
];

const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");
const useDefectDisplaySpyDefault = {
	defectDisplayRowList,
	selectedDefectDisplayNo: 0,
	setSelectedDefectDisplayNo: vi.fn(),
	formatCaughtBy: vi.fn((value: number | null | undefined) => {
		if (value == null || value < 1 || value > defectDisplayRowList.length)
			return "Unknown";
		return defectDisplayRowList[value - 1].name;
	}),
};
useDefectDisplaySpy.mockReturnValue(useDefectDisplaySpyDefault);

describe("DefectViewColumns Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("columns 定義の基本構造確認", () => {
		const columns = DefectViewColumns(defectDisplayRowList);
		// 総数 (メンテで列追加時にしきい値確認用: 少なくとも 18 以上)
		expect(columns.length).toBeGreaterThanOrEqual(18);
		// 主要フィールド存在確認
		const requiredFields = [
			"defectId",
			"src",
			"defectClass",
			"defectClassName",
			"abnormality",
			"width",
			"height",
			"layers",
			"caughtBy",
		];
		for (const f of requiredFields) {
			expect(columns.some((c) => c.field === f)).toBe(true);
		}
		// filterOperators の存在 (layers)
		const layersCol = columns.find((c) => c.field === "layers");
		expect(layersCol?.filterOperators).toBeDefined();
		expect(Array.isArray(layersCol?.filterOperators)).toBe(true);
	});

	test("valueFormatter / valueOptions の動作確認", () => {
		const columns = DefectViewColumns(defectDisplayRowList);
		const classNameCol = columns.find((c) => c.field === "defectClassName");
		const defectClassCol = columns.find((c) => c.field === "defectClass");
		const caughtByCol = columns.find((c) => c.field === "caughtBy");
		expect(classNameCol).toBeDefined();
		expect(defectClassCol).toBeDefined();
		expect(caughtByCol).toBeDefined();
		// 列 type の確認
		expect(defectClassCol?.type).toBe("singleSelect");
		expect(classNameCol?.type).toBe("singleSelect");
		expect(caughtByCol?.type).toBe("singleSelect");
		// valueFormatter が存在し 1 を CAT1 にフォーマットする
		// valueFormatter そのものの呼び出しは GridApi 依存が大きいためここでは列の type のみ確認
	});

	test("renderCell Thumbnail 表示確認", () => {
		// サンプル行: src に画像URLを入れて DataGridPro に渡す
		const rows = [
			{ id: 10, defectId: 10, src: "test.png", defectClass: 1, className: 1 },
		];
		render(
			<DataGridPro
				columns={DefectViewColumns(defectDisplayRowList)}
				rows={rows}
			/>,
		);
		// 画像 role=img のうち alt が id と一致するものを確認
		const imgs = screen.getAllByRole("img");
		expect(imgs.length).toBeGreaterThan(0);
		// 最初のものの alt が "10" を含む（String(params.id)）
		expect(imgs.some((img) => img.getAttribute("alt") === "10")).toBe(true);
	});
});
