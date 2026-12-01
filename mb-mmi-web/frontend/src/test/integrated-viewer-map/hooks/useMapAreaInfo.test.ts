import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	INTEGRATED_VIEWER_MAP_INFO_WIDTH,
	INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT,
	INTEGRATED_VIEWER_MENU_WIDTH,
	useMapAreaInfo,
} from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import {
	getIntegratedViewerMapHeight,
	INTEGRATED_VIEWER_INFO_AREA_HEIGHT,
} from "~/features/misc/layouts/integratedViewerLayout";

describe("useMapAreaInfo", () => {
	afterEach(() => {
		cleanup();
	});

	test("useMapAreaInfo 初期表示および再レンダリング時の確認", () => {
		const mapWidth =
			window.innerWidth -
			INTEGRATED_VIEWER_MENU_WIDTH -
			INTEGRATED_VIEWER_MAP_INFO_WIDTH;
		const mapHeight = getIntegratedViewerMapHeight(
			window.innerHeight,
			INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT,
		);

		window.resizeTo = vi.fn();

		//　初期表示
		const { result, rerender } = renderHook(() => useMapAreaInfo(), {
			wrapper,
		});
		expect(result.current.integratedMapAreaWidth).toEqual(mapWidth);
		expect(result.current.integratedMapAreaHeight).toEqual(mapHeight);
		expect(mapHeight).toBe(
			window.innerHeight -
				INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT -
				INTEGRATED_VIEWER_INFO_AREA_HEIGHT,
		);
		expect(INTEGRATED_VIEWER_INFO_AREA_HEIGHT).toBe(176);

		rerender();
		// 再レンダリング時は値が変わらない
		expect(result.current.integratedMapAreaWidth).toEqual(mapWidth);
		expect(result.current.integratedMapAreaHeight).toEqual(mapHeight);
	});
});
