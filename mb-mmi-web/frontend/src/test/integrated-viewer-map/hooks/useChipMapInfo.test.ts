import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	DEFAULT_CHIPMAP_INFO,
	useChipMapInfo,
} from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import {
	PADDING,
	integratedMapAreaHeightAtom,
	integratedMapAreaWidthAtom,
} from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import { idwSelector } from "~/features/map/hooks/useIdw";

const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 900;

const idwSelectorSpy = vi.spyOn(idwSelector, "read");
const expectIdw = {
	waferSize: 300000000,
	chipArray: {
		x: 15,
		y: 16,
	},
	chipPitch: {
		x: 20000000,
		y: 20000000,
	},
	mapOffset: {
		x: 0,
		y: 0,
	},
	mapOrigin: {
		x: 7,
		y: 7,
	},
	chipExist: [
		"000001111100000",
		"000111111111000",
		"001111111111100",
		"011111111111110",
		"011111111111110",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"111111111111111",
		"011111111111110",
		"011111111111110",
		"001111111111100",
		"000111111111000",
		"000001111100000",
		"000001111100000",
	],
	inspectionArea: [
		{
			no: 1,
			chips: [new Point(0, 0)],
			coordinate: [3110214, 7646036, 3600000, 7900000],
			pixSize: 2,
			mFOVSize: {
				x: 132080,
				y: 114209,
			},
			sFOVSize: {
				x: 1000,
				y: 1000,
			},
		},
	],
};

const widthSpy = vi.spyOn(integratedMapAreaWidthAtom, "read");
const heightSpy = vi.spyOn(integratedMapAreaHeightAtom, "read");

const expectPixelSizeX = Math.floor(
	(DEFAULT_HEIGHT - PADDING) / expectIdw.chipArray.x,
);
const expectPixelSizeY = Math.floor(
	(DEFAULT_HEIGHT - PADDING) / expectIdw.chipArray.y,
);

describe("useChipMapProp", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		idwSelectorSpy.mockReset();
		widthSpy.mockReset();
		heightSpy.mockReset();
	});

	test("chipMapInfo 読み込み中はデフォルトを返す", () => {
		// 準備
		const pendingPromise = new Promise<never>(() => undefined);
		idwSelectorSpy.mockReturnValue(pendingPromise as Promise<undefined>);
		widthSpy.mockReturnValue(DEFAULT_WIDTH);
		heightSpy.mockReturnValue(DEFAULT_HEIGHT);

		// 実行
		const { result } = renderHook(() => useChipMapInfo(), {
			wrapper,
		});

		// 検証
		expect(result.current.chipMapInfo).toEqual(DEFAULT_CHIPMAP_INFO);
	});

	test("chipMapInfo idwがnullの場合", async () => {
		idwSelectorSpy.mockResolvedValue(undefined);
		widthSpy.mockReturnValue(DEFAULT_WIDTH);
		heightSpy.mockReturnValue(DEFAULT_HEIGHT);

		const { result } = renderHook(() => useChipMapInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.chipMapInfo).toEqual(DEFAULT_CHIPMAP_INFO);
		});
	});

	test("chipMapInfo idw.chipPitch.x,yが0の場合", async () => {
		const newIdw = { ...expectIdw, chipPitch: { x: 0, y: 0 } };
		idwSelectorSpy.mockResolvedValue(newIdw);
		widthSpy.mockReturnValue(DEFAULT_WIDTH);
		heightSpy.mockReturnValue(DEFAULT_HEIGHT);

		const { result } = renderHook(() => useChipMapInfo(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.chipMapInfo.pixelSizeX).toEqual(expectPixelSizeX);
			expect(result.current.chipMapInfo.pixelSizeY).toEqual(expectPixelSizeY);
			expect(result.current.chipMapInfo.chipArrayCountX).toEqual(
				newIdw.chipArray.x,
			);
			expect(result.current.chipMapInfo.chipArrayCountY).toEqual(
				newIdw.chipArray.y,
			);
			expect(result.current.chipMapInfo.chipExist).toEqual(newIdw.chipExist);
			expect(result.current.chipMapInfo.scaleX).toEqual(0);
			expect(result.current.chipMapInfo.scaleY).toEqual(0);
		});
	});

	test("chipMapInfo idw.chipPitch.x,yが0以外 integratedMapAreaHeight<integratedMapAreaWidth の場合", async () => {
		idwSelectorSpy.mockResolvedValue(expectIdw);
		widthSpy.mockReturnValue(DEFAULT_WIDTH);
		heightSpy.mockReturnValue(DEFAULT_HEIGHT);

		const { result } = renderHook(() => useChipMapInfo(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.chipMapInfo.pixelSizeX).toEqual(expectPixelSizeX);
			expect(result.current.chipMapInfo.pixelSizeY).toEqual(expectPixelSizeY);
			expect(result.current.chipMapInfo.chipArrayCountX).toEqual(
				expectIdw.chipArray.x,
			);
			expect(result.current.chipMapInfo.chipArrayCountY).toEqual(
				expectIdw.chipArray.y,
			);
			expect(result.current.chipMapInfo.chipExist).toEqual(expectIdw.chipExist);
			expect(result.current.chipMapInfo.scaleX).toEqual(
				expectPixelSizeX / expectIdw.chipPitch.x,
			);
			expect(result.current.chipMapInfo.scaleY).toEqual(
				expectPixelSizeY / expectIdw.chipPitch.y,
			);
		});
	});
	test("chipMapInfo idw.chipPitch.x,yが0以外  integratedMapAreaHeight>integratedMapAreaWidth の場合", async () => {
		idwSelectorSpy.mockResolvedValue(expectIdw);
		const width = 1000;
		const height = 1200;
		widthSpy.mockReturnValue(width);
		heightSpy.mockReturnValue(height);
		const { result } = renderHook(() => useChipMapInfo(), {
			wrapper,
		});

		const expectPixelSizeX = Math.floor(
			(width - PADDING) / expectIdw.chipArray.x,
		);
		const expectPixelSizeY = Math.floor(
			(width - PADDING) / expectIdw.chipArray.y,
		);
		await waitFor(() => {
			expect(result.current.chipMapInfo.pixelSizeX).toEqual(expectPixelSizeX);
			expect(result.current.chipMapInfo.pixelSizeY).toEqual(expectPixelSizeY);
			expect(result.current.chipMapInfo.chipArrayCountX).toEqual(
				expectIdw.chipArray.x,
			);
			expect(result.current.chipMapInfo.chipArrayCountY).toEqual(
				expectIdw.chipArray.y,
			);
			expect(result.current.chipMapInfo.chipExist).toEqual(expectIdw.chipExist);
			expect(result.current.chipMapInfo.scaleX).toEqual(
				expectPixelSizeX / expectIdw.chipPitch.x,
			);
			expect(result.current.chipMapInfo.scaleY).toEqual(
				expectPixelSizeY / expectIdw.chipPitch.y,
			);
		});
	});
});
