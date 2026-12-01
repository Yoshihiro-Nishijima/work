import { describe, expect, test, vi } from "vitest";

import type { Input, Options } from "ky";
import { ky } from "lib/ky";
import type { SearchParam } from "~/features/job-manager-info/types";
import { getDeleteProgressList } from "~/features/progress-monitor/api/getDeleteProgressList";
import deleteQueue from "~/mocks/delete-job.json";

describe("getDeleteProgressList 確認", () => {
	test("正常系: SearchParam を渡し {total, results} が取得できる", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: <T = unknown>() => Promise.resolve(deleteQueue as T),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const param: SearchParam = { start: 0, limit: 50 };
		const response = await getDeleteProgressList(param, controller.signal);
		expect(response).toStrictEqual(deleteQueue);
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy.mock.calls[0][0]).toBe("delete-queue/search");
	});

	test("正常系: 検索パラメータがボディに送信されること", async () => {
		let receivedBody: unknown = undefined;
		vi.spyOn(ky, "post").mockImplementation((url: Input, options?: Options) => {
			expect(url.toString()).toBe("delete-queue/search");
			const body = options?.json;
			receivedBody = body;
			return {
				json: <T = unknown>() => Promise.resolve(deleteQueue as T),
			} as ReturnType<typeof ky.post>;
		});
		const controller = new AbortController();
		const param: SearchParam = { start: 100, limit: 25, filter: { items: [] } };
		await getDeleteProgressList(param, controller.signal);
		expect(receivedBody).toStrictEqual(param);
	});
	test("異常系: 不正な型 (SearchResults ではない) を受信した場合でもそのまま返す", async () => {
		vi.spyOn(ky, "post").mockReturnValue({
			json: <T = unknown>() => Promise.resolve({ id: 1, name: "hoge" } as T),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const param: SearchParam = { start: 0, limit: 10 };
		const response = await getDeleteProgressList(param, controller.signal);
		expect(response).toStrictEqual({ id: 1, name: "hoge" });
	});
	test("異常系: HTTPエラー (404) を受信した場合 例外となる", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/delete-queue/search");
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
		const param: SearchParam = { start: 0, limit: 10 };
		await expect(
			getDeleteProgressList(param, controller.signal),
		).rejects.toThrow(notFoundError);
	});

	test("異常系: AbortSignal により中断された場合 例外となる", async () => {
		vi.spyOn(ky, "post").mockImplementation(
			(_url: Input, options?: Options) => {
				const signal: AbortSignal | undefined | null = options?.signal;
				return {
					json: <T = unknown>() =>
						new Promise<T>((resolve, reject) => {
							let aborted = false;
							const abortError = new DOMException("aborted", "AbortError");
							const onAbort = () => {
								aborted = true;
								reject(abortError);
							};
							if (signal?.aborted) {
								onAbort();
								return;
							}
							signal?.addEventListener("abort", onAbort);
							setTimeout(() => {
								signal?.removeEventListener("abort", onAbort);
								if (!aborted) resolve(deleteQueue as T);
							}, 50);
						}),
				} as ReturnType<typeof ky.post>;
			},
		);
		const controller = new AbortController();
		const param: SearchParam = { start: 0, limit: 10 };
		const promise = getDeleteProgressList(param, controller.signal);
		controller.abort();
		await expect(promise).rejects.toMatchObject({ name: "AbortError" });
	});
});
