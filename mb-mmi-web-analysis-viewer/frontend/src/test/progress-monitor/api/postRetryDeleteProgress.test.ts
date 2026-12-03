import { HTTPError } from "ky";
import * as kyModule from "lib/ky";
import { describe, expect, test, vi } from "vitest";
import { postRetryDeleteProgress } from "~/features/progress-monitor/api/postRetryDeleteProgress";

describe("postRetryDeleteProgress", () => {
	test("正常: name ありで ky.post 呼び出しし json を返す", async () => {
		const jsonResult = { value: 1 };
		const mockResponse: { json: () => Promise<unknown> } = {
			json: () => Promise.resolve(jsonResult),
		};
		const deleteSpy = vi
			.spyOn(kyModule.ky, "post")
			.mockReturnValue(
				mockResponse as unknown as ReturnType<typeof kyModule.ky.post>,
			);
		const controller = new AbortController();
		const res = await postRetryDeleteProgress("abc", controller.signal);
		expect(res).toEqual(jsonResult);
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		expect(deleteSpy.mock.calls[0][0]).toBe("delete-queue/abc/retry");
	});

	test("name 空文字 -> ky.post 呼び出しなしで undefined", async () => {
		const deleteSpy = vi.spyOn(kyModule.ky, "post");
		const controller = new AbortController();
		const res = await postRetryDeleteProgress("", controller.signal);
		expect(res).toBeUndefined();
		expect(deleteSpy).not.toHaveBeenCalled();
	});

	test("AbortError 伝播", async () => {
		const abortError = new DOMException("aborted", "AbortError");
		vi.spyOn(kyModule.ky, "post").mockImplementation(() => {
			throw abortError;
		});
		const controller = new AbortController();
		await expect(
			postRetryDeleteProgress("abc", controller.signal),
		).rejects.toMatchObject({ name: "AbortError" });
	});

	test("HTTPError 伝播", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/delete-queue/abc/retry");
		const notFoundError = new HTTPError(response, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(kyModule.ky, "post").mockImplementation(() => {
			throw notFoundError;
		});
		const controller = new AbortController();
		await expect(
			postRetryDeleteProgress("abc", controller.signal),
		).rejects.toThrow(notFoundError);
	});
});
