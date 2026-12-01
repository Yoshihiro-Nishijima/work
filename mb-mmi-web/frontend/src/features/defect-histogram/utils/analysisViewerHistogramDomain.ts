import type {
	DefectHistogramQuery,
	NumericRange,
	SliderCondition,
	SnapshotReference,
	ValueRangeFilterItemModel,
} from "../types/analysisViewerHistogram";

type QueryContext<TFilterCondition, TCategoryCondition> = {
	resultName: string;
	snapshot: SnapshotReference | null;
	filterConditions: readonly TFilterCondition[];
	categoryConditions: readonly TCategoryCondition[] | null;
	conditionVersion: number;
};

export type RecalculationOperation =
	| { type: "sliderChanged"; rowIndex: number }
	| { type: "fieldChanged"; rowIndex: number }
	| { type: "rowRemoved"; rowIndex: number }
	| { type: "rowsReordered" }
	| { type: "allRangesReset" };

const isFullRange = (
	condition: SliderCondition,
	dataRange: NumericRange | null,
): boolean =>
	dataRange != null &&
	condition.lower === dataRange.lower &&
	condition.upper === dataRange.upper;

export const getPriorSliderConditions = (
	rows: readonly ValueRangeFilterItemModel[],
	rowIndex: number,
): SliderCondition[] => {
	if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex > rows.length) {
		throw new RangeError("rowIndex must be an integer within the row list.");
	}

	return rows.slice(0, rowIndex).flatMap((row) => {
		const condition = row.sliderCondition;
		if (
			condition == null ||
			row.field == null ||
			row.status === "unconfigured" ||
			row.status === "empty" ||
			isFullRange(condition, row.dataRange)
		) {
			return [];
		}
		return [condition];
	});
};

export const buildDefectHistogramQuery = <
	TFilterCondition,
	TCategoryCondition,
>(
	context: QueryContext<TFilterCondition, TCategoryCondition>,
	row: ValueRangeFilterItemModel,
	priorSliderConditions: readonly SliderCondition[],
): DefectHistogramQuery<TFilterCondition, TCategoryCondition> | null => {
	if (context.snapshot == null || row.field == null) return null;

	return {
		resultName: context.resultName,
		snapshot: context.snapshot,
		field: row.field,
		conditions: {
			filterConditions: context.filterConditions,
			categoryConditions: context.categoryConditions,
			sliderConditions: priorSliderConditions,
		},
		conditionVersion: context.conditionVersion,
	};
};

const validateRowCount = (rowCount: number): void => {
	if (!Number.isInteger(rowCount) || rowCount < 0) {
		throw new RangeError("rowCount must be a non-negative integer.");
	}
};

const validateRowIndex = (rowIndex: number, rowCount: number): void => {
	if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= rowCount) {
		throw new RangeError("rowIndex must refer to an existing row.");
	}
};

export const getRecalculationStartIndex = (
	operation: RecalculationOperation,
	rowCount: number,
): number | null => {
	validateRowCount(rowCount);
	if (rowCount === 0) return null;

	switch (operation.type) {
		case "sliderChanged": {
			validateRowIndex(operation.rowIndex, rowCount);
			const startIndex = operation.rowIndex + 1;
			return startIndex < rowCount ? startIndex : null;
		}
		case "fieldChanged":
			validateRowIndex(operation.rowIndex, rowCount);
			return operation.rowIndex;
		case "rowRemoved":
			if (
				!Number.isInteger(operation.rowIndex) ||
				operation.rowIndex < 0 ||
				operation.rowIndex > rowCount
			) {
				throw new RangeError(
					"rowIndex must refer to a position in the remaining row list.",
				);
			}
			return operation.rowIndex < rowCount ? operation.rowIndex : null;
		case "rowsReordered":
		case "allRangesReset":
			return 0;
	}
};
