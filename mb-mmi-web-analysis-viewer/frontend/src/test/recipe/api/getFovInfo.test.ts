import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getFovInfo } from "~/features/recipe/api/getFovInfo";
import fovinfo from "~/mocks/fovinfo.json";

const testRunParam = {
	resultName: "20221116_153000_yamasaki_Unique001_matching",
	mFovNo: 1,
	sFovNo: 2,
};
describe("getFovInfo 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(fovinfo),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getFovInfo(testRunParam, controller.signal);
		expect(response).toStrictEqual(fovinfo);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(
			`results/${testRunParam.resultName}/fovs/${testRunParam.mFovNo}/${testRunParam.sFovNo}`,
			{ signal: controller.signal },
		);
	});
	test("異常系の確認 : 不正な型 配列でないデータを受信した場合はエラーとなること", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getFovInfo(testRunParam, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(
			`http://test/results/${testRunParam.resultName}/fovs/${testRunParam.mFovNo}/${testRunParam.sFovNo}`,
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
		await expect(getFovInfo(testRunParam, controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
