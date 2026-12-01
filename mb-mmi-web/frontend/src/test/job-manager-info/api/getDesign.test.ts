import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getDesign } from "~/features/job-manager-info/api/getDesign";
import design from "~/mocks/design.json";

const param = {
	start: 1,
	limit: 10,
	sort: [],
};
describe("getDesign 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const postSpy = vi
			.spyOn(ky, "post")
			.mockImplementation(
				() =>
					({ json: () => Promise.resolve(design) }) as ReturnType<
						typeof ky.post
					>,
			);
		const controller = new AbortController();
		const response = await getDesign(param, controller.signal);
		expect(response.total).toStrictEqual(design.total);
		expect(response.results).toStrictEqual(design.designs);
		expect(postSpy).toHaveBeenCalledWith(
			"designs/search",
			expect.objectContaining({ json: param, signal: controller.signal }),
		);
	});

	test("異常系の確認 : 不正な型 Designでないデータを受信した場合はundefinedを返すこと", async () => {
		const invalidData = { total: undefined, results: undefined };
		vi.spyOn(ky, "post").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidData) }) as ReturnType<
					typeof ky.post
				>,
		);
		const controller = new AbortController();
		const response = await getDesign(param, controller.signal);
		expect(response).toStrictEqual(invalidData);
	});

	test("エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/designs/search`);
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
		await expect(async () => {
			const controller = new AbortController();
			await getDesign(param, controller.signal);
		}).rejects.toThrowError();
	});
});
