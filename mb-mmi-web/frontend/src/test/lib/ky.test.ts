import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import { API_URL, LOGIN_PATH } from "~/config";
import { ky } from "~/lib/ky";

describe("ky afterResponseのテスト", () => {
	const server = setupServer();
	// MSWでリクエストをインターセプトする
	beforeAll(() => {
		server.listen();
	});
	// モックしたREST API, Globalをリセット
	afterEach(() => {
		server.resetHandlers();
		vi.unstubAllGlobals();
	});
	// リクエストのインターセプトを終了
	afterAll(() => {
		server.close();
	});

	test("正常応答(200)時、画面遷移しないこと", async () => {
		// REST APIをモックする。
		server.use(
			// '/api/storage'のGETリクエストが来た際のレスポンスを定義する
			http.get(`${API_URL}/storage`, async (_info) => {
				return await Promise.resolve(HttpResponse.json({}));
			}),
		);
		const href = "/storage";
		vi.stubGlobal("location", { href });

		await ky.get("storage").json();
		expect(window.location.href).toBe(href);
	});

	test("未承認(401)時、ログイン画面に遷移すること", async () => {
		// REST APIをモックする。
		server.use(
			// '/api/storage'のGETリクエストが来た際のレスポンスを定義する
			http.get(`${API_URL}/storage`, async (_info) => {
				return await Promise.resolve(HttpResponse.json({}, { status: 401 }));
			}),
		);
		const href = "/storage";
		vi.stubGlobal("location", { href });

		try {
			// 401エラーで例外が発生する
			await ky.get("storage").json();
		} catch (e) {}
		expect(window.location.href).toBe(LOGIN_PATH);
	});

	test("ログイン後のセッションID送信確認", async () => {
		const COOKIE_SESSION_KEY = "session_id";
		const COOKIE_SESSION_ID = "sessiontest01234567890123456789012345678901";
		interface Cookies {
			session_id: string;
		}
		const cookies: Cookies = { session_id: "" };

		// REST APIをモックする。
		server.use(
			// '/api/auth/login'のPOSTリクエストが来た際のレスポンスを定義する
			http.post(`${API_URL}/auth/login`, async (_info) => {
				return await Promise.resolve(
					HttpResponse.json(
						{},
						{
							headers: {
								"Set-Cookie": `${COOKIE_SESSION_KEY}=${COOKIE_SESSION_ID}`,
							},
						},
					),
				);
			}),

			// '/api/storage'のGETリクエストが来た際のレスポンスを定義する
			http.get(`${API_URL}/storage`, async (info) => {
				cookies.session_id = info.cookies.session_id;
				return await Promise.resolve(HttpResponse.json({}, {}));
			}),
		);
		await ky.post("auth/login").json();
		await ky.get("storage").json();
		// Set-Cookieが反映され、storageリクエストのCookieにsession_idが設定されること
		expect(cookies.session_id).toBe(COOKIE_SESSION_ID);
	});

	test("ログインAPIのレスポンスが未承認(401)時、画面遷移しないこと", async () => {
		// REST APIをモックする。
		server.use(
			// '/api/auth/login'のPOSTリクエストが来た際のレスポンスを定義する
			http.post(`${API_URL}/auth/login`, async (_info) => {
				return await Promise.resolve(HttpResponse.json({}, { status: 401 }));
			}),
		);
		const href = "/dummy";
		vi.stubGlobal("location", { href });

		try {
			// 401エラーで例外が発生する
			await ky.post("auth/login").json();
		} catch (e) {}
		expect(window.location.href).toBe(href);
	});

	test("ログアウトAPIのレスポンス受信後、ログイン画面に画面遷移すること", async () => {
		// REST APIをモックする。
		server.use(
			// '/auth/logout'のPOSTリクエストが来た際のレスポンスを定義する
			http.post(`${API_URL}/auth/logout`, async (_info) => {
				return await Promise.resolve(HttpResponse.json({}));
			}),
		);
		const href = "/dummy";
		vi.stubGlobal("location", { href });

		await ky.post("auth/logout").json();
		expect(window.location.href).toBe(LOGIN_PATH);
	});
});

describe("ky retryプロパティのテスト", () => {
	const server = setupServer();
	beforeAll(() => {
		server.listen();
	});
	afterEach(() => {
		server.resetHandlers();
	});
	afterAll(() => {
		server.close();
	});

	test("リトライしない (1回)", async () => {
		let callCount = 0;
		server.use(
			http.get(`${API_URL}/test-no-retry`, async (_info) => {
				callCount += 1;
				return await Promise.resolve(
					new HttpResponse(undefined, {
						status: 429,
					}),
				);
			}),
		);

		await expect(
			ky.get("test-no-retry", { retry: { limit: 0 } }).json(),
		).rejects.toThrowError();
		expect(callCount).toBe(1);
	});
});
