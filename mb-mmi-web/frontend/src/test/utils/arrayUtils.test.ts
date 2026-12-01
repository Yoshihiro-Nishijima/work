import { describe, expect, test } from "vitest";
import { sortNumeric } from "~/utils/arrayUtils";

describe("arrayUtils", () => {
	test("sortNumeric 数値の文字列の配列を渡してソート順未指定の場合", () => {
		const arr = ["3", "1", "4", "11", "5"];
		expect(sortNumeric(arr)).toEqual(["1", "3", "4", "5", "11"]);
	});
	test("sortNumeric 数値でない文字列の配列を渡してソート順未指定の場合", () => {
		const arr = ["B", "A", "C"];
		expect(sortNumeric(arr)).toEqual(["A", "B", "C"]);
	});
	test("sortNumeric 数値の文字列の配列を渡して昇順を指定した場合", () => {
		const arr = ["3", "1", "4", "11", "5"];
		expect(sortNumeric(arr, "asc")).toEqual(["1", "3", "4", "5", "11"]);
	});
	test("sortNumeric 数値でない文字列の配列を渡して昇順を指定した場合", () => {
		const arr = ["B", "A", "C"];
		expect(sortNumeric(arr, "asc")).toEqual(["A", "B", "C"]);
	});
	test("sortNumeric 数値の文字列の配列を渡して降順を指定した場合", () => {
		const arr = ["3", "1", "4", "11", "5"];
		expect(sortNumeric(arr, "desc")).toEqual(["11", "5", "4", "3", "1"]);
	});
	test("sortNumeric 数値でない文字列の配列を渡して降順を指定した場合", () => {
		const arr = ["B", "A", "C"];
		expect(sortNumeric(arr, "desc")).toEqual(["C", "B", "A"]);
	});
});