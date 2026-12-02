import { atom } from "jotai";

import type {
	ValueRangeFilterItemModel,
	ValueRangeFilterListModel,
} from "../types/analysisViewerHistogram";

let nextRowId = 0;

export const createUnconfiguredHistogramRow =
	(): ValueRangeFilterItemModel => ({
		rowId: `analysis-viewer-histogram-${++nextRowId}`,
		field: null,
		dataRange: null,
		selectedRange: null,
		sliderCondition: null,
		result: null,
		status: "unconfigured",
		error: null,
		requestGeneration: 0,
	});

export const createInitialHistogramRows = (): ValueRangeFilterItemModel[] =>
	Array.from({ length: 6 }, createUnconfiguredHistogramRow);

export const createAnalysisViewerHistogramListAtom = () =>
	atom<ValueRangeFilterListModel>({
		rows: createInitialHistogramRows(),
		resultName: "",
		snapshot: null,
		snapshotStatus: "idle",
		snapshotError: null,
		conditionVersion: 0,
	});
