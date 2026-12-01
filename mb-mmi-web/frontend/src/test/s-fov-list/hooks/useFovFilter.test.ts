import {
	type GridColDef,
	type GridFilterModel,
	GridLogicOperator,
} from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { useFovFilter } from "~/features/s-fov-list/hooks/useFovFilter";

const testColumns: GridColDef[] = [
	{
		field: "imageid",
		headerName: "Image No",
		type: "number",
		width: 70,
		hideable: false,
	},
	{ field: "defectNum", headerName: "Defect Num", type: "number", width: 80 },
	{ field: "seqno", headerName: "Sequence", type: "number", width: 80 },
	{ field: "areano", headerName: "Area", type: "number", width: 60 },
	{ field: "mfovno", headerName: "mFOV No", type: "number", width: 60 },
	{ field: "sfovno", headerName: "sFOV No", type: "number", width: 60 },
	{ field: "indexX", headerName: "Chip X", type: "number", width: 70 },
	{ field: "indexY", headerName: "Chip Y", type: "number", width: 50 },
	{ field: "coordX", headerName: "Coord X", type: "number", width: 100 },
	{ field: "coordY", headerName: "Coord Y", type: "number", width: 100 },
];

const defaultFilterItem: GridFilterModel = {
	items: [],
	logicOperator: GridLogicOperator.And,
};

const testResulFilterModelNoneValue: GridFilterModel = {
	items: [],
	logicOperator: GridLogicOperator.And,
};

const testResulFilterOperatorIsEmpty: GridFilterModel = {
	items: [{ field: "mfovno", operator: "isEmpty" }],
	logicOperator: GridLogicOperator.And,
};

const testResulFilterOperatorIsNotEmpty: GridFilterModel = {
	items: [{ field: "mfovno", operator: "isNotEmpty" }],
	logicOperator: GridLogicOperator.And,
};

const testResultFilter1: GridFilterModel = {
	items: [{ field: "mfovno", operator: "=", value: "1" }],
	logicOperator: GridLogicOperator.And,
};

const testResultFilter2: GridFilterModel = {
	items: [
		{ field: "mfovno", operator: "=", value: "1" },
		{ field: "sfovno", operator: "=", value: "1" },
	],
	logicOperator: GridLogicOperator.And,
};
const testResultFilter3: GridFilterModel = {
	items: [
		{ field: "mfovno", operator: "=", value: "1" },
		{ field: "sfovno", operator: "=", value: "1" },
	],
	logicOperator: GridLogicOperator.Or,
};

const testFilterModelNoneValue: GridFilterModel = {
	items: [{ field: "mfovno", operator: "=" }],
	logicOperator: GridLogicOperator.And,
};

const testFilterOperatorIsEmpty: GridFilterModel = {
	items: [{ field: "mfovno", operator: "isEmpty" }],
	logicOperator: GridLogicOperator.And,
};

const testFilterOperatorIsNotEmpty: GridFilterModel = {
	items: [{ field: "mfovno", operator: "isNotEmpty" }],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel1: GridFilterModel = {
	items: [{ field: "mfovno", operator: "=", value: "1" }],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel2: GridFilterModel = {
	items: [
		{ field: "mfovno", operator: "=", value: "1" },
		{ field: "sfovno", operator: "=", value: "1" },
	],
	logicOperator: GridLogicOperator.And,
};

const testFilterModel3: GridFilterModel = {
	items: [
		{ field: "mfovno", operator: "=", value: "1" },
		{ field: "sfovno", operator: "=", value: "1" },
	],
	logicOperator: GridLogicOperator.Or,
};

describe("useFovFilterの確認", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値確認", () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});

		expect(result.current.filter).toStrictEqual(defaultFilterItem);
		expect(result.current.filterManagement).toStrictEqual(defaultFilterItem);
		expect(result.current.filterColumns).toStrictEqual([]);
	});

	test("initFilterData 実行確認", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});
		act(() => {
			result.current.initFilterData(testColumns);
		});
		expect(result.current.filterColumns).toStrictEqual(testColumns);
		expect(result.current.filterManagement).toMatchObject(defaultFilterItem);
	});

	test("setGridFilterData modelのitemがない場合", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(defaultFilterItem, false);
		});
		expect(result.current.filter).toMatchObject(defaultFilterItem);
		expect(result.current.filterManagement).toMatchObject(defaultFilterItem);
	});

	test("setGridFilterData modelのvalueがnull", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});

		act(() => {
			result.current.setGridFilterData(testFilterModelNoneValue, true);
		});
		expect(result.current.filter).toMatchObject(testResulFilterModelNoneValue);
		expect(result.current.filterManagement).toMatchObject(
			testFilterModelNoneValue,
		);
	});

	test("setGridFilterData modelのvalueがnull以外かつoperatoがisEmptyの場合", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});

		act(() => {
			result.current.setGridFilterData(testFilterOperatorIsEmpty, false);
		});
		expect(result.current.filter).toMatchObject(testResulFilterOperatorIsEmpty);
		expect(result.current.filterManagement).toMatchObject(
			testFilterOperatorIsEmpty,
		);
	});

	test("setGridFilterData modelのvalueがnull以外かつoperatorがisNotEmptyの場合", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});

		act(() => {
			result.current.setGridFilterData(testFilterOperatorIsNotEmpty, false);
		});
		expect(result.current.filter).toMatchObject(
			testResulFilterOperatorIsNotEmpty,
		);
		expect(result.current.filterManagement).toMatchObject(
			testFilterOperatorIsNotEmpty,
		);
	});

	test("setGridFilterData 単一条件", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel1, false);
		});
		expect(result.current.filter).toMatchObject(testResultFilter1);
	});

	test("setGridFilterData 複合条件1", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel2, false);
		});
		expect(result.current.filter).toMatchObject(testResultFilter2);
	});

	test("setGridFilterData 複合条件2", async () => {
		const { result } = renderHook(() => useFovFilter(), {
			wrapper,
		});
		act(() => {
			result.current.setGridFilterData(testFilterModel3, false);
		});
		expect(result.current.filter).toMatchObject(testResultFilter3);
	});
});
