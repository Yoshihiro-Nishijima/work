import { createStore } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import {
	analysisMapAreaWidthAtom,
	ANALYSIS_VIEWER_MENU_WIDTH,
} from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";

const originalInnerWidth = window.innerWidth;

describe("analysisMapAreaWidthAtom", () => {
	afterEach(() => {
		Object.defineProperty(window, "innerWidth", {
			configurable: true,
			value: originalInnerWidth,
		});
	});

	test("MapInfo領域を差し引かず、Menu幅だけを差し引く", () => {
		Object.defineProperty(window, "innerWidth", {
			configurable: true,
			value: 1440,
		});

		expect(createStore().get(analysisMapAreaWidthAtom)).toBe(
			1440 - ANALYSIS_VIEWER_MENU_WIDTH,
		);
	});
});
