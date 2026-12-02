import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnalysisViewerDefectHistogramItem } from "~/features/defect-histogram/components/AnalysisViewerDefectHistogramItem";

describe("AnalysisViewerDefectHistogramItem states", () => {
	it("shows loading state without rendering an old result", () => {
		render(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={null}
				status="loading"
				error={null}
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
			/>,
		);
		expect(screen.getByText("No data")).toBeTruthy();

		rerender(
			<AnalysisViewerDefectHistogramItem
				field="width"
				result={null}
				status="error"
				error="Histogram unavailable."
			/>,
		);
		expect(screen.getByText("Histogram unavailable.")).toBeTruthy();
	});
});
