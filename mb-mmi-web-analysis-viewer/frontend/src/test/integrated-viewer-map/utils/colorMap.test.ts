import { describe, expect, test } from "vitest";

import {
	COLOR_MAP_PRESETS,
	DEFAULT_MAX_COUNT,
	getColorMapColor,
	getColorMapGradient,
	getColorMapRatio,
	getColorMapTicks,
	getPixiColor,
} from "~/features/integrated-viewer-map/utils/colorMap";

describe("colorMap utility", () => {
	test("exposes four ordered presets and a default maximum", () => {
		expect(COLOR_MAP_PRESETS).toHaveLength(4);
		expect(DEFAULT_MAX_COUNT).toBe(1);
		expect(COLOR_MAP_PRESETS.map(({ id }) => id)).toEqual([
			"orange-brown",
			"blue",
			"spectrum",
			"grayscale",
		]);
		expect(COLOR_MAP_PRESETS[0].stops).toEqual([
			{ position: 0, color: "#FFF3E0" },
			{ position: 0.25, color: "#FFCC80" },
			{ position: 0.5, color: "#FF9800" },
			{ position: 0.75, color: "#F4511E" },
			{ position: 1, color: "#4E342E" },
		]);
	});

	test.each([
		[0, 100, 0],
		[25, 100, 0.25],
		[100, 100, 1],
		[150, 100, 1],
		[-1, 100, 0],
		[1, 0, 0],
		[Number.NaN, 100, 0],
	])("normalizes count %s against max %s", (count, maxCount, expected) => {
		expect(getColorMapRatio(count, maxCount)).toBe(expected);
	});

	test("uses both endpoints and linearly interpolates between color stops", () => {
		expect(getColorMapColor(0, 100, "grayscale")).toBe("#FFFFFF");
		expect(getColorMapColor(50, 100, "grayscale")).toBe("#808080");
		expect(getColorMapColor(100, 100, "grayscale")).toBe("#000000");
		expect(getColorMapColor(101, 100, "grayscale")).toBe("#000000");
	});

	test("interpolates within a multi-stop preset and returns Pixi numeric color", () => {
		expect(getColorMapColor(50, 100, "spectrum")).toBe("#F0631A");
		expect(getPixiColor(100, 100, "blue")).toBe(0x0d47a1);
	});

	test("builds one CSS gradient from the same preset stops", () => {
		expect(getColorMapGradient("spectrum")).toBe(
			"linear-gradient(to right, #7B1FA2 0%, #E53935 33.33333333333333%, #FB8C00 66.66666666666666%, #FFEB3B 100%)",
		);
	});

	test("creates five rounded labels without using them in the color scale", () => {
		expect(getColorMapTicks(101)).toEqual([0, 25, 51, 76, 101]);
	});
});