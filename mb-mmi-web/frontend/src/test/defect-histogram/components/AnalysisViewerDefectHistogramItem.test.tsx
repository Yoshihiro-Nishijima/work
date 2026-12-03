import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	AnalysisViewerDefectHistogramItem,
	AnalysisViewerHistogramTooltipContent,
} from "~/features/defect-histogram/components/AnalysisViewerDefectHistogramItem";
import type { DefectHistogramResult } from "~/features/defect-histogram/types/analysisViewerHistogram";

const result: DefectHistogramResult = {
	dataMin: 1,
	dataMax: 3,
	edges: [1, 2, 3],
	counts: [2, 1],
	categories: [],
	matchedCount: 9,
	numericValueCount: 3,
};

afterEach(cleanup);

describe("AnalysisViewerDefectHistogramItem states", () => {
	it("shows loading state without rendering an old result", () => {
		render(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={null}
				status="loading"
				error={null}
				onDetailsOpen={vi.fn()}
			/>,
		);

		expect(screen.getByText("Loading histogram...")).toBeTruthy();
	});

	it("shows empty and error states", () => {
		const { rerender } = render(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={null}
				status="empty"
				error={null}
				onDetailsOpen={vi.fn()}
			/>,
		);
		expect(screen.getByText("No matching values.")).toBeTruthy();

		rerender(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={null}
				status="error"
				error="Histogram unavailable."
				onDetailsOpen={vi.fn()}
			/>,
		);
		expect(screen.getByText("Histogram unavailable.")).toBeTruthy();
	});

	it("shows numericValueCount, hides the chart legend and X axis, and preserves Y ticks", () => {
		vi.stubGlobal(
			"matchMedia",
			vi.fn(() => ({
				matches: false,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
		const { container } = render(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={result}
				status="ready"
				error={null}
				onDetailsOpen={vi.fn()}
			/>,
		);

		expect(screen.getByText("3 value(s).")).toBeTruthy();
		expect(screen.queryByText(/Matched:/)).toBeNull();
		expect(screen.getAllByText("Defects")).toHaveLength(1);
		const xAxisLine = container.querySelector(
			".MuiChartsAxis-directionX .MuiChartsAxis-line",
		);
		if (xAxisLine == null) throw new Error("The X-axis line is missing.");
		expect(getComputedStyle(xAxisLine).display).toBe("none");
		expect(
			container.querySelector(
				".MuiChartsAxis-directionY .MuiChartsAxis-tickLabel",
			),
		).not.toBeNull();
		const xAxisTick = container.querySelector(
			".MuiChartsAxis-directionX .MuiChartsAxis-tick",
		);
		if (xAxisTick == null) throw new Error("The X-axis tick is missing.");
		expect(getComputedStyle(xAxisTick).display).toBe("none");
		const xAxisLabel = container.querySelector(
			".MuiChartsAxis-directionX .MuiChartsAxis-tickLabel",
		);
		if (xAxisLabel == null) throw new Error("The X-axis label is missing.");
		expect(getComputedStyle(xAxisLabel).display).toBe("none");
		expect(container.querySelector(".MuiChartsAxis-label")).toBeNull();
	});

	it("shows bin totals and category percentages while omitting zero-count categories", async () => {
		vi.stubGlobal(
			"matchMedia",
			vi.fn(() => ({
				matches: false,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
		render(
			<AnalysisViewerHistogramTooltipContent
				result={{
					dataMin: 0,
					dataMax: 5,
					edges: [0, 5],
					counts: [1001],
					categories: [
						{ categoryNo: 1, counts: [1000] },
						{ categoryNo: 2, counts: [1] },
						{ categoryNo: 3, counts: [0] },
					],
					matchedCount: 1001,
					numericValueCount: 1001,
				}}
				categories={[
					{ categoryNo: 1, counts: [1000] },
					{ categoryNo: 2, counts: [1] },
					{ categoryNo: 3, counts: [0] },
				]}
				getCategoryLabel={(categoryNo) => `CAT${categoryNo}`}
				index={0}
				step={0.01}
			/>,
		);

		expect(await screen.findByText("0 ～ 5")).toBeTruthy();
		expect(screen.getByText("Total: 1,001")).toBeTruthy();
		expect(screen.getByText("CAT1: 1,000 (99.9%)")).toBeTruthy();
		expect(screen.getByText("CAT2: 1 (<0.1%)")).toBeTruthy();
		expect(screen.queryByText(/CAT3:/)).toBeNull();
	});
});
