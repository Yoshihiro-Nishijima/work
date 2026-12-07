import type { DefectHistogramField } from "./registry";

export type SnapshotReference = {
	snapshotSetId: string;
	snapshotId: string;
};

export type NumericRange = {
	lower: number;
	upper: number;
};

export type HistogramValueUnit = "nm" | "px²" | null;

export type SliderCondition = NumericRange & {
	field: DefectHistogramField;
};

export type ValueRangeFilterItemStatus =
	| "unconfigured"
	| "loading"
	| "ready"
	| "empty"
	| "error";

export type SnapshotPreparationStatus =
	| "idle"
	| "preparing"
	| "ready"
	| "error";

export type DefectHistogramResult = {
	dataMin: number | null;
	dataMax: number | null;
	edges: number[];
	counts: number[];
	categories: { categoryNo: number; counts: number[] }[];
	matchedCount: number;
	numericValueCount: number;
};

export type DefectFilterCondition = {
	field: string;
	operator: string;
	value?: unknown;
};

export type DefectCategoryCondition = {
	areaKey: number;
	category: { kind: "categoryNo"; value: number } | { kind: "undefined" };
};

export type ValueRangeFilterItemModel = {
	rowId: string;
	field: DefectHistogramField | null;
	dataRange: NumericRange | null;
	selectedRange: NumericRange | null;
	sliderCondition: SliderCondition | null;
	result: DefectHistogramResult | null;
	status: ValueRangeFilterItemStatus;
	error: string | null;
	requestGeneration: number;
};

export type ValueRangeFilterListModel = {
	rows: ValueRangeFilterItemModel[];
	resultName: string;
	snapshot: SnapshotReference | null;
	snapshotStatus: SnapshotPreparationStatus;
	snapshotError: string | null;
	conditionVersion: number;
};

export type DefectHistogramConditionInput<
	TFilterCondition = DefectFilterCondition,
	TCategoryCondition = DefectCategoryCondition,
> = {
	filterConditions: readonly TFilterCondition[];
	categoryConditions: readonly TCategoryCondition[] | null;
	sliderConditions: readonly SliderCondition[];
	conditionVersion: number;
};

export type DefectHistogramQuery<
	TFilterCondition = DefectFilterCondition,
	TCategoryCondition = DefectCategoryCondition,
> = {
	resultName: string;
	snapshot: SnapshotReference;
	field: DefectHistogramField;
	conditions: Pick<
		DefectHistogramConditionInput<TFilterCondition, TCategoryCondition>,
		"filterConditions" | "categoryConditions" | "sliderConditions"
	>;
	conditionVersion: number;
};

export type DefectHistogramApiRequest = {
	snapshotSetId: string;
	snapshotId: string;
	field: DefectHistogramField;
	filterConditions: readonly DefectFilterCondition[];
	categoryConditions: readonly DefectCategoryCondition[] | null;
	sliderConditions: readonly SliderCondition[];
};

export type PrepareHistogramSnapshotRequest = {
	resultName: string;
	forceRefresh?: boolean;
};

export type PrepareHistogramSnapshotResponse =
	| { kind: "ready"; snapshot: SnapshotReference }
	| { kind: "creating"; jobId: string };

export type HistogramSnapshotJobProgressResponse = {
	jobId: string;
	status: "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELED";
	stage: "VALIDATION" | "COPYING" | "FINALIZING" | null;
	progress: number | null;
	error: { code: string; message: string } | null;
};

export type GetHistogramSnapshotResponse = {
	snapshot: SnapshotReference;
};
