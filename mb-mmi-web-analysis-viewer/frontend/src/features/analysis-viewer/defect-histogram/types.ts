import type { GridFilterItem } from "@mui/x-data-grid-pro";

import type {
	DefectHistogramField,
	DefectHistogramRangeResponse,
	DefectHistogramResponse,
} from "~/features/defect-histogram/types/index";

export type AnalysisDefectHistogramStatus =
	| "idle"
	| "loading"
	| "success"
	| "error";

export type AnalysisDefectHistogramItemState = {
	histogramId: string;
	field: DefectHistogramField;
	fieldLabel: string;
	filter?: GridFilterItem;
	status: AnalysisDefectHistogramStatus;
	rangeStatus: AnalysisDefectHistogramStatus;
	result: DefectHistogramResponse | null;
	range: [number, number] | null;
	rangeResult: DefectHistogramRangeResponse | null;
	error: string | null;
	rangeError: string | null;
	logYAxis: boolean;
};
