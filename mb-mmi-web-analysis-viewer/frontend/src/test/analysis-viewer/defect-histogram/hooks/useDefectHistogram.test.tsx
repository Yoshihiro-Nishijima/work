import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";

import { analysisResultNameAtom } from "~/features/analysis-viewer/core/hooks/useResultName";
import { analysisDefectHistogramQueryService } from "~/features/analysis-viewer/defect-histogram/hooks/defectHistogramQueryService";
import { useAnalysisDefectHistogram } from "~/features/analysis-viewer/defect-histogram/hooks/useDefectHistogram";

describe("Analysis Viewer useAnalysisDefectHistogram", () => {
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("Histogramを追加するとフィルター条件付きで取得し、解除すると項目を除去する", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result-1");
		const getHistogram = vi
			.spyOn(analysisDefectHistogramQueryService, "getHistogram")
			.mockResolvedValue({
				dataMin: 10,
				dataMax: 50,
				edges: [10, 30, 50],
				counts: [2, 3],
				categories: [],
				matchedCount: 5,
				numericValueCount: 5,
			});
		const cancelItem = vi.spyOn(
			analysisDefectHistogramQueryService,
			"cancelItem",
		);
		const { result } = renderHook(() => useAnalysisDefectHistogram(), {
			wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
		});
		const filter = { field: "width", operator: ">", value: 30 };

		act(() => result.current.addHistogram("width", filter, "Width"));

		await waitFor(() => {
			expect(result.current.items).toHaveLength(1);
			expect(result.current.items[0]?.status).toBe("success");
		});
		const item = result.current.items[0];
		if (item == null) {
			throw new Error("Histogram item was not created");
		}
		expect(item).toMatchObject({
			field: "width",
			fieldLabel: "Width",
			filter,
		});
		expect(getHistogram).toHaveBeenCalledWith(item.histogramId, "result-1", {
			field: "width",
			filter,
		});

		act(() => result.current.removeHistogram(item.histogramId));

		expect(result.current.items).toHaveLength(0);
		expect(cancelItem).toHaveBeenCalledWith(item.histogramId);
	});
});
