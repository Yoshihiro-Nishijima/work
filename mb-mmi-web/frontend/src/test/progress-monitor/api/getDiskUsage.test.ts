import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import { getDiskUsage } from "~/features/progress-monitor/api/getDiskUsage";
import df from "~/mocks/df.json";

describe("getDiskUsage 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(df))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getDiskUsage(controller.signal);
		expect(response).toStrictEqual(df);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith("storage", {
			signal: controller.signal,
		});
	});

	test("異常系の確認 : 不正な型 DiskUsageでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(invalidData))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getDiskUsage(controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/storage`);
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
		await expect(async () => {
			const controller = new AbortController();
			await getDiskUsage(controller.signal);
		}).rejects.toThrowError();
	});
});
