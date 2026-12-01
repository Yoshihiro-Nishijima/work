import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { getSelectedFovListForTrainingModel } from "~/features/training-mode/api/getSelectedSFovListForTrainingModel";
import type { GetTrainingDetailParam } from "~/features/training-param-setting/types";
import training_sfovs from "~/mocks/training-sfovs.json";

const param = {
	type: "D2D",
	modelName: "model",
} satisfies GetTrainingDetailParam;

describe("getSelectedFovListForTraining 確認", () => {
	test("正常系の確認(D2D) モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(training_sfovs),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getSelectedFovListForTrainingModel(
			param,
			controller.signal,
		);
		expect(response).toStrictEqual(training_sfovs);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe(
			`trainings/${param.type}/${param.modelName}/selected-sfovs`,
		);
	});
	test("異常系の確認 : 不正な型 TrainingDataでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getSelectedFovListForTrainingModel(
			param,
			controller.signal,
		);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(
			`http://test/trainings/${param.type}/${param.modelName}/selected-sfovs`,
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
		await expect(
			getSelectedFovListForTrainingModel(param, controller.signal),
		).rejects.toThrow(notFoundError);
	});
});
