import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useValueRangeFilterList } from "~/features/defect-histogram/hooks/useValueRangeFilterList";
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

const options = {
	resultName: "result",
	snapshot,
	snapshotStatus: "ready" as const,
	snapshotError: null,
	filterConditions: [],
	categoryConditions: null,
	conditionVersion: 0,
};

const renderListHook = (provider: AnalysisViewerHistogramProvider) =>
	renderHook(() => useValueRangeFilterList(options), {
		wrapper: ({ children }: { children: ReactNode }) => (
			<AnalysisViewerHistogramFeatureProvider provider={provider}>
				{children}
			</AnalysisViewerHistogramFeatureProvider>
		),
	});

describe("useValueRangeFilterList", () => {
	it("creates six initial rows and keeps separate list stores isolated", () => {
		const first = renderListHook(createProvider());
		const second = renderListHook(createProvider());

		expect(first.result.current.model.rows).toHaveLength(6);
		expect(second.result.current.model.rows).toHaveLength(6);
		act(() => first.result.current.actions.clearRows());

		expect(first.result.current.model.rows).toHaveLength(0);
		expect(second.result.current.model.rows).toHaveLength(6);
	});

	it("loads the selected field and initializes its range from the histogram", async () => {
		const provider = createProvider();
		const { result } = renderListHook(provider);
		const row = result.current.model.rows[0];
		if (row == null) throw new Error("Initial histogram row is missing.");

		act(() => result.current.actions.selectField(row.rowId, "width"));

		await waitFor(() => {
			const row = result.current.model.rows[0];
			expect(row?.status).toBe("ready");
			expect(row?.dataRange).toEqual({ lower: 1, upper: 10 });
			expect(row?.selectedRange).toEqual({ lower: 1, upper: 10 });
		});
		expect(provider.getHistogram).toHaveBeenCalledOnce();
	});
});
