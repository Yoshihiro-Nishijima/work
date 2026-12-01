import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { postReTestRun } from "~/features/recipe/api/postReTestRun";
import type { ReTestRunParam } from "~/features/recipe/types";

const ResultName = "name1";
const TestRunId = "3";

const postData: ReTestRunParam = {
	matching: {
		layerType: "All",
		searchArea: 96,
		matchingArea: "Original",
		matchingMethod: "Unique Plane",
	},
	correction: {
		correctionMagX: 1,
		correctionMagY: 1,
		correctionRotation: 0,
		digitalABCC: {
			enabled: false,
			method: "Deep Curve Estimation",
			percentileThreshold: 0,
			downscalingFactor: 8,
			contrastGain: 1.5,
			brightnessBias: 0,
			shadows: 0,
			midtones: 128,
			highlights: 255,
		},
	},
};
describe("postReTestRun 確認", () => {
	const responseData = null;
	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(responseData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postReTestRun(
			ResultName,
			TestRunId,
			postData,
			controller.signal,
		);
		expect(response).toStrictEqual(responseData);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(
			`test-run/${ResultName}/${TestRunId}/submit`,
			expect.objectContaining({ json: postData, signal: controller.signal }),
		);
	});
	test("異常系の確認:HTTPエラー(422 Validation Error) エラーコード422を受信した場合、 例外を投げること", async () => {
		const response = new Response("Unprocessable", { status: 422 });
		const request = new Request(
			`http://test/test-run/${ResultName}/${TestRunId}/submit`,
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
			await postReTestRun(ResultName, TestRunId, postData, controller.signal);
		}).rejects.toThrowError();
	});
});
