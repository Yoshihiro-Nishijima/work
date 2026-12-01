import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { postLogin } from "~/features/login/api/postLogin";
import type { LoginParam } from "~/features/login/types";

const postData: LoginParam = {
	loginId: "12345678",
	password: "qwertyd",
};
describe("postLogin 確認", () => {
	const responseData = null;
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(responseData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postLogin(postData, controller.signal);
		expect(response).toStrictEqual(responseData);
		expect(postSpy.mock.calls[0][0]).toBe("auth/login");
	});
	test("異常系の確認 : HTTPエラー(401 Unauthorized) エラーコード401を受信した場合、 例外を投げること", async () => {
		const response = new Response(JSON.stringify("login fail."), {
			status: 401,
		});
		const request = new Request(`${API_URL}/auth/login`);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "post").mockImplementation(() => {
			throw httpError;
		});
		await expect(async () => {
			const controller = new AbortController();
			await postLogin(postData, controller.signal);
		}).rejects.toThrowError();
	});
});
