import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { deleteTrainingModel } from "~/features/training-param-setting/api/deleteTrainingModel";
import type { TrainingModelDeleteParam } from "~/features/training-param-setting/types";

const deleteData: TrainingModelDeleteParam = {
	trainingType: "D2D",
	modelName: "model_0001",
};
describe("deleteTrainingModel 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		const deleteSpy = vi.spyOn(ky, "delete").mockReturnValue({
			json: () => Promise.resolve({ status: 200 }),
		} as ReturnType<typeof ky.delete>);
		const controller = new AbortController();
		const response = await deleteTrainingModel(deleteData, controller.signal);
		expect(response).toStrictEqual({ status: 200 });
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		expect(deleteSpy.mock.calls[0][0]).toBe(
			`trainings/${deleteData.trainingType}/${deleteData.modelName}`,
		);
	});
	test("異常系の確認 : HTTPエラー(401 Unauthorized) エラーコード401を受信した場合、 例外を投げること", async () => {
		const response = new Response("Unauthorized", { status: 401 });
		const request = new Request(
			`http://test/trainings/${deleteData.trainingType}/${deleteData.modelName}`,
		);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "DELETE",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw httpError;
		});

		const controller = new AbortController();
		await expect(
			deleteTrainingModel(deleteData, controller.signal),
		).rejects.toThrow(httpError);
	});
});
