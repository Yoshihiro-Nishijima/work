import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { addSegmentationTrainingJob } from "~/features/training-mode/api/addSegmentationTrainingJob";
import type {
	ExecuteTrainingParam,
	ExecuteTrainingResponse,
} from "~/features/training-mode/type";

const param = {
	trainingType: "D2D",
	modelName: "model_00001",
	baseTrainingType: "D2D",
	baseModelName: "model_00002",
	resultName: "result_test",
	trainingCountType: "Epoch",
	segmentsTrainingCountType: "Iteration",
	trainingCount: 4,
	segmentsTrainingCount: 25,
	clipLimit: 2,
	blockSize: 256,
	sigmaColor: 8,
	sigmaSpace: 1,
	ratio: 1.0,
	numberOfSegments: 5,
	dummyRatio: 1,
	brightness: true,
	blur: false,
	zoom: false,
	segmentation: true,
	iteration: 500,
	shadingCorrection: true,
	shadingLevel: 3,
	gaussFilter: true,
	gaussFilterLevel: 3,
	dyadic: true,
	imageIdList: [],
} satisfies ExecuteTrainingParam;

const trainingExecute = {
	status: "OK",
	details: "Training successful.",
} satisfies ExecuteTrainingResponse;

describe("addTrainingJob 確認", () => {
	test("正常系の確認", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(trainingExecute),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await addSegmentationTrainingJob(param, controller.signal);
		expect(response).toStrictEqual(trainingExecute);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy.mock.calls[0][0]).toBe(
			`trainings/${param.trainingType}/${param.modelName}/segmentation`,
		);
	});
	test("異常系の確認 : 不正な型 ExecuteTrainingResponseでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await addSegmentationTrainingJob(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});
	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(
			`http://test/trainings/${param.trainingType}/${param.modelName}/segmentation`,
		);
		const { HTTPError } = await import("ky");
		const notFoundError = new HTTPError(response, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "post").mockImplementation(() => {
			throw notFoundError;
		});
		const controller = new AbortController();
		await expect(
			addSegmentationTrainingJob(param, controller.signal),
		).rejects.toThrow(notFoundError);
	});
});
