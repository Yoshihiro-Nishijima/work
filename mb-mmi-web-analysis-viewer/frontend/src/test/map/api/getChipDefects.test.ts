import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { getChipDefects } from "~/features/map/api/getChipDefects";
import chipDefects from "~/mocks/chipDefects.json";

const resultName = "resultName";
describe("getChipDefects 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({
				json: () => Promise.resolve(JSON.parse(JSON.stringify(chipDefects))),
			} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getChipDefects(resultName, controller.signal);
		expect(response).toStrictEqual(chipDefects);
		expect(getSpy).toHaveBeenCalledWith(`results/${resultName}/chips`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 ChipDefect[]でないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(invalidData))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getChipDefects(resultName, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/results/${resultName}/chips`);
		const { HTTPError } = await import("ky");
		const notFound = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFound;
		});
		await expect(async () => {
			const controller = new AbortController();
			await getChipDefects(resultName, controller.signal);
		}).rejects.toThrowError();
	});
});
