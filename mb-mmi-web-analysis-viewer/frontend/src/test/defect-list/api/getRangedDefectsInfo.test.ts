import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getRangedDefectsInfo } from "~/features/defect-list/api/getRangedDefectsInfo";
import type { RangedDefectsInfoGetParam } from "~/features/defect-list/types";
import { PADDING } from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import {
	MAP_AREA_DEFAULT_HEIGHT,
	getResponseData,
	idw,
} from "~/test/defect-list/api/testData";

const baseParam: RangedDefectsInfoGetParam = {
	resultName: "resultName",
	chipX: 1,
	chipY: 1,
	minCoordX: 100,
	maxCoordX: 200,
	minCoordY: 100,
	maxCoordY: 200,
};
const pixelSize = (MAP_AREA_DEFAULT_HEIGHT - PADDING) / idw.chipArray.x;

const mapDefectsInfo = getResponseData(
	baseParam.minCoordX,
	baseParam.maxCoordX,
	baseParam.minCoordY,
	baseParam.maxCoordY,
	pixelSize,
);

/** 相対パスで生成するヘルパー関数 (ky.get に渡される値) */
const buildRelativePath = (p: RangedDefectsInfoGetParam): string => {
	return `results/${p.resultName}/chipX=${p.chipX};chipY=${p.chipY};minCoordX=${p.minCoordX};maxCoordX=${p.maxCoordX};minCoordY=${p.minCoordY};maxCoordY=${p.maxCoordY}`;
};

describe("getRangedDefectsInfo 確認", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.clearAllMocks();
	});

	test("rank指定あり: クエリパラメータにrankが含まれること", async () => {
		const param = { ...baseParam, rank: 1 };

		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(mapDefectsInfo))),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getRangedDefectsInfo(param, controller.signal);

		expect(response).toStrictEqual(mapDefectsInfo);

		const calledUrl = getSpy.mock.calls[0][0] as string;
		expect(calledUrl).toContain("rank=1");
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});

	test("filterQuery指定あり: クエリパラメータにfilterQueryが含まれること", async () => {
		const param = { ...baseParam, filterQuery: "test_filter" };

		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(mapDefectsInfo))),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getRangedDefectsInfo(param, controller.signal);

		expect(response).toStrictEqual(mapDefectsInfo);

		const calledUrl = getSpy.mock.calls[0][0] as string;
		expect(calledUrl).toContain("test_filter");
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});

	test("rank と filterQuery 両方指定: 両方がクエリパラメータに含まれること", async () => {
		const param = { ...baseParam, rank: 2, filterQuery: "filter_query" };

		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(mapDefectsInfo))),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getRangedDefectsInfo(param, controller.signal);

		expect(response).toStrictEqual(mapDefectsInfo);

		const calledUrl = getSpy.mock.calls[0][0] as string;
		expect(calledUrl).toContain("rank=2");
		expect(calledUrl).toContain("filter_query");
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});

	test("rank と filterQuery 未指定: クエリパラメータが空であること", async () => {
		const param = { ...baseParam };

		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(mapDefectsInfo))),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getRangedDefectsInfo(param, controller.signal);

		expect(response).toStrictEqual(mapDefectsInfo);

		const calledUrl = getSpy.mock.calls[0][0] as string;
		const url = new URL(calledUrl, "http://localhost");
		expect(url.search).toMatch(/^(\?)?$/);
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});

	test("不正な型のデータを受信した場合でもそのまま返すこと", async () => {
		const invalidData = { id: 1, name: "hoge" };

		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const response = await getRangedDefectsInfo(baseParam, controller.signal);
		expect(response).toStrictEqual(invalidData);
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});

	test("HTTPエラー(404)を受信した場合、例外を投げること", async () => {
		const url = `http://test/${buildRelativePath(baseParam)}?`;
		const response = new Response(null, { status: 404 });
		const request = new Request(url);
		const { HTTPError } = await import("ky");
		const err = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});

		vi.spyOn(ky, "get").mockImplementation(() => {
			throw err;
		});

		const controller = new AbortController();
		await expect(
			getRangedDefectsInfo(baseParam, controller.signal),
		).rejects.toThrow();
	});

	test("タイムアウトが正しく設定されていること(6秒)", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(mapDefectsInfo))),
		} as unknown as ReturnType<typeof ky.get>);

		const controller = new AbortController();
		const startTime = Date.now();
		await getRangedDefectsInfo(baseParam, controller.signal);
		const elapsedTime = Date.now() - startTime;

		// 6秒以内に完了することを確認(タイムアウトしていない)
		expect(elapsedTime).toBeLessThan(6000);
		expect(getSpy.mock.calls[0][1]).toEqual(
			expect.objectContaining({ signal: controller.signal, timeout: 6000 }),
		);
	});
});
