import type { DefectHistogramField } from "./registry";

export type SnapshotReference = {
	snapshotSetId: string;
	snapshotId: string;
};

export type NumericRange = {
	lower: number;
	upper: number;
};

export type SliderCondition = NumericRange & {
	field: DefectHistogramField;
};

export type ValueRangeFilterItemStatus =
	| "unconfigured"
	| "loading"
	| "ready"
	| "empty"
	| "error";

export type SnapshotPreparationStatus = "idle" | "preparing" | "ready" | "error";

export type DefectHistogramResult = {
	dataMin: number | null;
	dataMax: number | null;
	edges: number[];
	counts: number[];
	categories: { categoryNo: number; counts: number[] }[];
	matchedCount: number;
	numericValueCount: number;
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
	conditionVersion: number;
};

export type DefectHistogramConditionInput<
	TFilterCondition,
	TCategoryCondition,
> = {
	filterConditions: readonly TFilterCondition[];
	categoryConditions: readonly TCategoryCondition[] | null;
	sliderConditions: readonly SliderCondition[];
	conditionVersion: number;
};

export type DefectHistogramQuery<
	TFilterCondition,
	TCategoryCondition,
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
