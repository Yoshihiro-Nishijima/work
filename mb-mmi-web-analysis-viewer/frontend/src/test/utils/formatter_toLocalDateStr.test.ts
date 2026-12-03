import { describe, expect, test } from "vitest";

import { toLocalDateStr } from "~/utils/formatter";

describe("toLocalDateStrコンポーネントのテスト", () => {
	test("epochtimeミリ秒判定値未満を指定した場合(秒指定)に正しい日時文字列が返ること", () => {
		const num = 1668580200;
		expect(toLocalDateStr(num)).toBe("2022-11-16 15:30:00");
	});

	test("日時区切り文字が反映されること", () => {
		const num = 1668580200;
		expect(toLocalDateStr(num, "T")).toBe("2022-11-16T15:30:00");
	});

	test("undefinedを指定した場合に空文字が返ること", () => {
		const num = undefined;
		expect(toLocalDateStr(num)).toBe("");
	});

	test("epochtimeミリ秒判定値を指定した場合に正しい日時文字列が返ること", () => {
		const num = 1000000000000;
		expect(toLocalDateStr(num)).toBe("2001-09-09 10:46:40");
	});

	test("epochtimeミリ秒判定値より大きい値を指定に正しい日時文字列が返ること", () => {
		const num = 1000800000000;
		expect(toLocalDateStr(num)).toBe("2001-09-18 17:00:00");
	});

	test("0を指定した場合、1970-01-01 9:00:00が返ること", () => {
		const num = 0;
		expect(toLocalDateStr(num)).toBe("1970-01-01 09:00:00");
	});

	test("小数（不正値）を指定した場合、0000-00-00 00:00:00が返ること", () => {
		const num = 0.5;
		expect(toLocalDateStr(num)).toBe("0000-00-00 00:00:00");
	});

	test("負数（不正値）を指定した場合、0000-00-00 00:00:00が返ること", () => {
		const num = -1000000000;
		expect(toLocalDateStr(num)).toBe("0000-00-00 00:00:00");
	});
});
