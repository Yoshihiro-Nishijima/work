import { describe, expect, test } from "vitest";

import { toTimeStr } from "~/utils/formatter";

describe("toTimeStrコンポーネントのテスト", () => {
	test("1時間未満の秒数を指定した場合にhh:mm:ss形式の文字列が返ること", () => {
		const num = 67;
		expect(toTimeStr(num)).toBe("00:01:07");
	});

	test("1時間以上の秒数を指定した場合にhh:mm:ss形式の文字列が返ること", () => {
		const num = 64834;
		expect(toTimeStr(num)).toBe("18:00:34");
	});

	test("24時間以上の秒数を指定した場合にhh:mm:ss形式の文字列が返ること", () => {
		const num = 98765;
		expect(toTimeStr(num)).toBe("27:26:05");
	});

	test("undefinedを指定した場合空文字が返ること", () => {
		const num = undefined;
		expect(toTimeStr(num)).toBe("");
	});

	test("nullを指定した場合空文字が返ること", () => {
		expect(toTimeStr(null)).toBe("");
	});

	test("0を指定した場合 00:00:00が返ること", () => {
		const num = 0;
		expect(toTimeStr(num)).toBe("00:00:00");
	});

	test("小数（不正値）を指定した場合 --:--:-- が返ること", () => {
		const num = 0.5;
		expect(toTimeStr(num)).toBe("--:--:--");
	});

	test("値を-1（不正値）を指定した場合、--:--:-- が返ること", () => {
		const num = -1;
		expect(toTimeStr(num)).toBe("--:--:--");
	});
});
