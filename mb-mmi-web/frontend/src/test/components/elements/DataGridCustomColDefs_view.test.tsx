import type {
	GridRenderEditCellParams,
	GridValueFormatterParams,
} from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
	IntNumInput,
	formatIntNumber,
	formatSingleSelect,
} from "~/components/elements/DataGridCustomColDefs";
import * as NumberInput from "~/components/elements/NumberInput";

describe("formatIntNumber 確認", () => {
	test("undefinedの場合は空文字", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: undefined,
			api: expect.anything(),
		};
		const min = 0;
		const max = 10;
		const actual = formatIntNumber(params, min, max);
		expect(actual).toBe("");
	});

	test("数値以外の場合は最小値", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: "abc",
			api: expect.anything(),
		};
		const min = 0;
		const max = 10;
		const actual = formatIntNumber(params, min, max);
		expect(actual).toBe(`${min}`);
	});

	test("範囲内の整数値の場合は指定数値の桁区切り文字列", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: 123456,
			api: expect.anything(),
		};
		const min = 0;
		const actual = formatIntNumber(params, min);
		expect(actual).toBe("123,456");
	});

	test("範囲内の小数値の場合は指定数値の桁区切り文字列", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: 1500.123,
			api: expect.anything(),
		};
		const min = 0;
		const actual = formatIntNumber(params, min);
		expect(actual).toBe("1,500");
	});

	test("最小値未満の数値の場合は最小値の桁区切り文字列", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: -10,
			api: expect.anything(),
		};
		const min = 1000;
		const actual = formatIntNumber(params, min);
		expect(actual).toBe("1,000");
	});

	test("最大値より大きい数値の場合は最大値の桁区切り文字列", () => {
		const params: GridValueFormatterParams = {
			field: "test",
			value: 10000,
			api: expect.anything(),
		};
		const max = 1500;
		const actual = formatIntNumber(params, undefined, max);
		expect(actual).toBe("1,500");
	});
});

describe("formatSingleSelect 確認", () => {
	test("リストに含まれる場合は指定値", () => {
		const valueOptions = ["test1", "test2", "test3"];
		const params: GridValueFormatterParams = {
			field: "test",
			value: valueOptions[1],
			api: expect.anything(),
		};
		const actual = formatSingleSelect(params, valueOptions);
		expect(actual).toBe(valueOptions[1]);
	});

	test("リストに含まれない場合は先頭の値", () => {
		const valueOptions = ["test1", "test2", "test3"];
		const params: GridValueFormatterParams = {
			field: "test",
			value: `${valueOptions[1]}NG`,
			api: expect.anything(),
		};
		const actual = formatSingleSelect(params, valueOptions);
		expect(actual).toBe(valueOptions[0]);
	});

	test("undefinedの場合は先頭の値", () => {
		const valueOptions = ["test1", "test2", "test3"];
		const params: GridValueFormatterParams = {
			field: "test",
			value: undefined,
			api: expect.anything(),
		};
		const actual = formatSingleSelect(params, valueOptions);
		expect(actual).toBe(valueOptions[0]);
	});
});

describe("formatSingleSelect 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	const NumberInputSpy = vi.spyOn(NumberInput, "NumberInput");
	NumberInputSpy.mockReturnValue(<div>NumberInput</div>);

	const setEditCellValue = vi.fn();

	test("min,max未指定", () => {
		const value = 10;
		const params: GridRenderEditCellParams = {
			api: { ...expect.anything(), setEditCellValue },
			id: "1",
			field: "test",
			row: undefined,
			rowNode: expect.anything(),
			colDef: expect.anything(),
			cellMode: "view",
			hasFocus: false,
			tabIndex: 0,
			value,
		};
		render(IntNumInput(params));

		expect(screen.queryByText("NumberInput")).not.toBeNull();

		const numberInput = NumberInputSpy.mock.calls[0][0];

		expect(numberInput.num).toEqual(value);
		expect(numberInput.step).toEqual(1);
		expect(numberInput.min).toEqual(0);
		expect(numberInput.max).toEqual(2147483647);

		// setterの確認
		const newVal = 5;
		numberInput.setNum(newVal);
		expect(setEditCellValue).toBeCalledWith({
			id: params.id,
			field: params.field,
			value: newVal,
		});
	});

	test("min,max指定", () => {
		const value = 10;
		const min = 0;
		const max = 100;
		const params: GridRenderEditCellParams = {
			api: { ...expect.anything(), setEditCellValue },
			id: "1",
			field: "test",
			row: undefined,
			rowNode: expect.anything(),
			colDef: expect.anything(),
			cellMode: "view",
			hasFocus: false,
			tabIndex: 0,
			value,
		};
		render(IntNumInput(params, min, max));

		expect(screen.queryByText("NumberInput")).not.toBeNull();

		const numberInput = NumberInputSpy.mock.calls[0][0];

		expect(numberInput.num).toEqual(value);
		expect(numberInput.step).toEqual(1);
		expect(numberInput.min).toEqual(min);
		expect(numberInput.max).toEqual(max);

		// setterの確認
		const newVal = 5;
		numberInput.setNum(newVal);
		expect(setEditCellValue).toBeCalledWith({
			id: params.id,
			field: params.field,
			value: newVal,
		});
	});
});
