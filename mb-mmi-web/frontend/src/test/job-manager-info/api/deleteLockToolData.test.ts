import { HTTPError } from "ky";
import { ky } from "lib/ky";
import { describe, expect, test, vi } from "vitest";
import { deleteLockToolData } from "~/features/job-manager-info/api/deleteLockToolData";

describe("deleteLockToolData", () => {
	test("正常: name ありで ky.post 呼び出しし json を返す", async () => {
		const deleteSpy = vi.spyOn(ky, "delete").mockReturnValue({
			json: () => Promise.resolve(undefined),
		} as ReturnType<typeof ky.post>);
		const controller = new AbortController();
		const res = await deleteLockToolData("abc", controller.signal);
		expect(res).toBeUndefined();
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		expect(deleteSpy.mock.calls[0][0]).toBe("tool-data/abc/lock");
	});

	test("name 空文字 -> ky.post 呼び出しなしで undefined", async () => {
		const deleteSpy = vi.spyOn(ky, "delete");
		const controller = new AbortController();
		const res = await deleteLockToolData("", controller.signal);
		expect(res).toBeUndefined();
		expect(deleteSpy).not.toHaveBeenCalled();
	});

	test("AbortError 伝播", async () => {
		const abortError = new DOMException("aborted", "AbortError");
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw abortError;
		});
		const controller = new AbortController();
		await expect(
			deleteLockToolData("abc", controller.signal),
		).rejects.toMatchObject({ name: "AbortError" });
	});

	test("HTTPError 伝播", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request("http://test/tool-data/abc/lock");
		const notFoundError = new HTTPError(response, request, {
			method: "DELETE",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw notFoundError;
		});
		const controller = new AbortController();
		await expect(deleteLockToolData("abc", controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
