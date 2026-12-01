import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { postCancelJob } from "~/features/progress-monitor/api/postCancelJob";

const paramName = "name1";
describe("postCancelJob 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const responseData = null;
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(responseData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postCancelJob(
			{ name: paramName },
			controller.signal,
		);
		expect(response).toStrictEqual(responseData);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(`jobs/${paramName}/cancel`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : HTTPエラー(422 Validation Error) エラーコード422を受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 422 });
		const request = new Request(`${API_URL}/jobs/${paramName}/cancel`);
		const { HTTPError } = await import("ky");
		const httpErr = new HTTPError(response, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "post").mockImplementation(() => {
			throw httpErr;
		});
		const controller = new AbortController();
		await expect(
			postCancelJob({ name: paramName }, controller.signal),
		).rejects.toThrowError();
	});
});
