import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getDatasets } from "~/features/ai-training/api/getDatasets";

describe("getDatasets 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: 検索結果が返ること", async () => {
		const mock = {
			total: 1,
			results: [
				{
					datasetName: "a",
					datasetType: "ADC",
					createdDate: 1,
					lastModifiedDate: 2,
				},
			],
		};
		const postSpy = vi
			.spyOn(ky, "post")
			.mockReturnValue({ json: () => Promise.resolve(mock) } as ReturnType<
				typeof ky.post
			>);

		const res = await getDatasets({ start: 0, limit: 10 });
		expect(res).toStrictEqual(mock);
		expect(postSpy).toHaveBeenCalledWith(
			"datasets/search",
			expect.objectContaining({ json: { start: 0, limit: 10 } }),
		);
	});

	test("異常系: HTTPエラーは例外になる", async () => {
		const response = new Response(undefined, { status: 500 });
		const request = new Request("http://test/datasets/search");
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
			await getDatasets({ start: 0, limit: 10 });
		}).rejects.toThrowError();
	});
});
