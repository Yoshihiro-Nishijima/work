import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getTestRunDefect } from "~/features/info-and-defect/api/getTestRunDefect";
import type { TestRunDefectGetParam } from "~/features/info-and-defect/types";

const defectRecord = {
	total: 3,
	defects: [
		{
			id: 1,
			topLeft: [1, 1],
			bottomRight: [1, 1],
			abnormality: 8.174,
			defectClass: 0,
			gray: 205,
			grayDiff: 67,
			width: 46,
			height: 160,
			layer: [],
		},
		{
			id: 2,
			topLeft: [2, 2],
			bottomRight: [2, 2],
			abnormality: 8.173,
			defectClass: 0,
			gray: 205,
			grayDiff: 68,
			width: 46,
			height: 166,
			layer: [],
		},
		{
			id: 3,
			topLeft: [1, 1],
			bottomRight: [1, 1],
			abnormality: 7.263,
			defectClass: 0,
			gray: 122,
			grayDiff: -84,
			width: 18,
			height: 154,
			layer: [],
		},
	],
};
const target = "test_target";
const idNo = "1";
const defectParam: TestRunDefectGetParam = {
	resultName: target,
	id: idNo,
};

describe("getDefect 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({
				json: () => Promise.resolve(defectRecord),
			} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getTestRunDefect(defectParam, controller.signal);
		expect(response).toStrictEqual(defectRecord);
		expect(getSpy).toHaveBeenCalledWith(`test-run/${target}/${idNo}/defects`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 DefectRecordでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getTestRunDefect(defectParam, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`${API_URL}/test-run/${target}/${idNo}/defects`,
		);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw httpError;
		});
		await expect(async () => {
			const controller = new AbortController();
			await getTestRunDefect(defectParam, controller.signal);
		}).rejects.toThrowError();
	});
});
