import type {
	GridRenderEditCellParams,
	GridTreeNodeWithRender,
} from "@mui/x-data-grid-pro";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { FilteredTextEditCell } from "~/components/elements/FilteredTextEditCell";

describe("FilteredTextEditCell 確認", () => {
	afterEach(() => {
		cleanup();
	});

	const mockSetEditCellValue = vi.fn();

	const rowNode: GridTreeNodeWithRender = {
		id: 1,
		depth: 0,
		parent: 0,
		type: "leaf",
		groupingKey: null,
	};

	const colDef = {
		field: "test",
		editable: true,
		headerName: "Test",
		type: "string",
		computedWidth: 10,
		hasBeenResized: undefined,
	};

	const params: GridRenderEditCellParams = {
		id: 1,
		field: "test",
		value: "test",
		error: false,
		api: {
			setEditCellValue: mockSetEditCellValue,
			// biome-ignore lint/suspicious/noExplicitAny: <explanation>
		} as any,
		row: undefined,
		rowNode: rowNode,
		colDef: colDef,
		cellMode: "edit",
		hasFocus: false,
		tabIndex: 0,
	};

	test("許可された文字を反映する", () => {
		const Component = FilteredTextEditCell(/[a-z]/i);
		render(<Component {...params} />);

		const input = screen.getByDisplayValue("test");
		fireEvent.change(input, { target: { value: "abc123XYZ" } });

		expect(mockSetEditCellValue).toHaveBeenCalledWith(
			{ id: 1, field: "test", value: "abcXYZ" },
			expect.any(Object),
		);
	});

	test("最大文字数まで文字列を反映する", () => {
		const Component = FilteredTextEditCell(/[a-z]/i, 5);
		render(<Component {...params} />);

		const input = screen.getByDisplayValue("test");
		fireEvent.change(input, { target: { value: "abc123XYZ" } });

		expect(mockSetEditCellValue).toHaveBeenCalledWith(
			{ id: 1, field: "test", value: "abcXY" },
			expect.any(Object),
		);
	});
});
