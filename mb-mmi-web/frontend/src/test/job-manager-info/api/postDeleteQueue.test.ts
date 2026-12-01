import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { postDeleteQueue } from "~/features/job-manager-info/api/postDeleteQueue";

describe("postDeleteQueue", () => {
	let postCalledCount = 0;
	afterEach(() => {
		vi.clearAllMocks();
		postCalledCount = 0;
	});

	describe("正常系", () => {
		test("resultNames のみ指定: API が正しく呼ばれ結果を返すこと", async () => {
			const postSpy = vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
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
						const body = opts?.json as
							| { result_names?: string[]; tooldata_names?: string[] }
							| undefined;
						return {
							ok: true,
							received: {
								result_names: body?.result_names ?? [],
								tooldata_names: body?.tooldata_names ?? [],
							},
						};
					},
				} as ReturnType<typeof ky.post>;
			});

			const resultNames = ["result1", "result2"];
			const controller = new AbortController();
			const res = await postDeleteQueue({ resultNames }, controller.signal);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: { result_names: resultNames, tooldata_names: [] },
			});
			expect(postSpy).toHaveBeenCalledWith(
				"delete-queue",
				expect.objectContaining({ signal: controller.signal }),
			);
		});

		test("toolDatas のみ指定: API が正しく呼ばれ結果を返すこと", async () => {
			const postSpy = vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => {
						const body = opts?.json as
							| { tooldata_names?: string[] }
							| undefined;
						return {
							ok: true,
							received: {
								result_names: [],
								tooldata_names: body?.tooldata_names ?? [],
							},
						};
					},
				} as ReturnType<typeof ky.post>;
			});
			const toolDatas = ["tool1", "tool2"];
			const controller = new AbortController();
			const res = await postDeleteQueue({ toolDatas }, controller.signal);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: { result_names: [], tooldata_names: toolDatas },
			});
			expect(postSpy).toHaveBeenCalledWith(
				"delete-queue",
				expect.objectContaining({ signal: controller.signal }),
			);
		});

		test("resultNames と toolDatas 両方指定: API が正しく呼ばれること", async () => {
			const postSpy = vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => ({ ok: true, received: opts?.json }),
				} as ReturnType<typeof ky.post>;
			});
			const resultNames = ["result1"];
			const toolDatas = ["tool1"];
			const controller = new AbortController();
			const res = await postDeleteQueue(
				{ resultNames, toolDatas },
				controller.signal,
			);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: { result_names: resultNames, tooldata_names: toolDatas },
			});
			expect(postSpy).toHaveBeenCalledWith(
				"delete-queue",
				expect.objectContaining({
					json: expect.objectContaining({
						result_names: resultNames,
						tooldata_names: toolDatas,
					}),
					signal: controller.signal,
				}),
			);
		});

		test("空白を含む要素は trim されて送信されること", async () => {
			const postSpy = vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => ({ ok: true, received: opts?.json }),
				} as ReturnType<typeof ky.post>;
			});
			const resultNames = ["  result1  ", " result2"];
			const toolDatas = ["tool1  ", "  tool2  "];
			const controller = new AbortController();
			const res = await postDeleteQueue(
				{ resultNames, toolDatas },
				controller.signal,
			);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: {
					result_names: ["result1", "result2"],
					tooldata_names: ["tool1", "tool2"],
				},
			});
			expect(postSpy).toHaveBeenCalledWith(
				"delete-queue",
				expect.objectContaining({
					json: expect.objectContaining({
						result_names: ["result1", "result2"],
						tooldata_names: ["tool1", "tool2"],
					}),
					signal: controller.signal,
				}),
			);
		});

		test("空白のみの要素は除外されて送信されること", async () => {
			vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => ({ ok: true, received: opts?.json }),
				} as ReturnType<typeof ky.post>;
			});
			const resultNames = ["result1", "  ", "result2", ""];
			const toolDatas = ["tool1", "", "   ", "tool2"];
			const res = await postDeleteQueue(
				{ resultNames, toolDatas },
				new AbortController().signal,
			);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: {
					result_names: ["result1", "result2"],
					tooldata_names: ["tool1", "tool2"],
				},
			});
		});
	});

	describe("境界値・エッジケース", () => {
		test("両方とも空配列 -> API 未呼び出し & undefined", async () => {
			const res = await postDeleteQueue(
				{ resultNames: [], toolDatas: [] },
				new AbortController().signal,
			);
			expect(postCalledCount).toBe(0);
			expect(res).toBeUndefined();
		});

		test("両方とも未指定 -> API 未呼び出し & undefined", async () => {
			const res = await postDeleteQueue({}, new AbortController().signal);
			expect(postCalledCount).toBe(0);
			expect(res).toBeUndefined();
		});

		test("両方とも空白のみ -> trim 後空扱いで API 未呼び出し", async () => {
			const res = await postDeleteQueue(
				{ resultNames: ["   ", "\t"], toolDatas: ["  "] },
				new AbortController().signal,
			);
			expect(postCalledCount).toBe(0);
			expect(res).toBeUndefined();
		});

		test("resultNames が空白のみで toolDatas が有効な場合、toolDatas のみ送信されること", async () => {
			vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => ({ ok: true, received: opts?.json }),
				} as ReturnType<typeof ky.post>;
			});
			const resultNames = ["  ", ""];
			const toolDatas = ["tool1"];
			const res = await postDeleteQueue(
				{ resultNames, toolDatas },
				new AbortController().signal,
			);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: { result_names: [], tooldata_names: ["tool1"] },
			});
		});

		test("大量の要素を持つ配列を処理できること", async () => {
			const postSpy = vi.spyOn(ky, "post").mockImplementation((_url, opts) => {
				postCalledCount++;
				return {
					json: async () => ({ ok: true, received: opts?.json }),
				} as ReturnType<typeof ky.post>;
			});
			const largeArray = Array.from({ length: 1000 }, (_, i) => `item${i}`);
			const controller = new AbortController();
			const res = await postDeleteQueue(
				{ resultNames: largeArray },
				controller.signal,
			);
			expect(postCalledCount).toBe(1);
			expect(res).toStrictEqual({
				ok: true,
				received: { result_names: largeArray, tooldata_names: [] },
			});
			expect(postSpy).toHaveBeenCalledWith(
				"delete-queue",
				expect.objectContaining({
					json: expect.objectContaining({ result_names: largeArray }),
					signal: controller.signal,
				}),
			);
		});
	});

	describe("異常系", () => {
		test("404 応答で例外発生", async () => {
			const response = new Response(undefined, { status: 404 });
			const request = new Request(`${API_URL}/delete-queue`);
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
				postDeleteQueue({ resultNames: ["a"] }, new AbortController().signal),
			).rejects.toThrowError();
		});

		test("AbortSignal 中断: リクエスト途中で abort すると AbortError", async () => {
			vi.spyOn(ky, "post").mockImplementation(
				(_url, opts) =>
					({
						json: async () =>
							new Promise((_resolve, reject) => {
								const signal = opts?.signal;
								if (!signal)
									return reject(new DOMException("Aborted", "AbortError"));
								const onAbort = () =>
									reject(new DOMException("Aborted", "AbortError"));
								signal.addEventListener("abort", onAbort, { once: true });
							}),
					}) as ReturnType<typeof ky.post>,
			);
			const controller = new AbortController();
			setTimeout(() => controller.abort(), 5);
			await expect(
				postDeleteQueue({ resultNames: ["a"] }, controller.signal),
			).rejects.toThrowError(/aborted/i);
		});

		test("500 応答で例外発生", async () => {
			const response = new Response(undefined, { status: 500 });
			const request = new Request(`${API_URL}/delete-queue`);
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
				postDeleteQueue({ toolDatas: ["tool1"] }, new AbortController().signal),
			).rejects.toThrowError();
		});
	});
});
