import { ky } from "lib/ky";
import { describe, expect, test, vi } from "vitest";

import { deleteDeleteProgress } from "~/features/progress-monitor/api/deleteDeleteProgress";

const name = "name1";

describe("deleteDeleteProgress API (ky mock)", () => {
	test("正常系: name を URL に含め JSON 空オブジェクト返却", async () => {
		const deleteSpy = vi.spyOn(ky, "delete").mockReturnValue({
			json: () => Promise.resolve({}),
		} as ReturnType<typeof ky.delete>);

		const controller = new AbortController();
		const response = await deleteDeleteProgress({ name }, controller.signal);

		expect(response).toStrictEqual({});
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		const calledUrl = deleteSpy.mock.calls[0][0] as string;
		expect(calledUrl).toContain(`delete-queue/${name}`);
	});

	test("異常系: HTTP 409 -> 例外", async () => {
		const err = new Error("Conflict");
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw err;
		});

		const controller = new AbortController();
		await expect(
			deleteDeleteProgress({ name }, controller.signal),
		).rejects.toThrowError(err);
	});
});
