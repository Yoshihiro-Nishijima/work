import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { deleteDataset } from "~/features/ai-training/api/deleteDataset";

describe("deleteDataset 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: 削除APIが成功すること", async () => {
		const type = "ADC";
		const name = "ds1";
		const deleteSpy = vi
			.spyOn(ky, "delete")
			.mockReturnValue({ json: () => Promise.resolve({}) } as ReturnType<
				typeof ky.delete
			>);

		const controller = new AbortController();
		const res = await deleteDataset(type, name, controller.signal);
		expect(res).toBeDefined();
		expect(deleteSpy).toHaveBeenCalledWith(`datasets/${type}/${name}`, {
			signal: controller.signal,
		});
	});

	test("異常系: HTTPエラーは例外になる", async () => {
		const type = "ADC";
		const name = "notfound";
		const response = new Response(undefined, { status: 500 });
		const request = new Request(`http://test/datasets/${type}/${name}`);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "DELETE",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw httpError;
		});

		await expect(async () => {
			await deleteDataset(type, name);
		}).rejects.toThrowError();
	});
});
