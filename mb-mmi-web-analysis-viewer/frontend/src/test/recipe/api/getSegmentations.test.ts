import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getSegmentationInfo } from "~/features/recipe/api/getSegmentationInfo";
import learningPrm from "~/mocks/learning_prm.json";

const testData = learningPrm;
const modelName = "name";
describe("getSegmentation 正常系の確認", () => {
	test("モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(testData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getSegmentationInfo(modelName, controller.signal);
		expect(response).toStrictEqual(testData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(
			`models/${modelName}/segmentation-info`,
			{
				signal: controller.signal,
			},
		);
	});
});

describe("getSegmentation 異常系の確認 : HTTPエラー", () => {
	test("エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(
			`http://test/models/${modelName}/segmentation-info`,
		);
		const { HTTPError } = await import("ky");
		const notFoundError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFoundError;
		});
		await expect(async () => {
			const controller = new AbortController();
			await getSegmentationInfo(modelName, controller.signal);
		}).rejects.toThrowError();
	});
});
