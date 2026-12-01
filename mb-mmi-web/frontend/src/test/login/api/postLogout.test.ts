import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { postLogout } from "~/features/login/api/postLogout";

describe("postLogout 確認", () => {
	const responseData = null;
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockReturnValue({
				json: () => Promise.resolve(responseData),
			} as ReturnType<typeof ky.post>);

		Object.defineProperty(window, "location", {
			value: {
				hash: {
					endsWith: vi.fn(),
					includes: vi.fn(),
				},
				assign: vi.fn(),
			},
			writable: true,
		});

		const controller = new AbortController();
		const response = await postLogout(controller.signal);
		expect(response).toStrictEqual(responseData);
		expect(postSpy).toHaveBeenCalledWith("auth/logout", {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : HTTPエラー(401 Unauthorized) エラーコード401を受信した場合、 例外を投げること", async () => {
		const response = new Response(JSON.stringify("logout fail."), {
			status: 401,
		});
		const request = new Request(`${API_URL}/auth/logout`);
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
			await postLogout(controller.signal);
		}).rejects.toThrowError();
	});
});
