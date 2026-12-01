import { describe, expect, test } from "vitest";
import { clamp, isNumber, isPositiveInteger, round } from "~/utils/numUtils";

describe("numUtils 確認", () => {
	test("isNumber (undefined)", () => {
		expect(isNumber(undefined)).toBeFalsy();
	});
	test("isNumber (空文字)", () => {
		expect(isNumber("")).toBeFalsy();
	});
	test("isNumber (空白)", () => {
		expect(isNumber(" ")).toBeFalsy();
	});
	test("isNumber (文字列)", () => {
		expect(isNumber("test")).toBeFalsy();
	});
	test("isNumber (整数)", () => {
		expect(isNumber(1)).toBeTruthy();
	});
	test("isNumber (小数)", () => {
		expect(isNumber(-1.5)).toBeTruthy();
	});
	test("isNumber (Infinity)", () => {
		expect(isNumber(Number.POSITIVE_INFINITY)).toBeTruthy();
	});

	test("isPositiveInteger (undefined)", () => {
		expect(isPositiveInteger(undefined)).toBeFalsy();
	});
	test("isPositiveInteger (空文字)", () => {
		expect(isPositiveInteger("")).toBeFalsy();
	});
	test("isPositiveInteger (空白)", () => {
		expect(isPositiveInteger(" ")).toBeFalsy();
	});
	test("isPositiveInteger (文字列)", () => {
		expect(isPositiveInteger("test")).toBeFalsy();
	});
	test("isPositiveInteger (正の整数)", () => {
		expect(isPositiveInteger(1)).toBeTruthy();
	});
	test("isPositiveInteger (0)", () => {
		expect(isPositiveInteger(0)).toBeFalsy();
	});
	test("isPositiveInteger (小数)", () => {
		expect(isPositiveInteger(1.5)).toBeFalsy();
	});
	test("isPositiveInteger (負数)", () => {
		expect(isPositiveInteger(-1)).toBeFalsy();
	});
	test("isPositiveInteger (Infinity)", () => {
		expect(isPositiveInteger(Number.POSITIVE_INFINITY)).toBeFalsy();
	});
	

	test("clamp (範囲内)", () => {
		const val = 10;
		const min = 0;
		const max = 20;
		expect(clamp(val, min, max)).toBe(val);
	});
	test("clamp (最小値未満)", () => {
		const val = -5;
		const min = 0;
		const max = 20;
		expect(clamp(val, min, max)).toBe(min);
	});
	test("clamp (最小値同値)", () => {
		const val = 0;
		const min = 0;
		const max = 20;
		expect(clamp(val, min, max)).toBe(val);
	});
	test("clamp (最大値より大きい)", () => {
		const val = 21;
		const min = 0;
		const max = 20;
		expect(clamp(val, min, max)).toBe(max);
	});
	test("clamp (最大値同値)", () => {
		const val = 20;
		const min = 0;
		const max = 20;
		expect(clamp(val, min, max)).toBe(val);
	});

	describe("round", () => {
		test("round (0)", () => {
			expect(round(0, 2)).toBe(0);
		});
		test("round (小数丸め発生なし)", () => {
			expect(round(1.08, 1)).toBe(1.1);
			expect(round(-1.08, 1)).toBe(-1.1);
			expect(round(1.04, 1)).toBe(1.0);
			expect(round(-1.04, 1)).toBe(-1.0);
		});

		test("round (小数丸め発生値)", () => {
			expect(round(1.000100015, 8)).toBe(1.00010002);
			expect(round(-1.000100015, 8)).toBe(-1.00010002);
			expect(round(1.000100012, 8)).toBe(1.00010001);
			expect(round(-1.000100012, 8)).toBe(-1.00010001);
		});
		test("round (小数点以下なし)", () => {
			expect(round(1.05, 0)).toBe(1);
			expect(round(-1.05, 0)).toBe(-1);
		});
	});
});
