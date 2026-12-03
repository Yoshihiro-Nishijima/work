import { describe, expect, test } from "vitest";
import type {
	Design,
	DesignLayer,
	MatchingParam,
} from "~/features/recipe/types";
import { validateMatching } from "~/features/recipe/validators/validateMatching";

const defaultMatching: MatchingParam = {
	layerType: "All",
	searchArea: 0,
	matchingArea: "Original",
	matchingMethod: "Unique Plane",
};

describe("validateMatchingの確認", () => {
	test("designTypeがCustomの場合、成功", () => {
		const design: Design = {
			enabled: true,
			designType: "Custom",
			designLayer: [],
		};
		const errors = validateMatching(defaultMatching, design);
		expect(errors.length).toBe(0);
	});

	test("layerTypeがAllの場合、成功", () => {
		const matching: MatchingParam = {
			...defaultMatching,
			layerType: "All",
		};
		const designLayer: DesignLayer[] = [
			{
				type: "Lower",
				layers: [],
			},
			{
				type: "Lower2",
				layers: [],
			},
		];
		const design: Design = {
			enabled: true,
			designType: "Imported",
			designLayer: designLayer,
		};

		const errors = validateMatching(matching, design);
		expect(errors.length).toBe(0);
	});

	test("enable=Falseの場合、成功", () => {
		const matching: MatchingParam = {
			...defaultMatching,
			layerType: "Target",
		};
		const designLayer: DesignLayer[] = [];
		const design: Design = {
			enabled: false,
			designType: "Imported",
			designLayer: designLayer,
		};
		const errors = validateMatching(matching, design);
		expect(errors.length).toBe(0);
	});

	test("layerTypeがTargetでdesignLayerが空の場合、失敗", () => {
		const matching: MatchingParam = {
			...defaultMatching,
			layerType: "Target",
		};
		const designLayer: DesignLayer[] = [];
		const design: Design = {
			enabled: true,
			designType: "Imported",
			designLayer: designLayer,
		};
		const errors = validateMatching(matching, design);
		expect(errors.length).toBe(1);
		expect(errors[0].loc).toEqual(["matching", "Layer Type"]);
		expect(errors[0].msg).toEqual("Target is not in .");
	});

	test("layerTypeがTargetでdesignLayerにTargetが含まれていない場合、失敗", () => {
		const matching: MatchingParam = {
			...defaultMatching,
			layerType: "Target",
		};
		const designLayer: DesignLayer[] = [
			{
				type: "Lower",
				layers: [],
			},
			{
				type: "Lower2",
				layers: [],
			},
		];
		const design: Design = {
			enabled: true,
			designType: "Imported",
			designLayer: designLayer,
		};
		const errors = validateMatching(matching, design);
		expect(errors.length).toBe(1);
		expect(errors[0].loc).toEqual(["matching", "Layer Type"]);
		expect(errors[0].msg).toEqual("Target is not in Lower, Lower2.");
	});

	test("layerTypeがTargetでdesignLayerにTargetが含まれている場合、成功", () => {
		const matching: MatchingParam = {
			...defaultMatching,
			layerType: "Target",
		};
		const designLayer: DesignLayer[] = [
			{
				type: "Lower",
				layers: [],
			},
			{
				type: "Target",
				layers: [],
			},
		];
		const design: Design = {
			enabled: true,
			designType: "Imported",
			designLayer: designLayer,
		};
		const errors = validateMatching(matching, design);
		expect(errors.length).toBe(0);
	});
});
