import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getFov } from "~/features/s-fov-list/api/getFov";
import fov from "~/mocks/fov.json";

const target = "test_target";
// TODO クエリパラメータの検証はどうする？
const query = "test_query";

describe("getFov 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(fov),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getFov(target, query, controller.signal);
		expect(response).toStrictEqual(fov);
		expect(getSpy).toHaveBeenCalledWith(`results/${target}/fovs?${query}`, {
			signal: controller.signal,
			timeout: false,
		});
	});
	test("異常系の確認 : 不正な型 Recordでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getFov(target, query, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(`http://test/results/${target}/fovs`);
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
		await expect(getFov(target, query, controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
