import { describe, expect, test } from "vitest";

import { toNumStr } from "~/utils/formatter";

describe("toNumStrコンポーネントのテスト", () => {
	test("4桁以上を指定した場合に3桁区切りが付加された文字列返ること", () => {
		const num = 1364;
		expect(toNumStr(num)).toBe("1,364");
	});

	test("3桁以下を指定した場合にそのままの文字列が返ること", () => {
		const num = 364;
		expect(toNumStr(num)).toBe("364");
	});

	test("0を指定した場合にそのままの文字列が返ること", () => {
		const num = 0;
		expect(toNumStr(num)).toBe("0");
	});

	test("小数を指定した場合にそのままの文字列が返ること", () => {
		const num = 0.5;
		expect(toNumStr(num)).toBe("0.5");
	});

	test("負数を指定した場合にそのままの文字列が返ること", () => {
		const num = -1;
		expect(toNumStr(num)).toBe("-1");
	});

	test("4桁以上の負数を指定した場合に3桁区切りが付加された文字列が返ること", () => {
		const num = -1000;
		expect(toNumStr(num)).toBe("-1,000");
	});
});
