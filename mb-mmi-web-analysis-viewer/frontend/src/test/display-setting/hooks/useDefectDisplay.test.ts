import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as getDefectDisplayList from "~/features/display-setting/api/getDefectDisplayList";
import { useDefectDisplay } from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";
import defectDisplay from "~/mocks/defect_display.json";

const getDefectDisplayListSpy = vi.spyOn(
	getDefectDisplayList,
	"getDefectDisplayList",
);
getDefectDisplayListSpy.mockResolvedValue(defectDisplay);

const defaultSelectedDefectDisplayNo: DefectDisplayRow[] = [
	{ name: "Filter", color: "#000000", filterNo: 1 },
	{ name: "Filter", color: "#000000", filterNo: 2 },
	{ name: "Filter", color: "#000000", filterNo: 3 },
	{ name: "Filter", color: "#000000", filterNo: 4 },
	{ name: "Filter", color: "#000000", filterNo: 5 },
	{ name: "Filter", color: "#000000", filterNo: 6 },
	{ name: "Filter", color: "#000000", filterNo: 7 },
	{ name: "Filter", color: "#000000", filterNo: 8 },
];

const testSelectedDefectDisplay: DefectDisplayRow[] = [
	{ name: "Black", color: "#000000", filterNo: 1 },
	{ name: "Red", color: "#ff0000", filterNo: 2 },
	{ name: "Green", color: "#00ff00", filterNo: 3 },
	{ name: "Blue", color: "#0000FF", filterNo: 4 },
	{ name: "White", color: "#ffffff", filterNo: 5 },
	{ name: "Necking", color: "#00ffff", filterNo: 6 },
	{ name: "Bridging", color: "#ffff00", filterNo: 7 },
	{ name: "Missing", color: "#ff00ff", filterNo: 8 },
];

describe("useDefectDisplay", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期値がセットされること", () => {
		const { result } = renderHook(() => useDefectDisplay(), { wrapper });
		expect(result.current.defectDisplayRowList).toStrictEqual(
			defaultSelectedDefectDisplayNo,
		);
		expect(result.current.selectedDefectDisplayNo).toStrictEqual(0);
	});

	test("API取得値がセットされること", async () => {
		const { result } = renderHook(() => useDefectDisplay(), { wrapper });
		await waitFor(() => {
			expect(result.current.defectDisplayRowList).toStrictEqual(
				testSelectedDefectDisplay,
			);
		});
	});

	test("setSelectedDefectDisplayNoの確認", async () => {
		const expectSelectedDegfectDisplayNo = 1;
		const { result } = renderHook(() => useDefectDisplay(), { wrapper });
		result.current.setSelectedDefectDisplayNo(expectSelectedDegfectDisplayNo);
		await waitFor(() => {
			expect(result.current.selectedDefectDisplayNo).toStrictEqual(
				expectSelectedDegfectDisplayNo,
			);
		});
	});

	test("formatCaughtByの確認", async () => {
		const { result } = renderHook(() => useDefectDisplay(), { wrapper });
		await waitFor(() => {
			expect(result.current.defectDisplayRowList).toStrictEqual(
				testSelectedDefectDisplay,
			);
		});
		// 正常値: 1始まりのindex
		expect(result.current.formatCaughtBy(1)).toBe("Black");
		expect(result.current.formatCaughtBy(2)).toBe("Red");
		expect(result.current.formatCaughtBy(3)).toBe("Green");
		expect(result.current.formatCaughtBy(4)).toBe("Blue");
		expect(result.current.formatCaughtBy(5)).toBe("White");
		expect(result.current.formatCaughtBy(6)).toBe("Necking");
		expect(result.current.formatCaughtBy(7)).toBe("Bridging");
		expect(result.current.formatCaughtBy(8)).toBe("Missing");
		// 範囲外
		expect(result.current.formatCaughtBy(0)).toBe("");
		expect(result.current.formatCaughtBy(9)).toBe("");
		// null/undefined
		expect(result.current.formatCaughtBy(null)).toBe("");
		expect(result.current.formatCaughtBy(undefined)).toBe("");
	});
});
