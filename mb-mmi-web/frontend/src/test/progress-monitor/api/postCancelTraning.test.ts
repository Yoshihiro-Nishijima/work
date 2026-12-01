import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { postCancelTraining } from "~/features/progress-monitor/api/postCancelTraining";
import type { CancelTrainingResponse } from "~/features/progress-monitor/types";

const paramId = 1;
describe("postCancelTraining 確認", () => {
	const responseData = {
		status: "OK",
		details: "successful",
	} satisfies CancelTrainingResponse;

	test("正常系の確認 : モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(responseData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await postCancelTraining(
			{ id: paramId },
			controller.signal,
		);
		expect(response).toStrictEqual(responseData);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith(`trainings/${paramId}/cancel`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : HTTPエラー(422 Validation Error) エラーコード422を受信した場合、 例外を投げること", async () => {
		const response = new Response("Unprocessable", { status: 422 });
		const request = new Request(`http://test/trainings/${paramId}/cancel`);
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
		const controller = new AbortController();
		await expect(
			postCancelTraining({ id: paramId }, controller.signal),
		).rejects.toThrow(httpError);
	});
});
