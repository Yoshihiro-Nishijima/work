import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { DOMAIN_API } from "~/config";
import { getCareAreaFile } from "~/features/training-mode/api/getCareAreaFile";
import type { GetCareAreaParam } from "~/features/training-mode/type";

const resultName = "20221115_181000_yamasaki_Unique001_matching";
const param: GetCareAreaParam = {
	resultName,
};
describe("getCareAreaFile 確認", () => {
	const url = `results/${resultName}/targets.arrow`;
	const buffer = new ArrayBuffer(256);
	const fileMock = new Uint8Array(buffer);
	fileMock[0] = 1;
	fileMock[1] = 2;
	fileMock[255] = 256;

	test("正常系:取得成功", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			arrayBuffer: () => Promise.resolve(buffer),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const responseBuffer = await getCareAreaFile(param, controller.signal);
		const responseImage = new Uint8Array(responseBuffer);
		expect(responseImage[0]).toStrictEqual(fileMock[0]);
		expect(responseImage[1]).toStrictEqual(fileMock[1]);
		expect(responseImage[255]).toStrictEqual(fileMock[255]);
		expect(responseBuffer.byteLength).toStrictEqual(buffer.byteLength);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy.mock.calls[0][0]).toBe(url);
		expect(getSpy.mock.calls[0][1]).toMatchObject({ prefixUrl: DOMAIN_API });
	});
	test("異常系:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(`${DOMAIN_API}/${url}`);
		const { HTTPError } = await import("ky");
		const notFoundError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFoundError;
		});

		const controller = new AbortController();
		await expect(getCareAreaFile(param, controller.signal)).rejects.toThrow(
			notFoundError,
		);
	});
});
