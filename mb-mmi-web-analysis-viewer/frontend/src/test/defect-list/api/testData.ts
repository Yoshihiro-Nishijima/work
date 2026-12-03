import { Point } from "pixi.js";
import type { RangedDefectInfo } from "~/features/defect-list/types";

import { PADDING } from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import groupedDefects from "~/mocks/groupedDefects_lv_1.json";

export const MAP_AREA_DEFAULT_HEIGHT = 900;

export const idw = {
	waferSize: 300000000,
	chipArray: {
		x: 15,
		y: 15,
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
	],
	inspectionArea: [
		{
			no: 1,
			coordinate: [3110214, 7646036, 3600000, 7900000],
			pixSize: 2,
			mFOVSize: {
				x: 132080,
				y: 114209,
			},
		},
	],
};

const convertDrawChipIndex = (srcPoint: Point): Point => {
	const xIndex = srcPoint.x - idw.mapOrigin.x;
	const yIndex = idw.chipArray.y - 1 - srcPoint.y - idw.mapOrigin.y;

	return new Point(xIndex, yIndex);
};

const calcDrawChipIndex = (srcPoint: Point, chipSize: number): Point => {
	// IDW座標系をworld座標系に変換
	const worldPoint = new Point(
		(srcPoint.x * (MAP_AREA_DEFAULT_HEIGHT - PADDING)) / idw.chipPitch.x,
		(srcPoint.y * (MAP_AREA_DEFAULT_HEIGHT - PADDING)) / idw.chipPitch.y,
	);
	// world座標系をChip座標に変換
	const drawChipIndex = new Point(
		Math.floor(worldPoint.x / chipSize),
		Math.floor(worldPoint.y / chipSize),
	);
	return new Point(drawChipIndex.x, drawChipIndex.y);
};

export const getResponseData = (
	minX: number,
	minY: number,
	maxX: number,
	maxY: number,
	pixelSize: number,
): RangedDefectInfo[] => {
	const drawChipIndexList = [];
	const start = calcDrawChipIndex(new Point(minX, minY), pixelSize);
	const end = calcDrawChipIndex(new Point(maxX, maxY), pixelSize);
	for (let i = 0; i < idw.chipArray.x; i++) {
		for (let j = 0; j < idw.chipArray.y; j++) {
			if (i >= start.x && i <= end.x) {
				if (j >= start.y && j <= end.y) {
					drawChipIndexList.push(convertDrawChipIndex(new Point(i, j)));
				}
			}
		}
	}
	const groupedDefectsData: RangedDefectInfo[] = [];
	for (const value of drawChipIndexList) {
		groupedDefectsData.push({
			indexX: value.x,
			indexY: value.y,
			defects: groupedDefects[0].defects.map((defect) => ({
				...defect,
				defectClass: 0,
			})),
		});
	}
	return groupedDefectsData;
};
