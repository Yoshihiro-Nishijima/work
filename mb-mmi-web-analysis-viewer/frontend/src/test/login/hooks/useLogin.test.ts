import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";

import { LOGIN_URL } from "~/config";
import * as postLogin from "~/features/login/api/postLogin";
import * as postLogout from "~/features/login/api/postLogout";
import { useLogin, useLoginSuccess } from "~/features/login/hooks/useLogin";

const completeLogin = async (
	search: string,
	expectedUrl: string,
): Promise<void> => {
	const { result } = renderHook(
		() => {
			const { doLogin } = useLogin();
			const isLoginSuccess = useLoginSuccess();
			return { isLoginSuccess, doLogin };
		},
		{ wrapper: Provider },
	);
	const spy = vi.spyOn(postLogin, "postLogin");
	spy.mockResolvedValue(undefined);
	const loginUrl = new URL(LOGIN_URL);
	vi.stubGlobal("location", {
		href: `${LOGIN_URL}${search}`,
		search,
		origin: loginUrl.origin,
		host: loginUrl.host,
	});

	result.current.doLogin("login", "password");
	await waitFor(() => {
		expect(spy).toBeCalled();
		expect(result.current.isLoginSuccess).toBe(true);
		expect(window.location.href).toBe(expectedUrl);
	});
};

describe("useLogin", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		Object.defineProperty(document, "referrer", {
			configurable: true,
			value: "",
		});
		cleanup();
	});
	describe("render後のstateの確認", () => {
		test("isLoginSuccessの初期値の確認", async () => {
			const { result } = renderHook(
				() => {
					const isLoginSuccess = useLoginSuccess();
					return { isLoginSuccess };
				},
				{
					wrapper: Provider,
				},
			);
			// 初期値の確認
			expect(result.current.isLoginSuccess).toBe(true);
		});
		describe("doLoginの確認", () => {
			test.each([
				[
					"有効なroot-relative URL",
					"?returnUrl=%2Fintegrated-viewer%2Ftest",
					"/integrated-viewer/test",
				],
				[
					"query付きAnalysis Viewer URL",
					"?returnUrl=%2Fanalysis-viewer%2Ftest%3Ftab%3Ddefects",
					"/analysis-viewer/test?tab=defects",
				],
				["returnUrl未指定", "", "/"],
				[
					"絶対URL",
					"?returnUrl=https%3A%2F%2Fexample.com%2F",
					"/",
				],
				["protocol-relative URL", "?returnUrl=%2F%2Fexample.com", "/"],
				[
					"不正なpercent encoding",
					"?returnUrl=%2Fanalysis-viewer%2F%",
					"/",
				],
				[
					"不正なUTF-8 percent encoding",
					"?returnUrl=%2Fanalysis-viewer%2F%FF",
					"/",
				],
			])("postLogin正常時: %sへ遷移する", async (_name, search, expectedUrl) => {
				Object.defineProperty(document, "referrer", {
					configurable: true,
					value: "https://example.com/",
				});
				await completeLogin(search, expectedUrl);
			});
			test("postLogin エラーの場合", async () => {
				const spy = vi.spyOn(postLogin, "postLogin");
				spy.mockRejectedValue(new Error("fail"));

				const { result } = renderHook(
					() => {
						const { doLogin } = useLogin();
						const isLoginSuccess = useLoginSuccess();
						return { isLoginSuccess, doLogin };
					},
					{
						wrapper: Provider,
					},
				);

				expect(result.current.isLoginSuccess).toBe(true);

				result.current.doLogin("errorlogin", "errorpassword");
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toBe(false);
				});
			});
			test("postLogin timeoutの場合は従来どおりログイン失敗にする", async () => {
				const timeoutError = Object.assign(new Error("Request timed out"), {
					name: "TimeoutError",
				});
				const spy = vi.spyOn(postLogin, "postLogin");
				spy.mockRejectedValue(timeoutError);
				const consoleError = vi
					.spyOn(console, "error")
					.mockImplementation(() => {});

				const { result } = renderHook(
					() => {
						const { doLogin } = useLogin();
						const isLoginSuccess = useLoginSuccess();
						return { isLoginSuccess, doLogin };
					},
					{ wrapper: Provider },
				);

				result.current.doLogin("timeoutlogin", "password");
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toBe(false);
				});
				expect(consoleError).toHaveBeenCalledWith(
					"Login fail.",
					timeoutError,
				);
			});
		});
		describe("doLogoutの確認", () => {
			test("postLogout 正常", async () => {
				const { result } = renderHook(
					() => {
						const { doLogout } = useLogin();
						const isLoginSuccess = useLoginSuccess();
						return { doLogout, isLoginSuccess };
					},
					{
						wrapper: Provider,
					},
				);
				const spy = vi.spyOn(postLogout, "postLogout");
				spy.mockResolvedValue(undefined);

				expect(result.current.isLoginSuccess).toStrictEqual(true);

				result.current.doLogout();
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toStrictEqual(false);
				});
			});
			test("postLogout エラーの場合", async () => {
				const { result } = renderHook(
					() => {
						const { doLogout } = useLogin();
						const isLoginSuccess = useLoginSuccess();
						return { doLogout, isLoginSuccess };
					},
					{
						wrapper: Provider,
					},
				);
				const spy = vi.spyOn(postLogout, "postLogout");
				spy.mockRejectedValue(new Error("fail"));

				expect(result.current.isLoginSuccess).toStrictEqual(true);

				result.current.doLogout();
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toStrictEqual(false);
				});
			});
		});
	});
});
