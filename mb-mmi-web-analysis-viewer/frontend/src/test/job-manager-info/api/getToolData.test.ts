import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getToolData } from "~/features/job-manager-info/api/getToolData";
import tooldata from "~/mocks/tooldata.json";

const param = {
	start: 1,
	limit: 10,
	sort: [],
};
describe("getToolData 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockImplementation(
				() =>
					({ json: () => Promise.resolve(tooldata) }) as ReturnType<
						typeof ky.post
					>,
			);
		const controller = new AbortController();
		const response = await getToolData(param, controller.signal);
		expect(response.total).toStrictEqual(tooldata.total);
		expect(response.results).toStrictEqual(tooldata.toolData);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("tool-data/search", {
			json: param,
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 ToolDataでないデータを受信した場合は各項目をundefinedで返すこと", async () => {
		const invalidData = { total: undefined, results: undefined };
		vi.spyOn(ky, "post").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidData) }) as ReturnType<
					typeof ky.post
				>,
		);
		const controller = new AbortController();
		const response = await getToolData(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/tool-data/search`);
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
			await getToolData(param, controller.signal);
		}).rejects.toThrowError();
	});
});
