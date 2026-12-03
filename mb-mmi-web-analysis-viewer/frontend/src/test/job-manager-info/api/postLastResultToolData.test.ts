import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { postLastResultToolData } from "~/features/job-manager-info/api/postLastResultToolData";

describe("postLastResultToolData", () => {
	let postCalledCount = 0;
	afterEach(() => {
		vi.clearAllMocks();
		postCalledCount = 0;
	});

	test("正常系: names 2件送信で API 呼び出し & ToolData リスト受領", async () => {
		const postSpy = vi.spyOn(ky, "post").mockImplementation((url, opts) => {
			postCalledCount++;
			const signal = opts?.signal;
			return {
				json: async () => {
					await new Promise<void>((resolve, reject) => {
						if (!signal) return resolve();
						if (signal.aborted)
							return reject(new DOMException("Aborted", "AbortError"));
						const timer = setTimeout(() => resolve(), 25);
						const onAbort = () => {
							clearTimeout(timer);
							reject(new DOMException("Aborted", "AbortError"));
						};
						signal.addEventListener("abort", onAbort, { once: true });
					});
					const body = opts?.json as { names: string[] } | undefined;
					const result = {
						names: (body?.names || []).map((n) => `TD_${n.trim()}`),
					};
					return result;
				},
			} as ReturnType<typeof ky.post>;
		});

		const names = [" sample1 ", "sample2"];
		const controller = new AbortController();
		const res = await postLastResultToolData(names, controller.signal);
		expect(postCalledCount).toBe(1);
		expect(res).toStrictEqual({ names: ["TD_sample1", "TD_sample2"] });
		expect(postSpy).toHaveBeenCalledTimes(1);
		expect(postSpy).toHaveBeenCalledWith("delete-queue/last-result-tooldata", {
			json: { names: ["sample1", "sample2"] },
			signal: controller.signal,
		});
	});

	test("names 空配列 -> API 未呼び出し & 空配列返却", async () => {
		const res = await postLastResultToolData([], new AbortController().signal);
		expect(postCalledCount).toBe(0);
		expect(res).toStrictEqual([]);
	});

	test("404 応答で例外発生", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/delete-queue/last-result-tooldata`);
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
		await expect(
			postLastResultToolData(["a"], new AbortController().signal),
		).rejects.toThrowError();
	});

	test("AbortSignal 中断: リクエスト途中で abort すると AbortError", async () => {
		vi.spyOn(ky, "post").mockImplementation((url, opts) => {
			const signal = opts?.signal;
			return {
				json: async () => {
					await new Promise<void>((_resolve, reject) => {
						if (!signal)
							return reject(new DOMException("Aborted", "AbortError"));
						const onAbort = () =>
							reject(new DOMException("Aborted", "AbortError"));
						signal.addEventListener("abort", onAbort, { once: true });
					});
					return { names: ["TD_a"] };
				},
			} as ReturnType<typeof ky.post>;
		});

		const controller = new AbortController();
		setTimeout(() => controller.abort(), 5);
		await expect(
			postLastResultToolData(["a"], controller.signal),
		).rejects.toThrowError(/aborted/i);
	});
});
