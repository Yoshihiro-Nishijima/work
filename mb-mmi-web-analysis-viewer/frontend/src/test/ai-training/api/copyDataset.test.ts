import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { copyDataset } from "~/features/ai-training/api/copyDataset";

describe("copyDataset 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: コピー時に datasetId が返ること", async () => {
		const srcType = "d2d";
		const srcName = "src";
		const dest = "dest";
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve({ datasetId: "copied-id" }),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		const res = await copyDataset(srcType, srcName, dest, controller.signal);
		expect(res).toStrictEqual({ datasetId: "copied-id" });
		expect(postSpy).toHaveBeenCalledWith(
			`datasets/${srcType}/${srcName}/copies`,
			expect.objectContaining({
				json: { datasetName: dest },
				signal: controller.signal,
			}),
		);
	});

	test("異常系: HTTPエラーは例外になる", async () => {
		const srcType = "d2d";
		const srcName = "src";
		const dest = "dest";
		const response = new Response(undefined, { status: 409 });
		const request = new Request(
			`http://test/datasets/${srcType}/${srcName}/copies`,
		);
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
			await copyDataset(srcType, srcName, dest);
		}).rejects.toThrowError();
	});
});
