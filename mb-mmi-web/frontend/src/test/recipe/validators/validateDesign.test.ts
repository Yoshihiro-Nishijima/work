import { describe, expect, test } from "vitest";
import type { DesignLayer } from "~/features/recipe/types";
import {
	validateDesign,
	validateDesignData,
	validateDesignLayer,
} from "~/features/recipe/validators/validateDesign";

describe("validateDesignの確認", async () => {
	const invalidDesignLayers: DesignLayer[] = [
		{
			layerID: 2,
			type: "Target",
			process: "Cutting",
			layers: [
				{ layerNo: 1, dataType: 1, filterDilationX: 0, filterDilationY: 0 },
			],
		},
		{
			layerID: 1,
			type: "Target",
			process: "Normal",
			layers: [
				{ layerNo: 2, dataType: 2, filterDilationX: 0, filterDilationY: 0 },
			],
		},
	];

	const design = {
		designData: "invalidDesignData",
		designLayer: invalidDesignLayers,
	};
	test("designType=Custom,enabled=trueの場合、検証対象外", async () => {
		const errors = validateDesign(
			{ ...design, enabled: true, designType: "Custom" },
			[],
		);
		expect(errors.length).toEqual(0);
	});
	test("designType=Imported,enabled=falseの場合、検証対象外", async () => {
		const errors = validateDesign(
			{ ...design, enabled: true, designType: "Custom" },
			[],
		);
		expect(errors.length).toEqual(0);
	});
	test("designType=Imported,enabled=trueの場合、検証対象", async () => {
		const errors = validateDesign(
			{ ...design, enabled: true, designType: "Imported" },
			[],
		);
		expect(errors.length).toEqual(2);
	});
});

describe("validateDesignDataの確認", async () => {
	const designDatas = ["designA"];
	test("存在するdesignDataの場合、成功", async () => {
		const design = "designA";
		const errors = validateDesignData(design, designDatas);
		expect(errors.length).toEqual(0);
	});

	test("存在しないdesignDataの場合、失敗", async () => {
		const design = "test";
		const errors = validateDesignData(design, designDatas);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["design", "designData"]);
	});
});

describe("validateDesignLayerの確認", async () => {
	test("正常な入力ではエラーが発生しない", () => {
		const MAX_LAYER_COUNT = 10;
		const designLayers: DesignLayer[] = Array.from(
			{ length: MAX_LAYER_COUNT - 1 },
			(_, i) => ({
				layerID: i,
				type: "Target",
				process: "Normal",
				layers: [
					{ layerNo: i, dataType: 0, filterDilationX: 0, filterDilationY: 0 },
				],
			}),
		);

		const errors = validateDesignLayer(designLayers);
		expect(errors).toEqual([]);
	});

	test("同じ LayerType の最初の process が Normal でない場合、エラーが発生する", () => {
		const designLayers: DesignLayer[] = [
			{
				layerID: 2,
				type: "Target",
				process: "Cutting",
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 0, filterDilationY: 0 },
				],
			},
			{
				layerID: 1,
				type: "Target",
				process: "Normal",
				layers: [
					{ layerNo: 2, dataType: 2, filterDilationX: 0, filterDilationY: 0 },
				],
			},
		];

		const errors = validateDesignLayer(designLayers);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["design", "designLayer", 0]);
		expect(errors[0].msg).toContain("must have Process=Normal");
	});

	test("LayerNo と DataType の組み合わせが重複している場合、エラーが発生する", () => {
		const designLayers: DesignLayer[] = [
			{
				layerID: 1,
				type: "Target",
				process: "Normal",
				layers: [
					{ layerNo: 1, dataType: 0, filterDilationX: 0, filterDilationY: 0 },
					{ layerNo: 1, dataType: 0, filterDilationX: 0, filterDilationY: 0 },
				],
			},
		];

		const errors = validateDesignLayer(designLayers);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["design", "designLayer", 0, "layers", 1]);
		expect(errors[0].msg).toContain("Duplicate LayerNo/DataType combination");
	});

	test("LayerType の件数が MAX_LAYER_COUNT以上の場合、エラーが発生する", () => {
		const MAX_LAYER_COUNT = 10;
		const designLayers: DesignLayer[] = Array.from(
			{ length: MAX_LAYER_COUNT },
			(_, i) => ({
				layerID: i,
				type: "Target",
				process: "Normal",
				layers: [
					{ layerNo: i, dataType: 0, filterDilationX: 0, filterDilationY: 0 },
				],
			}),
		);

		const errors = validateDesignLayer(designLayers);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["design", "designLayer"]);
		expect(errors[0].msg).toContain("Too many layers of type");
	});
});
