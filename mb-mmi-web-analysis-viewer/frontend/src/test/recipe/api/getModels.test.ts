import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getModels } from "~/features/recipe/api/getModels";
import modeParams from "~/mocks/mmi_mode_param.json";

const testData = modeParams;
describe("getModels 確認", () => {
	test("正常系の確認 モックデータが取得できること (D2D)", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(testData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getModels("Trainable D2D", controller.signal);
		expect(response).toStrictEqual(testData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith("models/d2d", {
			signal: controller.signal,
		});
	});
	test("正常系の確認 モックデータが取得できること (D2DB)", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(testData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getModels("Trainable D2DB", controller.signal);
		expect(response).toStrictEqual(testData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith("models/d2db", {
			signal: controller.signal,
		});
	});
	test("異常系の確認 : 不正な型 string[]でないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getModels("Trainable D2DB", controller.signal);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/models/d2d");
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
		await expect(getModels("Trainable D2D", controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
