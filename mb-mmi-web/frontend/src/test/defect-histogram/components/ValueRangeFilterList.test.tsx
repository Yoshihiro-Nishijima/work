import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ValueRangeFilterList } from "~/features/defect-histogram/components/ValueRangeFilterList";
import { AnalysisViewerHistogramFeatureProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramFeatureProvider";
import type { AnalysisViewerHistogramProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramProvider";

const provider: AnalysisViewerHistogramProvider = {
	getHistogram: vi.fn(),
	prepareSnapshot: vi.fn(),
	getSnapshotProgress: vi.fn(),
	getSnapshotForJob: vi.fn(),
	cancelSnapshot: vi.fn(),
};

const wrapper = ({ children }: { children: ReactNode }) => (
	<AnalysisViewerHistogramFeatureProvider provider={provider}>
		{children}
	</AnalysisViewerHistogramFeatureProvider>
);

const props = {
	resultName: "result",
	snapshot: { snapshotSetId: "set", snapshotId: "snapshot" },
	snapshotStatus: "ready" as const,
	snapshotError: null,
	filterConditions: [],
	categoryConditions: null,
	conditionVersion: 0,
	onSnapshotReload: vi.fn(),
};

afterEach(cleanup);

describe("ValueRangeFilterList", () => {
	it("shows six initial rows and allows adding an unconfigured row", () => {
		render(<ValueRangeFilterList {...props} />, { wrapper });

		expect(screen.getByText("Value Range Filter")).toBeTruthy();
		expect(screen.queryByText(/result/)).toBeNull();
		expect(
			screen.getAllByRole("button", { name: /Histogram field/ }),
		).toHaveLength(6);
		fireEvent.click(screen.getByRole("button", { name: "Add row" }));
		expect(
			screen.getAllByRole("button", { name: /Histogram field/ }),
		).toHaveLength(7);
	});

	it("disables row operations while preparing and retries a snapshot error", () => {
		const { rerender } = render(
			<ValueRangeFilterList
				{...props}
				snapshot={null}
				snapshotStatus="preparing"
			/>,
			{ wrapper },
		);
		expect(screen.getByText("Preparing histogram snapshot...")).toBeTruthy();
		expect(
			screen.getByRole("button", { name: "Add row" }).hasAttribute("disabled"),
		).toBe(true);

		rerender(
			<ValueRangeFilterList
				{...props}
				snapshot={null}
				snapshotStatus="error"
				snapshotError="Snapshot failed."
			/>,
		);
		expect(screen.getByText("Snapshot failed.")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(props.onSnapshotReload).toHaveBeenCalledOnce();
	});
});
