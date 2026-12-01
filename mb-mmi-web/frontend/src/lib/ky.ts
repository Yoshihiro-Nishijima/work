/**
 * ky (http client)のラッパー
 */
import Ky, { type NormalizedOptions } from "ky";

import { API_URL, LOGIN_PATH } from "~/config";

function afterResponse(
	request: Request,
	_options: NormalizedOptions,
	response: Response,
): Response {
	// Unauthorizedエラー(401)ならばログイン画面へリダイレクト
	if (response.status === 401 && !request.url.endsWith("api/auth/login")) {
		redirectToLogin();
		// ログアウトしたら、ログイン画面へリダイレクト
	} else if (request.url.endsWith("api/auth/logout")) {
		redirectToLogin();
	}
	return response;
}

function redirectToLogin(): void {
	window.location.href = LOGIN_PATH;
}

export const ky = Ky.create({
	// ベースURL
	prefixUrl: API_URL,
	credentials: "include",
	// リトライ無効
	retry: { limit: 0 },
	hooks: {
		// リクエスト送信前
		beforeRequest: [],
		// レスポンス受信後
		afterResponse: [afterResponse],
	},
});
