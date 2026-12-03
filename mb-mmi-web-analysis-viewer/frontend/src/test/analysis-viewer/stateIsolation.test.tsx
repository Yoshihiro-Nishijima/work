import { createStore } from "jotai";
import { describe, expect, test } from "vitest";

import { analysisSelectedFovAtom } from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import { selectedFovAtom } from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const selectedFov: Fov = {
	imageid: 1,
	mfovno: 2,
	sfovno: 3,
	areano: 4,
	seqno: 5,
	indexX: 6,
	indexY: 7,
	coordX: 8,
	coordY: 9,
	defectNum: 10,
};

describe("Analysis ViewerとIntegrated Viewerの状態独立性", () => {
	test("Analysis側の選択sFOVは同一storeのIntegrated側atomへ反映されない", () => {
		const store = createStore();

		store.set(analysisSelectedFovAtom, selectedFov);

		expect(store.get(analysisSelectedFovAtom)).toEqual(selectedFov);
		expect(store.get(selectedFovAtom)).toBeUndefined();
	});

	test("Integrated側の選択sFOVは同一storeのAnalysis側atomへ反映されない", () => {
		const store = createStore();

		store.set(selectedFovAtom, selectedFov);

		expect(store.get(selectedFovAtom)).toEqual(selectedFov);
		expect(store.get(analysisSelectedFovAtom)).toBeUndefined();
	});

});
