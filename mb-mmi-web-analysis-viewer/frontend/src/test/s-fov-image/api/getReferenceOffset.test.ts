import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getReferenceOffset } from "~/features/s-fov-image/api/getReferenceOffset";
import reference_offset from "~/mocks/reference_offset.json";

const param = {
	resultName: "resultName",
	mfovNo: 1,
	sfovNo: 3,
	refType: "ref1" as "ref1" | "ref2",
	testRunId: "",
	testRunProcessedCount: 0,
};
describe("getReferenceOffset 確認", () => {
	test("正常系の確認 : モックデータが取得できること", async () => {
		const expected = reference_offset.params[1];
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(expected),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getReferenceOffset(param, controller.signal);
		expect(response).toStrictEqual(expected);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe(
			`results/${param.resultName}/${param.mfovNo}/${param.sfovNo}/${param.refType}/offset`,
		);
	});

	test("正常系の確認(TestRun) : モックデータが取得できること", async () => {
		const testRunParam = {
			...param,
			testRunId: "test1",
			testRunProcessedCount: 1,
		};
		const expected = reference_offset.params[1];
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(expected),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getReferenceOffset(testRunParam, controller.signal);
		expect(response).toStrictEqual(expected);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe(
			`test-run/${testRunParam.resultName}/${testRunParam.testRunId}/${testRunParam.refType}/offset`,
		);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(
			`http://test/results/${param.resultName}/${param.mfovNo}/${param.sfovNo}/${param.refType}/offset`,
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
		const controller = new AbortController();
		await expect(getReferenceOffset(param, controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
