import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getADCModels } from "~/features/adc/api/getADCModels";
import type { SearchParam } from "~/features/job-manager-info/types";
import adc_list from "~/mocks/adc_list.json";

const param: SearchParam = {
	start: 1,
	limit: 10,
	sort: [],
	filter: { items: [] },
};

describe("getTrainings 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockReturnValue({ json: () => Promise.resolve(adc_list) } as ReturnType<
				typeof ky.post
			>);
		const controller = new AbortController();
		const response = await getADCModels(param, controller.signal);
		expect(response.total).toStrictEqual(adc_list.total);
		expect(response.results).toStrictEqual(adc_list.models);
		expect(postSpy).toHaveBeenCalledWith(
			"adc/search",
			expect.objectContaining({ json: param, signal: controller.signal }),
		);
	});

	test("異常系の確認 : 不正な型 TrainingDataでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { total: undefined, results: undefined };
		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await getADCModels(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request("http://localhost/adc/search");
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
			await getADCModels(param, controller.signal);
		}).rejects.toThrowError();
	});
});
