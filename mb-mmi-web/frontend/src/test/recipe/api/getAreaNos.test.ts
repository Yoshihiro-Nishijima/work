import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { getAreaNos } from "~/features/recipe/api/getAreaNos";
import areas from "~/mocks/area_list.json";

const jobName = "testJob";
describe("getAreaNos 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(areas))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getAreaNos(jobName, controller.signal);
		const map = areas.map((a) => a.areaNo);
		expect(response).toStrictEqual(map);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(`results/${jobName}/areas`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 配列でないデータを受信した場合はエラーとなること", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(invalidData))),
		} as ReturnType<typeof ky.get>);
		await expect(async () => {
			const controller = new AbortController();
			await getAreaNos(jobName, controller.signal);
		}).rejects.toThrowError();
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/results/${jobName}/areas`);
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
		const controller = new AbortController();
		await expect(getAreaNos(jobName, controller.signal)).rejects.toThrowError();
	});
});
