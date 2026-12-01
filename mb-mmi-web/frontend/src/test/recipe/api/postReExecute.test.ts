import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { postReExecute } from "~/features/recipe/api/postReExecute";
import type { ReExecuteParam } from "~/features/recipe/types";

const jobName = "name1";

const postData: ReExecuteParam = {
	common: {
		fileID: "MB-MMI-Common",
		version: 1,
		revision: 1,
		comment: "isMatching",
		jobType: "Matching",
		numDefects: 100,
		design: {
			enabled: false,
			designType: "Imported",
			designData: "dd",
			cellName: "cell",
			offsetX: 10,
			offsetY: 20,
			designLayer: [
				{
					layerID: 1,
					type: "Target",
					tone: "Clear",
					process: "Normal",
					layers: [
						{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					],
				},
				{
					layerID: 2,
					type: "Target",
					tone: "Dark",
					process: "Normal",
					layers: [
						{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					],
				},
			],
		},
		outputDesignBasedDefectCoords: false,
		upload: [],
	},
	modes: [
		{
			no: 1,
			mode: {
				fileID: "MB-MMI-Mode",
				version: 1,
				revision: 1,
				comment: "is Matching",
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
			},
		},
	],
};
describe("postReExecute 正常系の確認", () => {
	const responseData = null;
	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(responseData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postReExecute(jobName, postData, controller.signal);
		expect(response).toStrictEqual(responseData);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(`results/${jobName}/re-execute`, {
			json: postData,
			signal: controller.signal,
			timeout: 300000,
		});
	});
	test("異常系の確認:HTTPエラー(422 Validation Error) エラーコード422を受信した場合、 例外を投げること", async () => {
		const response = new Response("Unprocessable", { status: 422 });
		const request = new Request(`http://test/results/${jobName}/re-execute`);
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
			await postReExecute(jobName, postData, controller.signal);
		}).rejects.toThrowError();
	});
});
