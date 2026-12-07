import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import {
	type UseValueRangeFilterListOptions,
	useValueRangeFilterList,
} from "~/features/defect-histogram/hooks/useValueRangeFilterList";
import { AnalysisViewerHistogramFeatureProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramFeatureProvider";
import type { AnalysisViewerHistogramProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramProvider";
import type {
	DefectHistogramResult,
	SnapshotReference,
} from "~/features/defect-histogram/types/analysisViewerHistogram";

const snapshot: SnapshotReference = {
	snapshotSetId: "set-1",
	snapshotId: "snapshot-1",
};
const histogram: DefectHistogramResult = {
	dataMin: 1,
	dataMax: 10,
	edges: [1, 5, 10],
	counts: [2, 3],
	categories: [],
	matchedCount: 5,
	numericValueCount: 5,
};

const createProvider = (): AnalysisViewerHistogramProvider => ({
	getHistogram: vi.fn(async () => histogram),
	prepareSnapshot: vi.fn(),
	getSnapshotProgress: vi.fn(),
	getSnapshotForJob: vi.fn(),
	cancelSnapshot: vi.fn(),
});

const options: UseValueRangeFilterListOptions = {
	resultName: "result",
	snapshot,
	snapshotStatus: "ready" as const,
	snapshotError: null,
	filterConditions: [],
	categoryConditions: null,
	conditionVersion: 0,
};

const renderListHook = (
	provider: AnalysisViewerHistogramProvider,
	initialOptions = options,
) =>
	renderHook((hookOptions) => useValueRangeFilterList(hookOptions), {
		initialProps: initialOptions,
		wrapper: ({ children }: { children: ReactNode }) => (
			<AnalysisViewerHistogramFeatureProvider provider={provider}>
				{children}
			</AnalysisViewerHistogramFeatureProvider>
		),
	});

describe("useValueRangeFilterList", () => {
	it("creates the six selected initial fields and keeps list stores isolated", () => {
		const first = renderListHook(createProvider());
		const second = renderListHook(createProvider());

		expect(first.result.current.model.rows).toHaveLength(6);
		expect(first.result.current.model.rows.map((row) => row.field)).toEqual([
			"abnormality",
			"width",
			"height",
			"gray",
			"grayDiff",
			"area",
		]);
		expect(second.result.current.model.rows).toHaveLength(6);
		act(() => first.result.current.actions.clearRows());

		expect(first.result.current.model.rows).toHaveLength(0);
		expect(second.result.current.model.rows).toHaveLength(6);
	});

	it("waits for snapshot readiness, then queries initial fields in order without full-range conditions", async () => {
		const provider = createProvider();
		const { result, rerender } = renderListHook(provider, {
			...options,
			snapshot: null,
			snapshotStatus: "preparing",
		});
		expect(result.current.model.rows.map((row) => row.status)).toEqual(
			Array(6).fill("loading"),
		);
		expect(provider.getHistogram).not.toHaveBeenCalled();

		rerender(options);
		await waitFor(() => {
			expect(provider.getHistogram).toHaveBeenCalledTimes(6);
			expect(
				result.current.model.rows.every((row) => row.status === "ready"),
			).toBe(true);
		});
		expect(
			vi.mocked(provider.getHistogram).mock.calls.map(([query]) => query.field),
		).toEqual(["abnormality", "width", "height", "gray", "grayDiff", "area"]);
		expect(
			vi
				.mocked(provider.getHistogram)
				.mock.calls.map(([query]) => query.conditions.sliderConditions),
		).toEqual(Array.from({ length: 6 }, () => []));
		expect(result.current.model.rows.map((row) => row.selectedRange)).toEqual(
			Array.from({ length: 6 }, () => ({ lower: 1, upper: 10 })),
		);
		expect(result.current.model.rows.map((row) => row.sliderCondition)).toEqual(
			Array(6).fill(null),
		);

		const firstRow = result.current.model.rows[0];
		if (firstRow == null) throw new Error("Initial histogram row is missing.");
		act(() =>
			result.current.actions.setSelectedRange(firstRow.rowId, {
				lower: 3,
				upper: 8,
			}),
		);
		expect(result.current.model.rows[0]?.selectedRange).toEqual({
			lower: 3,
			upper: 8,
		});
		await waitFor(() => {
			const heightQuery = vi
				.mocked(provider.getHistogram)
				.mock.calls.map(([query]) => query)
				.find(
					(query) =>
						query.field === "height" &&
						query.conditions.sliderConditions.length > 0,
				);
			expect(heightQuery?.conditions.sliderConditions).toEqual([
				{ field: "abnormality", lower: 3, upper: 8 },
			]);
		});

		rerender({
			...options,
			snapshot: { snapshotSetId: "set-2", snapshotId: "snapshot-2" },
		});
		await waitFor(() => {
			expect(provider.getHistogram).toHaveBeenCalledTimes(12);
		});
		expect(result.current.model.rows.map((row) => row.field)).toEqual([
			"abnormality",
			"width",
			"height",
			"gray",
			"grayDiff",
			"area",
		]);
		expect(result.current.model.rows.map((row) => row.selectedRange)).toEqual(
			Array.from({ length: 6 }, () => ({ lower: 1, upper: 10 })),
		);
	});

	it("keeps a constant histogram range exact and does not add a slider condition", async () => {
		const provider = createProvider();
		vi.mocked(provider.getHistogram).mockResolvedValue({
			...histogram,
			dataMin: 5,
			dataMax: 5,
		});
		const { result } = renderListHook(provider);

		await waitFor(() => {
			expect(provider.getHistogram).toHaveBeenCalledTimes(6);
			expect(
				result.current.model.rows.every((row) => row.status === "ready"),
			).toBe(true);
		});

		expect(result.current.model.rows[0]?.dataRange).toEqual({
			lower: 5,
			upper: 5,
		});
		expect(result.current.model.rows[0]?.selectedRange).toEqual({
			lower: 5,
			upper: 5,
		});
		expect(result.current.model.rows[0]?.sliderCondition).toBeNull();
		expect(
			vi
				.mocked(provider.getHistogram)
				.mock.calls.every(
					([query]) => query.conditions.sliderConditions.length === 0,
				),
		).toBe(true);
	});
});
