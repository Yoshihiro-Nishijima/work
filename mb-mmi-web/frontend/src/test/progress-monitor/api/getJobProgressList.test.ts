import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { getJobProgressList } from "~/features/progress-monitor/api/getJobProgressList";
import job from "~/mocks/jobs.json";

describe("getJobProgressList 確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
	});

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({ json: () => Promise.resolve(job) } as ReturnType<
				typeof ky.get
			>);

		const controller = new AbortController();
		const response = await getJobProgressList(controller.signal);
		expect(response).toStrictEqual(job);
		expect(getSpy).toHaveBeenCalledWith("jobs", { signal: controller.signal });
	});

	test("異常系の確認 : 不正な型 JobProgressInfo[]でないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getJobProgressList(controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/jobs`);
		const { HTTPError } = await import("ky");
		const notFound = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});

		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFound;
		});

		const controller = new AbortController();
		await expect(getJobProgressList(controller.signal)).rejects.toThrowError();
	});
});
