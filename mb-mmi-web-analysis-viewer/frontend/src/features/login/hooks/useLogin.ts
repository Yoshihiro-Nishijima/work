import { atom, useAtomValue, useSetAtom } from "jotai";

import { LOGIN_URL } from "~/config";

import { postLogin } from "../api/postLogin";
import { postLogout } from "../api/postLogout";
import type { LoginParam } from "../types";

const isLoginSuccessAtom = atom(true);

const getSafeReturnUrl = (): string => {
	let returnUrl: string | null;
	try {
		returnUrl = new URLSearchParams(window.location.search).get("returnUrl");
	} catch {
		return "/";
	}

	if (
		returnUrl == null ||
		!returnUrl.startsWith("/") ||
		returnUrl.startsWith("//") ||
		returnUrl.includes("\\") ||
		/[\u0000-\u001f\u007f\ufffd]/.test(returnUrl) ||
		/%(?![0-9a-f]{2})/i.test(returnUrl)
	) {
		return "/";
	}

	try {
		if (new URL(returnUrl, window.location.origin).origin !== window.location.origin) {
			return "/";
		}
	} catch {
		return "/";
	}

	return returnUrl;
};

interface UseLogin {
	doLogin: (loginId: string, password: string) => () => void;
	doLogout: () => () => void;
}

export const useLoginSuccess = (): boolean => {
	return useAtomValue(isLoginSuccessAtom);
};

export const useLogin = (): UseLogin => {
	const setIsLoginSuccess = useSetAtom(isLoginSuccessAtom);
	const doLogin = (loginId: string, password: string): (() => void) => {
		const controller = new AbortController();
		const param: LoginParam = { loginId, password };
		postLogin(param, controller.signal)
			.then((_res) => {
				setIsLoginSuccess(true);
				window.location.href = getSafeReturnUrl();
			})
			.catch((error) => {
				if (error.name === "AbortError") return;
				// ログイン失敗
				setIsLoginSuccess(false);
				console.error("Login fail.", error);
			});
		return () => {
			controller.abort();
		};
	};

	const doLogout = (): (() => void) => {
		const controller = new AbortController();
		postLogout(controller.signal)
			.then((_res) => {
				// 処理なし
			})
			.catch((error) => {
				if (error.name === "AbortError") return;
				// ログアウト失敗
				console.error("Logout fail.", error);
			})
			.finally(() => {
				setIsLoginSuccess(false);
				window.location.href = LOGIN_URL;
			});

		return () => {
			controller.abort();
		};
	};

	return {
		doLogin,
		doLogout,
	};
};
