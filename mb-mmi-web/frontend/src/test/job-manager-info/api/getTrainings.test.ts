import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import {
	getD2DBTrainings,
	getD2DTrainings,
} from "~/features/job-manager-info/api/getTrainings";
import type { SearchParam } from "~/features/job-manager-info/types";
import trainings from "~/mocks/training-list.json";

const param = {
	start: 1,
	limit: 10,
	sort: [],
	filter: { items: [] },
};

describe("getTrainings 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認(D2D) モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockImplementation((url, opts) => {
			const reqParam = opts?.json as SearchParam;
			expect(reqParam).toStrictEqual(param);
			return { json: () => Promise.resolve(trainings) } as ReturnType<
				typeof ky.post
			>;
		});
		const controller = new AbortController();
		const response = await getD2DTrainings(param, controller.signal);
		expect(response.total).toStrictEqual(trainings.total);
		expect(response.results).toStrictEqual(trainings.trainings);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("trainings/models/D2D/search", {
			json: param,
			signal: controller.signal,
		});
	});

	test("正常系の確認(D2DB) モックデータが取得できること", async () => {
		const postSpy = vi.spyOn(ky, "post").mockImplementation((url, opts) => {
			const reqParam = opts?.json as SearchParam;
			expect(reqParam).toStrictEqual(param);
			return { json: () => Promise.resolve(trainings) } as ReturnType<
				typeof ky.post
			>;
		});
		const controller = new AbortController();
		const response = await getD2DBTrainings(param, controller.signal);
		expect(response.total).toStrictEqual(trainings.total);
		expect(response.results).toStrictEqual(trainings.trainings);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("trainings/models/D2DB/search", {
			json: param,
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 TrainingDataでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { total: undefined, results: undefined };
		vi.spyOn(ky, "post").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidData) }) as ReturnType<
					typeof ky.post
				>,
		);
		const controller = new AbortController();
		const response = await getD2DBTrainings(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/trainings/models/D2D/search`);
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
		await expect(async () => {
			const controller = new AbortController();
			await getD2DTrainings(param, controller.signal);
		}).rejects.toThrowError();
	});

	test("正常系の確認 filterに項目指定", async () => {
		const nameFilter = {
			items: [{ field: "model_name", operator: "=", value: "test" }],
			logicOperator: "or" as "or" | "and" | undefined,
		};
		const postSpy = vi.spyOn(ky, "post").mockImplementation((url, opts) => {
			const reqParam = opts?.json as SearchParam;
			expect(reqParam).toStrictEqual({
				...param,
				filter: nameFilter,
			});
			return { json: () => Promise.resolve(trainings) } as ReturnType<
				typeof ky.post
			>;
		});
		const controller = new AbortController();
		const response = await getD2DTrainings(
			{ ...param, filter: nameFilter },
			controller.signal,
		);
		expect(response.total).toStrictEqual(trainings.total);
		expect(response.results).toStrictEqual(trainings.trainings);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("trainings/models/D2D/search", {
			json: { ...param, filter: nameFilter },
			signal: controller.signal,
		});
	});
});
