import { describe, expect, test } from "vitest";
import { toSizeStr } from "~/utils/formatter";

describe("toSizeStrの確認", () => {
	test.each([
		{ input: 0, expected: "0KB" },
		{ input: 1, expected: "0.00KB" },
		{ input: 512, expected: "0.50KB" },
		{ input: 1023, expected: "1.00KB" },
		{ input: 1024, expected: "1.00KB" },
		{ input: 1536, expected: "1.50KB" },
		{ input: 10240, expected: "10.0KB" },
		{ input: 102400, expected: "100KB" },
		{ input: 1048576, expected: "1.00MB" },
		{ input: 1572864, expected: "1.50MB" },
		{ input: 10485760, expected: "10.0MB" },
		{ input: 104857600, expected: "100MB" },
		{ input: 1073741824, expected: "1.00GB" },
		{ input: 11274289152, expected: "10.5GB" },
		{ input: 1099511627776, expected: "1.00TB" },
	])("toSizeStr($input) -> $expected", ({ input, expected }) => {
		expect(toSizeStr(input)).toBe(expected);
	});

	test("戻り値の基本フォーマット確認 (数値＋単位)", () => {
		const s = toSizeStr(12345);
		expect(typeof s).toBe("string");
		expect(s).toMatch(/^[\d.]+[A-Za-z]+$/);
	});
});
