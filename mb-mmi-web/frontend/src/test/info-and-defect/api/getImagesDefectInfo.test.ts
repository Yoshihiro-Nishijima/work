import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getImagesDefectInfo } from "~/features/info-and-defect/api/getImagesDefectInfo";
import images_defectInfo from "~/mocks/images_defect-info.json";

const defectInfoParam = {
	target: "test_target",
	mfovNo: 1,
	sfovNo: 2,
};

describe("getImagesDefectInfo 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockReturnValue({
				json: () => Promise.resolve(images_defectInfo),
			} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getImagesDefectInfo(
			defectInfoParam,
			controller.signal,
		);
		expect(response).toStrictEqual(images_defectInfo);
		expect(getSpy).toHaveBeenCalledWith(
			`results/${defectInfoParam.target}/fovs/${defectInfoParam.mfovNo}/${defectInfoParam.sfovNo}/summary`,
			{ signal: controller.signal },
		);
	});

	test("異常系の確認 : 不正な型 DefectInfoでないデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getImagesDefectInfo(
			defectInfoParam,
			controller.signal,
		);
		expect(response).toStrictEqual(invalidData);
	});

	test("異常系の確認:HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`${API_URL}/results/${defectInfoParam.target}/fovs/${defectInfoParam.mfovNo}/${defectInfoParam.sfovNo}/summary`,
		);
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
			await getImagesDefectInfo(defectInfoParam, controller.signal);
		}).rejects.toThrowError();
	});
});
