import { atom } from "jotai";

import type {
	ValueRangeFilterItemModel,
	ValueRangeFilterListModel,
} from "../types/analysisViewerHistogram";
import type { DefectHistogramField } from "../types/registry";

let nextRowId = 0;
const INITIAL_HISTOGRAM_FIELDS: readonly DefectHistogramField[] = [
	"abnormality",
	"width",
	"height",
	"gray",
	"grayDiff",
	"area",
];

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
	INITIAL_HISTOGRAM_FIELDS.map((field) => ({
		...createUnconfiguredHistogramRow(),
		field,
		status: "loading",
	}));

export const createAnalysisViewerHistogramListAtom = () =>
	atom<ValueRangeFilterListModel>({
		rows: createInitialHistogramRows(),
		resultName: "",
		snapshot: null,
		snapshotStatus: "idle",
		snapshotError: null,
		conditionVersion: 0,
	});
