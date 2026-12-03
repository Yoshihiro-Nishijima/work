import { Point } from "pixi.js";
import { describe, expect, test } from "vitest";

import type { SFovThumbnailDrawInfo } from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import { useAdjacentSFovThumbnailDrawInfoList } from "~/features/training-mode/hooks/useAdjacentSFovThumbnailDrawInfoList";

const sFovThumbnailDrawInfoList: SFovThumbnailDrawInfo[] = [
	{
		imageid: 1,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 1,
		mfovImagePoints: new Point(10000, 10000),
		imageUrl: "http://imageurl01",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 2,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 2,
		mfovImagePoints: new Point(9900, 10000),
		imageUrl: "http://imageurl02",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 3,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 3,
		mfovImagePoints: new Point(9950, 10100),
		imageUrl: "http://imageurl03",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 4,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 4,
		mfovImagePoints: new Point(10050, 10100),
		imageUrl: "http://imageurl04",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 5,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 5,
		mfovImagePoints: new Point(10100, 10000),
		imageUrl: "http://imageurl05",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 6,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 6,
		mfovImagePoints: new Point(10050, 9900),
		imageUrl: "http://imageurl06",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 7,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 7,
		mfovImagePoints: new Point(9950, 9900),
		imageUrl: "http://imageurl07",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 8,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 8,
		mfovImagePoints: new Point(9800, 10000),
		imageUrl: "http://imageurl08",
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
];

describe("useAdjacentSFovThumbnailDrawInfoList", () => {
	test.each([
		[
			"1選択範囲 1サムネイル",
			{
				clickedSFov: sFovThumbnailDrawInfoList[0],
				selectedSFovList: [sFovThumbnailDrawInfoList[0]],
				expectSFovList: [sFovThumbnailDrawInfoList[0]],
			},
		],
		[
			"1選択範囲 複数サムネイル",
			{
				clickedSFov: sFovThumbnailDrawInfoList[0],
				selectedSFovList: sFovThumbnailDrawInfoList,
				expectSFovList: sFovThumbnailDrawInfoList,
			},
		],
		[
			"複数選択範囲 複数サムネイル",
			{
				clickedSFov: sFovThumbnailDrawInfoList[1],
				selectedSFovList: [
					sFovThumbnailDrawInfoList[1],
					sFovThumbnailDrawInfoList[2],
					sFovThumbnailDrawInfoList[4],
					sFovThumbnailDrawInfoList[5],
				],
				expectSFovList: [
					sFovThumbnailDrawInfoList[1],
					sFovThumbnailDrawInfoList[2],
				],
			},
		],
		[
			"未選択のサムネイルを指定",
			{
				clickedSFov: sFovThumbnailDrawInfoList[7],
				selectedSFovList: sFovThumbnailDrawInfoList.slice(0, 6),
				expectSFovList: [],
			},
		],
	])("getAdjacentSFovThumbnailDrawInfoList %s", (_desc, testData) => {
		const { getAdjacentSFovThumbnailDrawInfoList } =
			useAdjacentSFovThumbnailDrawInfoList();
		const result = getAdjacentSFovThumbnailDrawInfoList(
			testData.clickedSFov,
			testData.selectedSFovList,
		);
		expect(result.sort((a, b) => a.imageid - b.imageid)).toStrictEqual(
			testData.expectSFovList,
		);
	});
});
