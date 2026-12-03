import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { deleteADCModel } from "~/features/adc/api/deleteADCModel";

const deleteAdcName: string = "adc_0001";

describe("deleteADCModel 確認", () => {
	test("正常系の確認", async () => {
		const deleteSpy = vi.spyOn(ky, "delete").mockReturnValue({
			json: () => Promise.resolve({ status: 200 }),
		} as ReturnType<typeof ky.delete>);
		const controller = new AbortController();
		const response = await deleteADCModel(deleteAdcName, controller.signal);
		expect(response).toStrictEqual({ status: 200 });
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		expect(deleteSpy.mock.calls[0][0]).toBe(`adc/${deleteAdcName}`);
	});

	test("異常系の確認 : HTTPエラー(401 Unauthorized) エラーコード401を受信した場合、 例外を投げること", async () => {
		const response = new Response("Unauthorized", { status: 401 });
		const request = new Request(`http://test/adc/${deleteAdcName}`);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "DELETE",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "delete").mockImplementation(() => {
			throw httpError;
		});

		const controller = new AbortController();
		await expect(
			deleteADCModel(deleteAdcName, controller.signal),
		).rejects.toThrow(httpError);
	});
});
