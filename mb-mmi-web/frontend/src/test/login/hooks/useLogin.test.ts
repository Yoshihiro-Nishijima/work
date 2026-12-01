import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";

import { LOGIN_URL, getIntegratedViewerURL } from "~/config";
import * as postLogin from "~/features/login/api/postLogin";
import * as postLogout from "~/features/login/api/postLogout";
import { useLogin, useLoginSuccess } from "~/features/login/hooks/useLogin";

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
			test("postLogin 正常の場合(referrerあり)", async () => {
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
				const spy = vi.spyOn(postLogin, "postLogin");
				spy.mockResolvedValue(undefined);

				const referrer = getIntegratedViewerURL("test");
				Object.defineProperty(document, "referrer", {
					configurable: true,
					value: referrer,
				});
				const href = "/login";
				vi.stubGlobal("location", { href });

				expect(result.current.isLoginSuccess).toBe(true);

				result.current.doLogin("login", "password");
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toBe(true);
					// ログイン画面表示直前の画面に遷移すること
					expect(window.location.href).toBe(referrer);
				});
			});
			test("postLogin 正常の場合(referrerなし)", async () => {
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
				const spy = vi.spyOn(postLogin, "postLogin");
				spy.mockResolvedValue(undefined);

				const referrer = "";
				Object.defineProperty(document, "referrer", {
					configurable: true,
					value: referrer,
				});
				const href = "/login";
				vi.stubGlobal("location", { href });

				expect(result.current.isLoginSuccess).toBe(true);

				result.current.doLogin("login", "password");
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toBe(true);
					// management画面へ遷移すること
					expect(window.location.href).toBe("/");
				});
			});
			test("postLogin 正常の場合(referrerがlogin画面)", async () => {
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
				const spy = vi.spyOn(postLogin, "postLogin");
				spy.mockResolvedValue(undefined);

				const referrer = LOGIN_URL;
				Object.defineProperty(document, "referrer", {
					configurable: true,
					value: referrer,
				});
				const href = "/login";
				vi.stubGlobal("location", { href });

				expect(result.current.isLoginSuccess).toBe(true);

				result.current.doLogin("login", "password");
				await waitFor(() => {
					expect(spy).toBeCalled();
					expect(result.current.isLoginSuccess).toBe(true);
					// management画面へ遷移すること
					expect(window.location.href).toBe("/");
				});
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
