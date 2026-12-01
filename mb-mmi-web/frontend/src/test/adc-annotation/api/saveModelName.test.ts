import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { saveModelName } from "~/features/adc-annotation/api/saveModelName";

const datasetName = "adc_00001_dataset";
const modelName = "model_00000";

// saveModelName.tsのAPI呼び出し関数のユニットテスト
describe("saveModelName", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系: モックデータが取得できること", async () => {
		// APIのPOSTリクエストをモックし、成功レスポンスを返す
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve({ message: "OK" }),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		// saveModelName関数を呼び出し、レスポンス内容を検証
		const response = await saveModelName(
			datasetName,
			modelName,
			controller.signal,
		);
		expect(response).toEqual({ message: "OK" });
		expect(postSpy).toHaveBeenCalledWith(
			`adc/datasets/${datasetName}`,
			expect.objectContaining({
				json: { modelName },
				signal: controller.signal,
			}),
		);
	});

	test("異常系: エラーが返る場合、例外を投げること", async () => {
		// APIのPOSTリクエストをモックし、400エラーを返す
		const response = new Response(
			JSON.stringify({ message: `modelName ${modelName} already exists` }),
			{ status: 400 },
		);
		const request = new Request(`http://test/adc/datasets/${datasetName}`);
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
		// saveModelName関数が例外を投げることを検証
		await expect(async () => {
			const controller = new AbortController();
			await saveModelName(datasetName, modelName, controller.signal);
		}).rejects.toThrowError();
	});

	test("異常系: ネットワークエラー時に例外を投げること", async () => {
		// APIのPOSTリクエストをモックし、ネットワークエラーを発生させる
		vi.spyOn(ky, "post").mockImplementation(() => {
			throw new Error("Network Error");
		});
		// saveModelName関数が例外を投げることを検証
		await expect(async () => {
			const controller = new AbortController();
			await saveModelName(datasetName, modelName, controller.signal);
		}).rejects.toThrowError();
	});
});
