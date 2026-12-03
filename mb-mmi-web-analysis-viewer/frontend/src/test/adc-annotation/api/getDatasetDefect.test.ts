import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getDatasetDefect } from "~/features/adc-annotation/api/getDatasetDefect";
import type { SearchParam } from "~/features/job-manager-info/types";

const adcRecord = {
	total: 3,
	adc: [
		{
			index: 0,
			id: 1,
			defectClass: -1,
			abnormality: 8.482,
			gray: 211,
			grayDiff: 67,
			layers: [1, 2, 3],
			width: 42,
			height: 168,
			caughtBy: 1,
			topLeftX: 2470,
			topLeftY: 4156,
			bottomRightX: 2490,
			bottomRightY: 4239,
			chipX: 4,
			chipY: 0,
			coordX: 3224245.68,
			coordY: 7635724.1,
			mFOVno: 1,
			sFOVno: 1,
			defectNo: 1,
			area: 1,
			tool: "Tool 1",
			result: "Result 1",
			category: 0,
			predicted: "Predicted 1",
		},
		{
			index: 1,
			id: 2,
			defectClass: 0,
			abnormality: 7.581,
			gray: 129,
			grayDiff: -84,
			layers: [2, 4, 6],
			width: 18,
			height: 152,
			caughtBy: 2,
			topLeftX: 2458,
			topLeftY: 4157,
			bottomRightX: 2466,
			bottomRightY: 4232,
			chipX: 4,
			chipY: 0,
			coordX: 3224245.68,
			coordY: 7635724.1,
			mFOVno: 1,
			sFOVno: 1,
			defectNo: 2,
			area: 1,
			tool: "Tool 2",
			result: "Result 2",
			category: 1,
			predicted: "Predicted 2",
		},
		{
			index: 2,
			id: 3,
			defectClass: 1,
			abnormality: 5.757,
			gray: 143,
			grayDiff: -64,
			layers: [],
			width: 4,
			height: 6,
			caughtBy: 3,
			topLeftX: 6062,
			topLeftY: 2178,
			bottomRightX: 6063,
			bottomRightY: 2180,
			chipX: 4,
			chipY: 0,
			coordX: 3224245.68,
			coordY: 7635724.1,
			mFOVno: 1,
			sFOVno: 1,
			defectNo: 3,
			area: 1,
			tool: "Tool 3",
			result: "Result 3",
			category: 2,
			predicted: "Predicted 3",
		},
	],
};

const param: SearchParam = { start: 0, limit: 10 };
const target = "test_target";
const datasetType = "ADC";

describe("getDatasetDefect 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockReturnValue({ json: () => Promise.resolve(adcRecord) } as ReturnType<
				typeof ky.post
			>);
		const controller = new AbortController();
		const response = await getDatasetDefect(
			datasetType,
			target,
			param,
			controller.signal,
		);
		expect(response).toStrictEqual(adcRecord);
		expect(postSpy).toHaveBeenCalledWith(
			`datasets/${datasetType}/${target}/defects/search`,
			expect.objectContaining({ json: param, signal: controller.signal }),
		);
	});
	test("異常系の確認 : 不正な型 DefectRecordでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response: unknown = await getDatasetDefect(
			datasetType,
			target,
			param,
			controller.signal,
		);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`http://test/datasets/${datasetType}/${target}/defects/search`,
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
		void expect(async () => {
			const controller = new AbortController();
			await getDatasetDefect(datasetType, target, param, controller.signal);
		}).rejects.toThrowError();
	});
});
