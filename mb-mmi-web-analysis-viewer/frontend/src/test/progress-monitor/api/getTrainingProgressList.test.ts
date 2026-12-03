import { describe, expect, test, vi } from "vitest";

import type { Input, Options } from "ky";
import { ky } from "lib/ky";
import type { SearchParam } from "~/features/job-manager-info/types";
import { getTrainingProgressList } from "~/features/progress-monitor/api/getTrainingProgressList";
import { DEFAULT_SORT } from "~/features/progress-monitor/hooks/useTrainingProgressInfo";
import trainigs from "~/mocks/trainings-job.json";

describe("getTrainingProgressList 確認", () => {
	const parameter = {
		start: 0,
		limit: 10000,
		sort: DEFAULT_SORT,
	};

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockImplementation((url: Input, options?: Options) => {
				expect(url.toString()).toBe("trainings/job/search");
				const reqParam = options?.json as SearchParam;
				expect(reqParam.start).toBe(parameter.start);
				expect(reqParam.limit).toBe(parameter.limit);
				expect(reqParam.sort).toStrictEqual(parameter.sort);
				return { json: () => Promise.resolve(trainigs) } as ReturnType<
					typeof ky.post
				>;
			});
		const controller = new AbortController();
		const response = await getTrainingProgressList(
			parameter,
			controller.signal,
		);
		expect(response).toStrictEqual(trainigs);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("trainings/job/search", {
			json: parameter,
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 TrainingProgressInfo[]でないデータを受信した場合でもそのまま返すこと", async () => {
		vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve({ total: undefined, results: undefined }),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const response = await getTrainingProgressList(
			parameter,
			controller.signal,
		);
		expect(response).toStrictEqual({ total: undefined, results: undefined });
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Unprocessable", { status: 422 });
		const request = new Request("http://test/trainings/job/search");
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
			getTrainingProgressList(parameter, controller.signal),
		).rejects.toThrowError();
	});
});
