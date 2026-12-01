import { describe, expect, test } from "vitest";
import { hasValue, isEmpty } from "~/utils/strUtils";

describe("strUtils 確認", () => {
	test("hasValue (undefined)", () => {
		expect(hasValue(undefined)).toBeFalsy();
	});
	test("hasValue (空文字)", () => {
		expect(hasValue("")).toBeFalsy();
	});
	test("hasValue (空白)", () => {
		expect(hasValue(" ")).toBeFalsy();
	});
	test("hasValue (値有)", () => {
		expect(hasValue("test")).toBeTruthy();
	});

	test("isEmpty (undefined)", () => {
		expect(isEmpty(undefined)).toBeTruthy();
	});
	test("isEmpty (空文字)", () => {
		expect(isEmpty("")).toBeTruthy();
	});
	test("isEmpty (空白)", () => {
		expect(isEmpty(" ")).toBeTruthy();
	});
	test("isEmpty (値有)", () => {
		expect(isEmpty("test")).toBeFalsy();
	});
});
