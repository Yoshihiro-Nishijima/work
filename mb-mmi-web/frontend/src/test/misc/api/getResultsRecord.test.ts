import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getResultsRecord } from "~/features/misc/api/getResultsRecord";
import resultRecord from "~/mocks/resultsRecord.json";

const target = "test_target";
describe("getRecord 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(resultRecord),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getResultsRecord(target, controller.signal);
		expect(response).toStrictEqual(resultRecord);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe(`results/${target}`);
	});
	test("正常系の確認 : 不正な型 不足があるデータを受信した場合", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getResultsRecord(target, controller.signal);
		expect(response).toStrictEqual({ id: 1, name: "hoge" });
	});
	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(`http://test/results/${target}`);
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
		await expect(getResultsRecord(target, controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
