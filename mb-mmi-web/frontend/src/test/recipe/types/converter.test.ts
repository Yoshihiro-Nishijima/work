import { describe, expect, test } from "vitest";

import {
	type LayerType,
	type ProcessType,
	type ToneType,
	ommitString,
	toDesignLayers,
	toFlatDesignLayers,
} from "~/features/recipe/types";

describe("toFlatDesignLayersのテスト", () => {
	test("親子関係ありのdesignLayerが渡された場合、戻り値が正しく設定されること", () => {
		const designlayer = [
			{
				layerID: 1,
				type: "Target" as LayerType,
				tone: "Clear" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					{ layerNo: 2, dataType: 2, filterDilationX: 2, filterDilationY: 2 },
				],
			},
			{
				layerID: 2,
				type: "Target" as LayerType,
				tone: "Dark" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					{ layerNo: 2, dataType: 2, filterDilationX: 2, filterDilationY: 2 },
				],
			},
		];

		const flatdesignlayer = [
			{
				dataType: 1,
				id: 0,
				layerID: 1,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Clear" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 2,
				id: 1,
				layerID: undefined,
				layerNo: 2,
				parentID: 0,
				process: undefined,
				tone: undefined,
				type: undefined,
				filterDilationX: 2,
				filterDilationY: 2,
			},
			{
				dataType: 1,
				id: 2,
				layerID: 2,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Dark" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 2,
				id: 3,
				layerID: undefined,
				layerNo: 2,
				parentID: 2,
				process: undefined,
				tone: undefined,
				type: undefined,
				filterDilationX: 2,
				filterDilationY: 2,
			},
		];
		const result = toFlatDesignLayers(designlayer);
		expect(result).toStrictEqual(flatdesignlayer);
	});
	test("親子関係なしのdesignLayerが渡された場合、戻り値が正しく設定されること", () => {
		const designlayer = [
			{
				layerID: 1,
				type: "Target" as LayerType,
				tone: "Clear" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
				],
			},
			{
				layerID: 2,
				type: "Target" as LayerType,
				tone: "Dark" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
				],
			},
		];

		const flatdesignlayer = [
			{
				dataType: 1,
				id: 0,
				layerID: 1,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Clear" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 1,
				id: 1,
				layerID: 2,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Dark" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
		];
		const result = toFlatDesignLayers(designlayer);
		expect(result).toStrictEqual(flatdesignlayer);
	});
});

describe("toDesignLayersのテスト", () => {
	test("親子関係ありのFlatDesignLayerが渡された場合、戻り値が正しく設定されること", () => {
		const designlayer = [
			{
				layerID: 1,
				type: "Target" as LayerType,
				tone: "Clear" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					{ layerNo: 2, dataType: 2, filterDilationX: 2, filterDilationY: 2 },
				],
			},
			{
				layerID: 2,
				type: "Target" as LayerType,
				tone: "Dark" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
					{ layerNo: 2, dataType: 2, filterDilationX: 2, filterDilationY: 2 },
				],
			},
		];

		const flatdesignlayer = [
			{
				dataType: 1,
				id: 0,
				layerID: 1,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Clear" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 2,
				id: 1,
				layerID: undefined,
				layerNo: 2,
				parentID: 0,
				process: undefined,
				tone: undefined,
				type: undefined,
				filterDilationX: 2,
				filterDilationY: 2,
			},
			{
				dataType: 1,
				id: 2,
				layerID: 2,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Dark" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 2,
				id: 3,
				layerID: undefined,
				layerNo: 2,
				parentID: 2,
				process: undefined,
				tone: undefined,
				type: undefined,
				filterDilationX: 2,
				filterDilationY: 2,
			},
		];
		const result = toFlatDesignLayers(designlayer);
		expect(result).toStrictEqual(flatdesignlayer);
	});
	test("親子関係なしのFlatDesignLayerが渡された場合、戻り値が正しく設定されること", () => {
		const designlayer = [
			{
				layerID: 1,
				type: "Target" as LayerType,
				tone: "Clear" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
				],
			},
			{
				layerID: 2,
				type: "Target" as LayerType,
				tone: "Dark" as ToneType,
				process: "Normal" as ProcessType,
				layers: [
					{ layerNo: 1, dataType: 1, filterDilationX: 1, filterDilationY: 1 },
				],
			},
		];

		const flatdesignlayer = [
			{
				dataType: 1,
				id: 0,
				layerID: 1,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Clear" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
			{
				dataType: 1,
				id: 1,
				layerID: 2,
				layerNo: 1,
				parentID: undefined,
				process: "Normal" as ProcessType,
				tone: "Dark" as ToneType,
				type: "Target" as LayerType,
				filterDilationX: 1,
				filterDilationY: 1,
			},
		];
		const result = toDesignLayers(flatdesignlayer);
		expect(result).toStrictEqual(designlayer);
	});
});

describe("ommitString テスト", () => {
	test("空文字指定は 空文字 を返す", () => {
		const expectOmmitString = "";
		expect(ommitString("")).toEqual(expectOmmitString);
	});
	test("40文字未満の指定は そのまま返す", () => {
		const str = "abcdefg";
		const expectOmmitString = str;
		expect(ommitString(str)).toEqual(expectOmmitString);
	});
	test("40文字指定は そのまま返す", () => {
		const str40 = "-123456789-123456789-123456789-123456789";
		const expectOmmitString = str40;
		expect(ommitString(str40)).toEqual(expectOmmitString);
	});
	test("40文字以上の指定は 40文字で返す", () => {
		const str50 = "-123456789-123456789-123456789-123456789-123456789";
		const expectOmmitString = "-123456789-123456789-123456789-123456789";
		expect(ommitString(str50)).toEqual(expectOmmitString);
	});
	test("指定最大長以上の文字列の指定は 指定最大長文字で返す", () => {
		const maxLength = 5;
		const str10 = "1234567890";
		const expectOmmitString = "12345";
		expect(ommitString(str10, maxLength)).toEqual(expectOmmitString);
	});
	test("指定最大長が0文字の指定は 空文字で返す", () => {
		const str50 = "-123456789-123456789-123456789-123456789-123456789";
		const expectOmmitString = "";
		expect(ommitString(str50, 0)).toEqual(expectOmmitString);
	});
	test("指定最大長が負数の場合は 40文字で返す", () => {
		const str50 = "-123456789-123456789-123456789-123456789-123456789";
		const expectOmmitString = "-123456789-123456789-123456789-123456789";
		expect(ommitString(str50, -10)).toEqual(expectOmmitString);
	});
});
