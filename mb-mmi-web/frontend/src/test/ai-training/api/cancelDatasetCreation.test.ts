import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { cancelDatasetCreation } from "~/features/ai-training/api/cancelDatasetCreation";

describe("cancelDatasetCreation 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: cancel が呼べること", async () => {
		const id = "job-1";
		const postSpy = vi
			.spyOn(ky, "post")
			.mockReturnValue({ json: () => Promise.resolve({}) } as ReturnType<
				typeof ky.post
			>);

		await expect(cancelDatasetCreation(id)).resolves.toBeUndefined();
		expect(postSpy).toHaveBeenCalledWith(`datasets/${id}/cancel`);
	});

	test("異常系: HTTPエラーは例外になる", async () => {
		const id = "job-err";
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`http://test/datasets/${id}/cancel`);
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
			await cancelDatasetCreation(id);
		}).rejects.toThrowError();
	});
});
