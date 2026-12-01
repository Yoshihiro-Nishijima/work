import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getDatasetProgress } from "~/features/ai-training/api/getDatasetProgress";

describe("getDatasetProgress 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: 進捗情報が取得できること", async () => {
		const id = "job-1";
		const mock = { progress: 42, status: "PROCESSING" };
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({ json: () => Promise.resolve(mock) } as ReturnType<
				typeof ky.get
			>);

		const controller = new AbortController();
		const res = await getDatasetProgress(id, controller.signal);
		expect(res).toStrictEqual(mock);
		expect(getSpy).toHaveBeenCalledWith(`datasets/${id}/progress`, {
			signal: controller.signal,
		});
	});

	test("異常系: HTTPエラーは例外になる", async () => {
		const id = "job-err";
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`http://test/datasets/${id}/progress`);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw httpError;
		});

		await expect(async () => {
			await getDatasetProgress(id, undefined);
		}).rejects.toThrowError();
	});
});
