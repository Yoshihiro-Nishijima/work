import { describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import {
	ensureFilterDilationInPlace,
	getRecipeCommon,
} from "~/features/recipe/api/getRecipeCommon";
import recipeCommon from "~/mocks/recipe_common.json";

const defaultData = {
	fileID: "MB-MMI-Common",
	version: 1,
	revision: 1,
	comment: "",
	outputDesignBasedDefectCoords: false,
	upload: [],
	jobType: "Camera",
	numDefects: 100,
	design: {
		enabled: false,
		designType: "Imported",
		designData: "",
		cellName: "",
		offsetX: 0.0,
		offsetY: 0.0,
		designLayer: [],
		manualLayout: {
			tone: "Clear",
			category: "Hole",
			sizeX: 10.0,
			sizeY: 10.0,
			pitchX: 25.0,
			pitchY: 25.0,
			shiftX: 12.5,
			shiftY: 12.5,
		},
	},
};
const jobName = "testJob";

describe("getRecipeCommon 確認", () => {
	test("正常系の確認 モックデータが取得できること", async () => {
		// TestDataには numDefectsが抜けているので補完
		const testData = { ...recipeCommon.params[1], numDefects: 10 };
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(testData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getRecipeCommon(jobName, controller.signal);
		expect(response).toStrictEqual(testData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(`results/${jobName}/recipe/common`, {
			signal: controller.signal,
		});
	});
	test("異常系の確認 : 不正な型 RecipeCommonParamでないデータを受信した場合でも、デフォルト値とマージした値が返ってくること", async () => {
		const invalidData = { fileID: "MB-MMI-Common" };
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(invalidData),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getRecipeCommon(jobName, controller.signal);
		expect(response).toStrictEqual(defaultData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(`results/${jobName}/recipe/common`, {
			signal: controller.signal,
		});
	});
	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response("Not Found", { status: 404 });
		const request = new Request(`http://test/results/${jobName}/recipe/common`);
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
		await expect(async () => {
			const controller = new AbortController();
			await getRecipeCommon(jobName, controller.signal);
		}).rejects.toThrowError();
	});
});

describe("ensureFilterDilationInPlace", () => {
	test("filterDilationX/Yがundefinedの場合は0に設定される", () => {
		const designLayer = [
			{
				layers: [
					{ filterDilationX: undefined, filterDilationY: undefined },
					{
						/* 何も指定しない */
					},
					{ filterDilationX: null, filterDilationY: null },
				],
			},
		];

		ensureFilterDilationInPlace(designLayer);

		for (const subLayer of designLayer[0].layers) {
			expect(subLayer.filterDilationX).toBe(0);
			expect(subLayer.filterDilationY).toBe(0);
		}
	});

	test("既存のfilterDilationX/Yがある場合は上書きしない", () => {
		const designLayer = [
			{
				layers: [{ filterDilationX: 5, filterDilationY: 10 }],
			},
		];

		ensureFilterDilationInPlace(designLayer);

		expect(designLayer[0].layers[0].filterDilationX).toBe(5);
		expect(designLayer[0].layers[0].filterDilationY).toBe(10);
	});

	test("designLayerが配列でない場合は何もしない", () => {
		const notArray = null;

		expect(() => ensureFilterDilationInPlace(notArray)).not.toThrow();
	});

	test("layersが配列でない場合は何もしない", () => {
		const designLayer = [
			{ layers: null },
			{ layers: undefined },
			{ layers: 123 },
		];

		expect(() => ensureFilterDilationInPlace(designLayer)).not.toThrow();
	});

	test("subLayerがobjectでない場合は何もしない", () => {
		const designLayer = [{ layers: [null, 1, "str", undefined] }];

		expect(() => ensureFilterDilationInPlace(designLayer)).not.toThrow();
	});

	test("空のdesignLayerやlayersでもエラーにならない", () => {
		expect(() => ensureFilterDilationInPlace([])).not.toThrow();
		expect(() => ensureFilterDilationInPlace([{ layers: [] }])).not.toThrow();
	});
});
