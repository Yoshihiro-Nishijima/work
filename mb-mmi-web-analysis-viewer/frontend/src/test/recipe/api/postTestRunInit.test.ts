import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { postTestRunInit } from "~/features/recipe/api/postTestRunInit";
import TestRunId from "~/mocks/idno.json";

const resultName = "20221116_153000_yamasaki_Unique001_matching";
const mFovNo = 1;
const sFovNo = 2;
describe("postTestRunInit 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			text: () => Promise.resolve(TestRunId.idNo),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postTestRunInit(
			resultName,
			mFovNo,
			sFovNo,
			controller.signal,
		);
		expect(response).toStrictEqual(TestRunId.idNo);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(
			`test-run/${resultName}/${mFovNo}-${sFovNo}`,
			expect.objectContaining({ signal: controller.signal }),
		);
	});

	test("異常系の確認:不正な型 配列でないデータを受信した場合はエラーとなること", async () => {
		const invalidData = { id: 1, name: "hoge" };
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			text: () => Promise.resolve(JSON.stringify(invalidData)),
			json: () => Promise.resolve(JSON.parse(JSON.stringify(invalidData))),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postTestRunInit(
			resultName,
			mFovNo,
			sFovNo,
			controller.signal,
		);
		expect(response).toStrictEqual(JSON.stringify(invalidData));
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(
			`test-run/${resultName}/${mFovNo}-${sFovNo}`,
			expect.objectContaining({ signal: controller.signal }),
		);
	});

	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`${API_URL}/test-run/${resultName}/${mFovNo}-${sFovNo}`,
		);
		const { HTTPError } = await import("ky");
		const notFound = new HTTPError(response, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "post").mockImplementation(() => {
			throw notFound;
		});
		const controller = new AbortController();
		await expect(
			postTestRunInit(resultName, mFovNo, sFovNo, controller.signal),
		).rejects.toThrowError();
	});
});
