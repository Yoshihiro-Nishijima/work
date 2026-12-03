import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import type { SFovThumbnailDrawInfo } from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import { useMapContextMenuSFov } from "~/features/training-mode/hooks/useMapContextMenuSFov";

const sfov: SFovThumbnailDrawInfo = {
	imageid: 1,
	indexX: 0,
	indexY: 0,
	mfovno: 2,
	sfovno: 3,
	mfovImagePoints: new Point(505.7160521272727, 410.15218148636365),
	imageUrl: "results/name/1-1-thumbnail.png",
	isSelected: false,
	width: 0.0372225,
	height: 0.0321861,
	spriteSheetUrl: "",
};

describe("useMapContextMenuSFov", () => {
	afterEach(() => {
		cleanup();
	});

	test("useMapContextMenuSFov mapContextMenuSFov初期値確認", () => {
		const { result } = renderHook(() => useMapContextMenuSFov(), {
			wrapper,
		});
		expect(result.current.mapContextMenuSFov).toBeUndefined();
	});

	test("useMapContextMenuSFov setMapContextMenuSFovに値をセットする", () => {
		const { result } = renderHook(() => useMapContextMenuSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setMapContextMenuSFov(sfov);
		});

		expect(result.current.mapContextMenuSFov).toStrictEqual(sfov);
	});
});
