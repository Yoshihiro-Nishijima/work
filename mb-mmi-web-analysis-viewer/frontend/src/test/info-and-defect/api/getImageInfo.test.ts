import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getImageInfo } from "~/features/info-and-defect/api/getImageInfo";
import areas from "~/mocks/area_list.json";
import imageInfo from "~/mocks/image_info.json";

const target = "test_target";
describe("getImageInfo 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({ json: () => Promise.resolve(areas) } as ReturnType<
				typeof ky.get
			>);
		const controller = new AbortController();
		const response = await getImageInfo(target, controller.signal);
		expect(response).toStrictEqual(imageInfo);
		expect(getSpy).toHaveBeenCalledWith(`results/${target}/areas`, {
			signal: controller.signal,
		});
	});

	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/results/${target}/areas`);
		const { HTTPError } = await import("ky");
		const httpError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw httpError;
		});
		await expect(async () => {
			const controller = new AbortController();
			await getImageInfo(target, controller.signal);
		}).rejects.toThrowError();
	});
});
