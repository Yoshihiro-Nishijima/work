import { describe, expect, test } from "vitest";

import {
	equalsPath,
	getPathParams,
	getRouteBasePath,
	startsWithPath,
} from "~/utils/urlUtils";

const setPathname = (pathname: string): void => {
	Object.defineProperty(window, "location", {
		value: {
			href: "",
			pathname,
			search: "",
			hostname: "",
		},
		writable: true,
	});
};

describe("urlUtils 確認", () => {
	test("startsWithPath 指定した先頭パスに一致する場合は true", () => {
		// Arrange
		setPathname("/results/test");

		// Act
		const result = startsWithPath("/results/");

		// Assert
		expect(result).toBeTruthy();
	});

	test("startsWithPath 指定した先頭パスに一致しない場合は false", () => {
		// Arrange
		setPathname("/progress-monitor/test");

		// Act
		const result = startsWithPath("/results/");

		// Assert
		expect(result).toBeFalsy();
	});

	test("equalsPath 指定したパスと完全一致する場合は true", () => {
		// Arrange
		setPathname("/login");

		// Act
		const result = equalsPath("/login");

		// Assert
		expect(result).toBeTruthy();
	});

	test("equalsPath 指定したパスと完全一致しない場合は false", () => {
		// Arrange
		setPathname("/login/");

		// Act
		const result = equalsPath("/login");

		// Assert
		expect(result).toBeFalsy();
	});

	test("getPathParams 末尾スラッシュありの指定パスの場合、後続パラメータを配列で取得できること", () => {
		// Arrange
		setPathname("/test-run/result-a/10-20");

		// Act
		const result = getPathParams("/test-run/");

		// Assert
		expect(result).toEqual(["result-a", "10-20"]);
	});

	test("getPathParams 末尾スラッシュなしの指定パスの場合、分割結果の先頭が空文字になること", () => {
		// Arrange
		setPathname("/SFovView/tool-a/10/20");

		// Act
		const result = getPathParams("/SFovView");

		// Assert
		expect(result).toEqual(["", "tool-a", "10", "20"]);
	});

	test("getRouteBasePath ルートパスの場合は '/' を返す", () => {
		// Arrange
		setPathname("/");

		// Act
		const result = getRouteBasePath();

		// Assert
		expect(result).toBe("/");
	});

	test("getRouteBasePath 2階層以上のパスから先頭セグメントを返す", () => {
		// Arrange
		setPathname("/test-run/result-a/10-20");

		// Act
		const result = getRouteBasePath();

		// Assert
		expect(result).toBe("/test-run");
	});

	test("getRouteBasePath 1階層のパスはそのまま返す", () => {
		// Arrange
		setPathname("/login");

		// Act
		const result = getRouteBasePath();

		// Assert
		expect(result).toBe("/login");
	});
});
