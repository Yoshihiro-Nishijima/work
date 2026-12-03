import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getDesigns } from "~/features/recipe/api/getDesigns";

const designs = ["Alabama", "Alaska", "Arizona"];
describe("getDesigns 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(designs),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getDesigns(controller.signal);
		expect(response).toStrictEqual(designs);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe("designs");
	});
	test("string[]でないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getDesigns(controller.signal);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/designs");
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
		await expect(getDesigns(controller.signal)).rejects.toThrow(notFoundError);
	});
});
