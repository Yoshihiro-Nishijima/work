import { createStore } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import {
	ANALYSIS_VIEWER_MENU_WIDTH,
	analysisMapAreaHeightAtom,
	analysisMapAreaWidthAtom,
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

	test("Map領域をResizeObserverで計測したサイズに更新できる", () => {
		const store = createStore();

		store.set(analysisMapAreaWidthAtom, 720);
		store.set(analysisMapAreaHeightAtom, 460);

		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
	});
});
