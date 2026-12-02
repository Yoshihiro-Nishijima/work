import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ValueRangeFilterItem } from "~/features/defect-histogram/components/ValueRangeFilterItem";

afterEach(cleanup);

describe("ValueRangeFilterItem", () => {
	it("shows only the empty message without range controls", () => {
		render(
			<ValueRangeFilterItem
				model={{
					rowId: "row-1",
					field: "width",
					dataRange: { lower: 1, upper: 10 },
					selectedRange: { lower: 1, upper: 10 },
					sliderCondition: null,
					result: {
						dataMin: null,
						dataMax: null,
						edges: [],
						counts: [],
						categories: [],
						matchedCount: 0,
						numericValueCount: 0,
					},
					status: "empty",
					error: null,
					requestGeneration: 1,
				}}
				index={0}
				rowCount={1}
				snapshotStatus="ready"
				disabled={false}
				onFieldChange={vi.fn()}
				onRemove={vi.fn()}
				onRangeChange={vi.fn()}
				onMove={vi.fn()}
			/>,
		);

		expect(screen.getByText("No matching values.")).toBeTruthy();
		expect(screen.queryByRole("slider")).toBeNull();
		expect(screen.queryByRole("spinbutton")).toBeNull();
		expect(screen.queryByText(/value\(s\)\./)).toBeNull();
	});
});
