import { describe, expect, it } from "vitest";

import type {
	SliderCondition,
	ValueRangeFilterItemModel,
} from "../types/analysisViewerHistogram";
import {
	type RecalculationOperation,
	buildDefectHistogramQuery,
	getPriorSliderConditions,
	getRecalculationStartIndex,
} from "./analysisViewerHistogramDomain";

const slider: SliderCondition = {
	field: "width",
	lower: 10,
	upper: 20,
};

const row = (
	overrides: Partial<ValueRangeFilterItemModel> = {},
): ValueRangeFilterItemModel => ({
	rowId: "row",
	field: "width",
	dataRange: { lower: 0, upper: 100 },
	selectedRange: { lower: 10, upper: 20 },
	sliderCondition: slider,
	result: null,
	status: "ready",
	error: null,
	requestGeneration: 0,
	...overrides,
});

describe("Analysis Viewer histogram domain", () => {
	it("returns only valid prior conditions in row order and excludes own, full-range, unconfigured, and empty rows", () => {
		const rows = [
			row({ rowId: "first" }),
			row({
				rowId: "full",
				sliderCondition: { field: "width", lower: 0, upper: 100 },
			}),
			row({ rowId: "unconfigured", status: "unconfigured" }),
			row({ rowId: "empty", status: "empty" }),
			row({ rowId: "error", status: "error" }),
			row({ rowId: "current", sliderCondition: null }),
		];

		expect(getPriorSliderConditions(rows, 5)).toEqual([slider, slider]);
	});

	it("preserves null category conditions as no category filter and does not create queries without a snapshot or field", () => {
		const context = {
			resultName: "result",
			snapshot: { snapshotSetId: "set", snapshotId: "snapshot" },
			filterConditions: [],
			categoryConditions: null,
			conditionVersion: 4,
		};

		expect(buildDefectHistogramQuery(context, row(), [slider])).toEqual({
			resultName: "result",
			snapshot: { snapshotSetId: "set", snapshotId: "snapshot" },
			field: "width",
			conditions: {
				filterConditions: [],
				categoryConditions: null,
				sliderConditions: [slider],
			},
			conditionVersion: 4,
		});
		expect(
			buildDefectHistogramQuery(
				{ ...context, categoryConditions: [] },
				row(),
				[],
			)?.conditions.categoryConditions,
		).toEqual([]);
		expect(
			buildDefectHistogramQuery({ ...context, snapshot: null }, row(), []),
		).toBeNull();
		expect(
			buildDefectHistogramQuery(context, row({ field: null }), []),
		).toBeNull();
	});

	const recalculationCases: Array<
		[RecalculationOperation, number, number | null]
	> = [
		[{ type: "sliderChanged", rowIndex: 1 }, 4, 2],
		[{ type: "fieldChanged", rowIndex: 1 }, 4, 1],
		[{ type: "rowRemoved", rowIndex: 1 }, 4, 1],
		[{ type: "rowRemoved", rowIndex: 3 }, 3, null],
		[{ type: "rowsReordered" }, 4, 0],
		[{ type: "allRangesReset" }, 4, 0],
	];

	it.each(recalculationCases)(
		"returns the right recalculation start index for %o",
		(operation, count, expected) => {
			expect(getRecalculationStartIndex(operation, count)).toBe(expected);
		},
	);

	it("does not schedule recalculation when an operation affects no remaining rows", () => {
		expect(
			getRecalculationStartIndex({ type: "sliderChanged", rowIndex: 1 }, 2),
		).toBeNull();
		expect(getRecalculationStartIndex({ type: "rowsReordered" }, 0)).toBeNull();
	});

	it("rejects invalid row indexes rather than silently ignoring them", () => {
		expect(() => getPriorSliderConditions([row()], -1)).toThrow(RangeError);
		expect(() =>
			getRecalculationStartIndex({ type: "fieldChanged", rowIndex: 1 }, 1),
		).toThrow(RangeError);
	});
});
