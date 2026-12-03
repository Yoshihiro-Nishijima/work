import { describe, expect, test } from "vitest";
import {
	CLASS_NAMES,
	createFormatCaughtBy,
	formatClassName,
} from "~/features/defect-list/utils/defectFormatters";

describe("defectFormatters", () => {
	describe("CLASS_NAMES", () => {
		test("定義値の確認", () => {
			expect(CLASS_NAMES.length).toBe(12);
			expect(CLASS_NAMES[0]).toEqual({ value: -1, label: "Unknown" });
			expect(CLASS_NAMES[1]).toEqual({ value: 0, label: "" });
			expect(CLASS_NAMES[2]).toEqual({ value: 1, label: "CAT1" });
			expect(CLASS_NAMES[11]).toEqual({ value: 10, label: "CAT10" });
		});
	});

	describe("formatClassName", () => {
		test("正常値", () => {
			expect(formatClassName(-1)).toBe("Unknown");
			expect(formatClassName(0)).toBe("");
			expect(formatClassName(1)).toBe("CAT1");
			expect(formatClassName(5)).toBe("CAT5");
			expect(formatClassName(10)).toBe("CAT10");
		});

		test("範囲外の値", () => {
			expect(formatClassName(11)).toBe("Unknown");
			expect(formatClassName(-2)).toBe("Unknown");
			expect(formatClassName(999)).toBe("Unknown");
		});

		test("null/undefined", () => {
			expect(formatClassName(null)).toBe("Unknown");
			expect(formatClassName(undefined)).toBe("Unknown");
		});
	});

	describe("createFormatCaughtBy", () => {
		const defectDisplayList = [
			{ name: "Necking" },
			{ name: "Bridging" },
			{ name: "Missing" },
		];

		test("正常値(1始まりのindex)", () => {
			const formatCaughtBy = createFormatCaughtBy(defectDisplayList);
			expect(formatCaughtBy(1)).toBe("Necking");
			expect(formatCaughtBy(2)).toBe("Bridging");
			expect(formatCaughtBy(3)).toBe("Missing");
		});

		test("範囲外の値", () => {
			const formatCaughtBy = createFormatCaughtBy(defectDisplayList);
			expect(formatCaughtBy(0)).toBe("");
			expect(formatCaughtBy(4)).toBe("");
			expect(formatCaughtBy(-1)).toBe("");
		});

		test("null/undefined", () => {
			const formatCaughtBy = createFormatCaughtBy(defectDisplayList);
			expect(formatCaughtBy(null)).toBe("");
			expect(formatCaughtBy(undefined)).toBe("");
		});

		test("空配列", () => {
			const formatCaughtBy = createFormatCaughtBy([]);
			expect(formatCaughtBy(1)).toBe("");
			expect(formatCaughtBy(null)).toBe("");
		});

		test("クロージャの独立性", () => {
			const list1 = [{ name: "Type1" }];
			const list2 = [{ name: "Type2" }];
			const format1 = createFormatCaughtBy(list1);
			const format2 = createFormatCaughtBy(list2);

			expect(format1(1)).toBe("Type1");
			expect(format2(1)).toBe("Type2");
		});
	});
});
