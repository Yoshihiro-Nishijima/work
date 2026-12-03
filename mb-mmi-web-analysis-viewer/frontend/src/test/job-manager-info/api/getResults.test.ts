import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getResults } from "~/features/job-manager-info/api/getResults";
import results from "~/mocks/results.json";

const param = {
	start: 1,
	limit: 10,
	sort: [],
};
describe("getResults 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockImplementation(
				() =>
					({ json: () => Promise.resolve(results) }) as ReturnType<
						typeof ky.post
					>,
			);
		const controller = new AbortController();
		const response = await getResults(param, controller.signal);
		expect(response).toStrictEqual(results);
		expect(postSpy).toHaveBeenCalledWith(
			"results/search",
			expect.objectContaining({ json: param, signal: controller.signal }),
		);
	});

	test("異常系の確認 : 不正な型 Resultでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "post").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidData) }) as ReturnType<
					typeof ky.post
				>,
		);
		const controller = new AbortController();
		const response = await getResults(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/results/search`);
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
			await getResults(param, controller.signal);
		}).rejects.toThrowError();
	});
});
