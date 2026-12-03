import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_URL } from "~/config";
import { getNode } from "~/features/job-manager-info/api/getNode";
import nodes from "~/mocks/node-list.json";

describe("getNode 確認", () => {
	afterEach(() => vi.clearAllMocks());

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi
			.spyOn(ky, "get")
			.mockImplementation(
				() =>
					({ json: () => Promise.resolve(nodes) }) as ReturnType<typeof ky.get>,
			);
		const controller = new AbortController();
		const response = await getNode(controller.signal);
		expect(response).toStrictEqual(nodes.nodes);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith("nodes", { signal: controller.signal });
	});

	test("異常系の確認 : 不正な型 nodes項目がないデータを受信した場合undefinedを返すこと", async () => {
		const invalidDataNoNodes = { id: 1, name: "hoge" };
		vi.spyOn(ky, "get").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidDataNoNodes) }) as ReturnType<
					typeof ky.get
				>,
		);
		const controller = new AbortController();
		const response = await getNode(controller.signal);
		expect(response).toBe(undefined);
	});

	test("異常系の確認 : 不正な型 nodes項目が不正なデータを受信した場合はnodes項目をそのまま返すこと", async () => {
		const invalidData = { nodes: { id: 1, name: "hoge" } };
		vi.spyOn(ky, "get").mockImplementation(
			() =>
				({ json: () => Promise.resolve(invalidData) }) as ReturnType<
					typeof ky.get
				>,
		);
		const controller = new AbortController();
		const response = await getNode(controller.signal);
		expect(response).toStrictEqual(invalidData.nodes);
	});

	test("エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(`${API_URL}/nodes`);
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
			await getNode(controller.signal);
		}).rejects.toThrowError();
	});
});
