import { type GridFilterModel, GridLogicOperator } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import { useDefectFilter } from "~/features/defect-list/hooks/useDefectFilter";

const defaultFilterItem: GridFilterModel = {
	items: [],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel1: GridFilterModel = {
	items: [{ field: "abnormality", operator: ">", value: "6" }],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel2: GridFilterModel = {
	items: [
		{ field: "abnormality", operator: ">", value: "6" },
		{ field: "width", operator: ">=", value: "42" },
	],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel3: GridFilterModel = {
	items: [
		{ field: "abnormality", operator: ">", value: "6" },
		{ field: "width", operator: ">=", value: "42" },
	],
	logicOperator: GridLogicOperator.Or,
};
const testFilterModel4: GridFilterModel = {
	items: [{ field: "abnormality", operator: ">" }],
	logicOperator: GridLogicOperator.And,
};

const setFilter = vi.fn();
const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const useDefectSpyDefault = {
	total: 0,
	defectList: [],
	sort: [],
	filter: undefined,
	pagination: { pageSize: 10000, page: 0 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter,
	setDefect: vi.fn(),
};
useDefectSpy.mockReturnValue(useDefectSpyDefault);

describe("useDefectFilterの確認", () => {
	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("filterManagementの初期値確認", () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});

		expect(result.current.filterManagement).toStrictEqual(defaultFilterItem);
	});
	test("model無し", async () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(defaultFilterItem, true);
		});
		expect(setFilter).toBeCalledWith(defaultFilterItem);
	});
	test("単一条件", async () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel1, false);
		});
		expect(setFilter).toBeCalledWith(testFilterModel1);
	});
	test("複合条件1", async () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel2, false);
		});

		expect(setFilter).toBeCalledWith(testFilterModel2);
	});
	test("複合条件2", async () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel3, false);
		});

		expect(setFilter).toBeCalledWith(testFilterModel3);
	});
	test("setGridFilterData modelのitemがない場合", async () => {
		const { result } = renderHook(() => useDefectFilter(), {
			wrapper,
		});
		setFilter.mockClear();
		act(() => {
			result.current.setGridFilterData(testFilterModel4, true);
		});
		expect(result.current.filterManagement).toMatchObject(testFilterModel4);
		//		expect(setFilter).not.toBeCalled();
	});
});
