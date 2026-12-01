import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	type CreateDatasetParam,
	createDataset,
} from "~/features/ai-training/api/createDataset";

describe("createDataset 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認: 作成が成功して datasetId が返ること", async () => {
		const param: CreateDatasetParam = {
			datasetName: "TestDataset",
			datasetType: "ADC",
			sources: [],
		};

		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve({ datasetId: "created-id" }),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		const response = await createDataset(param, controller.signal);
		expect(response).toStrictEqual({ datasetId: "created-id" });
		expect(postSpy).toHaveBeenCalledWith(
			"datasets",
			expect.objectContaining({ json: param, signal: controller.signal }),
		);
	});

	test("異常系の確認: 不正な型のレスポンスでもそのまま返すこと", async () => {
		const param: CreateDatasetParam = {
			datasetName: "TestDataset",
			datasetType: "ADC",
			sources: [],
		};

		const invalid = { foo: "bar" };

		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(invalid),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		// 型アサーションはテスト側で行う
		const response = await createDataset(
			param,
			controller.signal as AbortSignal,
		);
		expect(response).toStrictEqual(invalid as unknown as { datasetId: string });
	});

	test("異常系の確認: HTTPエラーを受信した場合は例外を投げること", async () => {
		const param: CreateDatasetParam = {
			datasetName: "TestDataset",
			datasetType: "ADC",
			sources: [],
		};

		const response = new Response(undefined, { status: 500 });
		const request = new Request("http://test/datasets");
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
			await createDataset(param, controller.signal);
		}).rejects.toThrowError();
	});
});
