import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getLoginedUser } from "~/features/users/api/getLoginedUser";
import type { LoginedUser } from "~/features/users/types";

describe("getLoginedUser 確認", () => {
	test("正常系：取得成功", async () => {
		const expectUser: LoginedUser = {
			loginId: "test1",
			roles: ["All"],
		};
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(expectUser),
		} as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getLoginedUser(controller.signal);
		expect(response).toStrictEqual(expectUser);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe("users/me");
	});

	test("異常系 : 不正な型 LoginedUserでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getLoginedUser(controller.signal);
		expect(response).toStrictEqual(invalidData);
		expect(getSpy).toHaveBeenCalledTimes(1);
	});

	test("異常系 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/users/me");
		const { HTTPError } = await import("ky");
		const notFoundError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFoundError;
		});

		const controller = new AbortController();
		await expect(getLoginedUser(controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
