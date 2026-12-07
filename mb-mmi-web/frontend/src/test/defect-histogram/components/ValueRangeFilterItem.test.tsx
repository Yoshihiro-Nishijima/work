import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ValueRangeFilterItem } from "~/features/defect-histogram/components/ValueRangeFilterItem";
import type { ValueRangeFilterItemModel } from "~/features/defect-histogram/types/analysisViewerHistogram";

afterEach(cleanup);

const createModel = (
	overrides: Partial<ValueRangeFilterItemModel> = {},
): ValueRangeFilterItemModel => ({
	rowId: "row-1",
	field: "width",
	dataRange: { lower: 1, upper: 3 },
	selectedRange: { lower: 1, upper: 3 },
	sliderCondition: null,
	result: {
		dataMin: 1,
		dataMax: 3,
		edges: [1, 2, 3],
		counts: [2, 1],
		categories: [
			{ categoryNo: 1, counts: [2, 0] },
			{ categoryNo: 2, counts: [0, 1] },
		],
		matchedCount: 3,
		numericValueCount: 3,
	},
	status: "ready",
	error: null,
	requestGeneration: 1,
	...overrides,
});

const renderItem = (
	model: ValueRangeFilterItemModel,
	onRangeChange = vi.fn(),
) => {
	const props = {
		model,
		index: 0,
		rowCount: 1,
		snapshotStatus: "ready" as const,
		disabled: false,
		onFieldChange: vi.fn(),
		onRemove: vi.fn(),
		onRangeChange,
		onMove: vi.fn(),
	};
	return {
		...render(<ValueRangeFilterItem {...props} />),
		props,
	};
};

describe("ValueRangeFilterItem", () => {
	it("shows only the empty message without range controls", () => {
		renderItem(
			createModel({
				dataRange: null,
				selectedRange: null,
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
			}),
		);

		expect(screen.getByText("No matching values.")).toBeTruthy();
		expect(screen.queryByRole("slider")).toBeNull();
		expect(screen.queryByRole("spinbutton")).toBeNull();
		expect(screen.queryByText(/value\(s\)\./)).toBeNull();
		fireEvent.click(
			screen.getByRole("button", { name: "Open width histogram details" }),
		);
		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("No matching values.")).toBeTruthy();
		expect(within(dialog).queryByRole("slider")).toBeNull();
		expect(within(dialog).queryByRole("spinbutton")).toBeNull();
		expect(within(dialog).queryByRole("table")).toBeNull();
	});

	it("reuses the row result in the dialog and synchronizes edited bounds with the row", () => {
		vi.stubGlobal(
			"matchMedia",
			vi.fn(() => ({
				matches: false,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
		const onRangeChange = vi.fn();
		const { container, rerender, props } = renderItem(
			createModel(),
			onRangeChange,
		);
		fireEvent.click(
			screen.getByRole("button", { name: "Open width histogram details" }),
		);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("Histogram details: width")).toBeTruthy();
		expect(within(dialog).getByText("1 nm ～ 2 nm")).toBeTruthy();
		expect(within(dialog).getByText("Total")).toBeTruthy();
		expect(within(dialog).getByText("CAT1")).toBeTruthy();
		expect(within(dialog).getByText("2 (100.0%)")).toBeTruthy();
		expect(within(dialog).getByText("CAT2")).toBeTruthy();
		expect(within(dialog).getByText("1 (100.0%)")).toBeTruthy();

		const lowerInputs = within(dialog).getAllByRole("spinbutton", {
			name: "Lower",
		});
		const lowerInput = lowerInputs[0];
		if (lowerInput == null) throw new Error("Dialog lower input is missing.");
		fireEvent.change(lowerInput, { target: { value: "1.5" } });
		fireEvent.blur(lowerInput);
		expect(onRangeChange).toHaveBeenCalledWith({ lower: 1.5, upper: 3 });
		expect(within(dialog).getAllByText("nm")).toHaveLength(2);

		rerender(
			<ValueRangeFilterItem
				{...props}
				model={createModel({ selectedRange: { lower: 1.5, upper: 3 } })}
			/>,
		);
		const dialogLowerInput = within(dialog).getByRole("spinbutton", {
			name: "Lower",
		});
		const rowLowerInput = within(container).getByRole("spinbutton", {
			name: "Lower",
			hidden: true,
		});
		expect((rowLowerInput as HTMLInputElement).value).toBe("1.5");
		expect((dialogLowerInput as HTMLInputElement).value).toBe("1.5");
	});

	it("switches displayed units with the field without changing the range values", () => {
		const onRangeChange = vi.fn();
		const { rerender, props } = renderItem(createModel(), onRangeChange);
		expect(screen.getAllByText("nm")).toHaveLength(2);

		const areaModel = createModel({
			field: "area",
			selectedRange: { lower: 1, upper: 3 },
		});
		rerender(<ValueRangeFilterItem {...props} model={areaModel} />);
		expect(screen.queryByText("nm")).toBeNull();
		expect(screen.getAllByText("px²")).toHaveLength(2);

		fireEvent.change(screen.getByRole("spinbutton", { name: "Lower" }), {
			target: { value: "1.5" },
		});
		fireEvent.blur(screen.getByRole("spinbutton", { name: "Lower" }));
		expect(onRangeChange).toHaveBeenCalledWith({ lower: 1.5, upper: 3 });
	});

	it("shows the row error in the detail dialog without enabling its range editor", () => {
		renderItem(
			createModel({
				status: "error",
				error: "Histogram unavailable.",
			}),
		);
		fireEvent.click(
			screen.getByRole("button", { name: "Open width histogram details" }),
		);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("Histogram unavailable.")).toBeTruthy();
		expect(within(dialog).queryByRole("spinbutton")).toBeNull();
		expect(within(dialog).queryByRole("table")).toBeNull();
	});

	it("shows the row loading state in the detail dialog without chart or range controls", () => {
		renderItem(
			createModel({
				dataRange: null,
				selectedRange: null,
				result: null,
				status: "loading",
			}),
		);
		fireEvent.click(
			screen.getByRole("button", { name: "Open width histogram details" }),
		);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText("Loading histogram...")).toBeTruthy();
		expect(within(dialog).queryByRole("slider")).toBeNull();
		expect(within(dialog).queryByRole("table")).toBeNull();
	});
});
