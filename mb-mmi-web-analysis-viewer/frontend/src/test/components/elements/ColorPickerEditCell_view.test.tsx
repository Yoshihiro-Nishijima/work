import type {
	GridRenderEditCellParams,
	GridTreeNodeWithRender,
} from "@mui/x-data-grid-pro";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ColorPickerEditCell } from "~/components/elements/ColorPickerEditCell";

describe("ColorPickerEditCell 確認", () => {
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
		value: "#000000",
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

	test("色指定", () => {
		const Component = ColorPickerEditCell();
		render(<Component {...params} />);

		const input = screen.getByDisplayValue(params.value);
		fireEvent.change(input, { target: { value: "#1212ff" } });

		expect(mockSetEditCellValue).toHaveBeenCalledWith(
			{ id: 1, field: "test", value: "#1212ff" },
			expect.any(Object),
		);
	});
});
