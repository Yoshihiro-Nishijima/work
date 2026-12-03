import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { postDatasetRun } from "~/features/adc-annotation/api/postDatasetRun";

const datasetName = "test_dataset";
const modelName = "test_model";

const successResponse = {
	status: "success",
	message: "Dataset run started successfully",
};

describe("postDatasetRun 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認: modelName指定なし データセット実行が正常に開始されること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(successResponse),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		const response = await postDatasetRun(
			datasetName,
			undefined,
			controller.signal,
		);

		expect(response).toStrictEqual(successResponse);
		expect(postSpy).toHaveBeenCalledWith(
			`adc/datasets/${datasetName}/run`,
			expect.objectContaining({
				signal: controller.signal,
				timeout: false,
			}),
		);
	});

	test("正常系の確認: modelName指定あり モデル名を含むURLでデータセット実行が正常に開始されること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(successResponse),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		const response = await postDatasetRun(
			datasetName,
			modelName,
			controller.signal,
		);

		expect(response).toStrictEqual(successResponse);
		expect(postSpy).toHaveBeenCalledWith(
			`adc/${modelName}/datasets/${datasetName}/run`,
			expect.objectContaining({
				signal: controller.signal,
				timeout: false,
			}),
		);
	});

	test("正常系の確認: signal指定なし AbortSignalなしでも実行できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(successResponse),
		} as ReturnType<typeof ky.post>);

		const response = await postDatasetRun(datasetName);

		expect(response).toStrictEqual(successResponse);
		expect(postSpy).toHaveBeenCalledWith(
			`adc/datasets/${datasetName}/run`,
			expect.objectContaining({ timeout: false }),
		);
	});

	test("異常系の確認: 不正な型 期待しないレスポンスを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { unexpected: "data" };
		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.post>);

		const controller = new AbortController();
		const response = await postDatasetRun(
			datasetName,
			undefined,
			controller.signal,
		);

		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認: HTTPエラー エラーコードを受信した場合、例外を投げること", async () => {
		const response = new Response(undefined, { status: 500 });
		const request = new Request(
			`http://localhost/adc/datasets/${datasetName}/run`,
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
			const controller = new AbortController();
			await postDatasetRun(datasetName, undefined, controller.signal);
		}).rejects.toThrowError();
	});

	test("異常系の確認: HTTPエラー (404) modelName指定時のエラーでも例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`http://localhost/adc/${modelName}/datasets/${datasetName}/run`,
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
			const controller = new AbortController();
			await postDatasetRun(datasetName, modelName, controller.signal);
		}).rejects.toThrowError();
	});

	test("正常系の確認: AbortSignalが発火した場合、リクエストが中断されること", async () => {
		vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
			return {
				json: async () => {
					if (opts?.signal) {
						if (opts.signal.aborted) {
							const e = new Error("Aborted");
							e.name = "AbortError";
							throw e;
						}

						// Race a short delay against abort to simulate in-flight cancellation
						await Promise.race([
							new Promise((res) => setTimeout(res, 20)),
							new Promise((_, rej) => {
								const onAbort = () => {
									const e = new Error("Aborted");
									e.name = "AbortError";
									rej(e);
								};
								opts.signal?.addEventListener?.("abort", onAbort);
							}),
						]);
					}

					return successResponse;
				},
			} as unknown as ReturnType<typeof ky.post>;
		});

		const controller = new AbortController();
		const promise = postDatasetRun(datasetName, undefined, controller.signal);

		// すぐにキャンセル
		controller.abort();

		await expect(promise).rejects.toThrow();
	});
});
