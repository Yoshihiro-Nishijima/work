import { describe, expect, test } from "vitest";
import { toSeconds } from "~/utils/formatter";

describe("toSecondsの確認", () => {
	test("正常な HH:MM:SS を秒数に変換できる", () => {
		expect(toSeconds("01:02:03")).toBe(3723); // 1h = 3600, 2m = 120, 3s = 3
	});

	test("00:00:00 は 0 秒になる", () => {
		expect(toSeconds("00:00:00")).toBe(0);
	});

	test("59:59:59 は正しく変換される", () => {
		expect(toSeconds("59:59:59")).toBe(215999);
	});

	test("形式が不正（HH:MM）なら null を返す", () => {
		expect(toSeconds("12:34")).toBeNull();
	});

	test("形式が不正（空文字列）なら null を返す", () => {
		expect(toSeconds("")).toBeNull();
	});

	test("数値が不正（分が60以上）なら null を返す", () => {
		expect(toSeconds("01:60:00")).toBeNull();
	});

	test("数値が不正（秒が60以上）なら null を返す", () => {
		expect(toSeconds("01:00:60")).toBeNull();
	});

	test("数値が不正（負の値）なら null を返す", () => {
		expect(toSeconds("-01:00:00")).toBeNull();
	});

	test("数値が不正（NaNになる文字列）なら null を返す", () => {
		expect(toSeconds("aa:bb:cc")).toBeNull();
	});
});
