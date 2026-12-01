import {
	GridLogicOperator,
	type GridFilterModel,
} from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore, useAtomValue } from "jotai";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import * as getDefect from "~/features/defect-list/api/getDefect";
import { DefectViewColumns } from "~/features/defect-list/components/DefectViewColumns";
import {
	convertDefectFilter,
	categoryDefectClassAtom,
	filterAtom,
	filterQuerySelector,
	mapChipFilterAtom,
	useDefect,
	useGetDefect,
	useSetCategoryDefectClass,
	useSetMapChipFilter,
} from "~/features/defect-list/hooks/useDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import type { Sort } from "~/features/job-manager-info/types";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as pagingQueryParam from "~/features/misc/types/pagingQueryParam";

const getDefectSpy = vi.spyOn(getDefect, "getDefect");
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const dummyDefectList = {
	total: 1,
	defects: [
		{
			defectId: 1,
			topLeftX: 1,
			topLeftY: 1,
			bottomRightX: 1,
			bottomRightY: 1,
			abnormality: 8.174,
			gray: 205,
			grayDiff: 67,
			width: 46,
			height: 160,
			layers: [1, 2],
			caughtBy: 1,
		},
	] as DefectRecord[],
};

describe("useGetDefect", () => {
	beforeEach(() => {
		getDefectSpy.mockResolvedValue(dummyDefectList);
		useResultNameSpy.mockReturnValue({
			resultName: "name",
			toolData: "data",
			setResultName: vi.fn(),
		});
	});
	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("getDefectById(defectListなし)", async () => {
		const { result } = renderHook(
			() => {
				const { getDefectById } = useGetDefect();
				return { getDefectById };
			},
			{
				wrapper: Provider,
			},
		);
		await waitFor(() => {
			expect(result.current.getDefectById(1)).toBeUndefined();
		});
	});
	test("getDefectById(該当なし)", async () => {
		const { result, rerender } = renderHook(
			() => {
				const { getDefectById } = useGetDefect();
				const { setDefect } = useDefect();
				return { getDefectById, setDefect };
			},
			{
				wrapper: Provider,
			},
		);
		rerender();
		await waitFor(() => {
			result.current.setDefect();
		});
		await waitFor(() => {
			expect(result.current.getDefectById(99)).toBeUndefined();
		});
	});
	test("getDefectById(該当あり)", async () => {
		const { result, rerender } = renderHook(
			() => {
				const { getDefectById } = useGetDefect();
				const { setDefect } = useDefect();
				return { getDefectById, setDefect };
			},
			{
				wrapper: Provider,
			},
		);
		rerender();
		await waitFor(() => {
			result.current.setDefect();
		});
		await waitFor(() => {
			expect(result.current.getDefectById(1)).not.toBeUndefined();
			expect(result.current.getDefectById(1)).toStrictEqual(
				dummyDefectList.defects[0],
			);
		});
	});
	test("mFOV条件変更でページを先頭へ戻し、同じ条件は更新しない", () => {
		const { result } = renderHook(
			() => {
				const defect = useDefect();
				return {
					...defect,
					mapChipFilter: useAtomValue(mapChipFilterAtom),
					setMapChipFilter: useSetMapChipFilter(),
				};
			},
			{ wrapper: Provider },
		);

		act(() => result.current.setMapChipFilter({ chipX: 2, chipY: -1 }));
		act(() => result.current.setPagination({ pageSize: 50, page: 3 }));
		act(() =>
			result.current.setMapChipFilter({
				chipX: 2,
				chipY: -1,
				mFOVno: 7,
				sFOVno: 11,
			}),
		);

		expect(result.current.mapChipFilter).toEqual({
			chipX: 2,
			chipY: -1,
			mFOVno: 7,
			sFOVno: 11,
		});
		expect(result.current.pagination.page).toBe(0);
		expect(result.current.pagination.pageSize).toBe(50);

		act(() => result.current.setPagination({ pageSize: 50, page: 3 }));
		const setDefectBeforeSameCondition = result.current.setDefect;
		act(() =>
			result.current.setMapChipFilter({
				chipX: 2,
				chipY: -1,
				mFOVno: 7,
				sFOVno: 11,
			}),
		);

		expect(result.current.pagination.page).toBe(3);
		expect(result.current.pagination.pageSize).toBe(50);
		expect(result.current.setDefect).toBe(setDefectBeforeSameCondition);
	});
	test("Chip条件を選び直すとmFOV条件が解除される", () => {
		const { result } = renderHook(
			() => {
				const defect = useDefect();
				return {
					...defect,
					mapChipFilter: useAtomValue(mapChipFilterAtom),
					setMapChipFilter: useSetMapChipFilter(),
				};
			},
			{ wrapper: Provider },
		);

		act(() => result.current.setMapChipFilter({ chipX: 2, chipY: -1, mFOVno: 7 }));
		act(() => result.current.setMapChipFilter({ chipX: 2, chipY: -1 }));

		expect(result.current.mapChipFilter).toEqual({ chipX: 2, chipY: -1 });
	});
	test("Chip条件だけをDefect API queryへ追加する", async () => {
		getDefectSpy.mockClear();
		const { result } = renderHook(
			() => ({
				...useDefect(),
				setMapChipFilter: useSetMapChipFilter(),
			}),
			{ wrapper: Provider },
		);

		act(() => result.current.setMapChipFilter({ chipX: 2, chipY: -1 }));
		act(() => result.current.setDefect());

		await waitFor(() => expect(getDefectSpy).toHaveBeenCalledTimes(1));
		const query = getDefectSpy.mock.calls[0][1];
		const filter = JSON.parse(new URLSearchParams(query).get("filter") ?? "null");

		expect(filter).toEqual({
			items: [
				{ field: "chipX", operator: "=", value: 2 },
				{ field: "chipY", operator: "=", value: -1 },
			],
			logicOperator: "and",
		});
	});
	test("カテゴリ条件をANDで追加し、変更・解除時にページを先頭へ戻す", async () => {
		getDefectSpy.mockClear();
		const { result } = renderHook(
			() => {
				const defectClass = useAtomValue(categoryDefectClassAtom);
				return {
					...useDefect({ defectClass }),
					setCategoryDefectClass: useSetCategoryDefectClass(),
				};
			},
			{ wrapper: Provider },
		);

		act(() => result.current.setFilter({
			items: [{ field: "defectId", operator: "is", value: 12 }],
			logicOperator: GridLogicOperator.Or,
		}));
		act(() => result.current.setPagination({ pageSize: 50, page: 3 }));
		act(() => result.current.setCategoryDefectClass(4));

		expect(result.current.pagination).toEqual({ pageSize: 50, page: 0 });
		act(() => result.current.setDefect());

		await waitFor(() => expect(getDefectSpy).toHaveBeenCalledTimes(1));
		const query = getDefectSpy.mock.calls[0][1];
		const filter = JSON.parse(new URLSearchParams(query).get("filter") ?? "null");
		expect(filter).toEqual({
			items: [
				{ field: "defectId", operator: "is", value: 12 },
				{ field: "defectClass", operator: "=", value: 4 },
			],
			logicOperator: "and",
		});

		act(() => result.current.setPagination({ pageSize: 50, page: 3 }));
		act(() => result.current.setCategoryDefectClass(null));
		expect(result.current.pagination).toEqual({ pageSize: 50, page: 0 });
	});
	test("通常filterがORでもChip・mFOV・sFOV Map条件を含むAPI filterはANDになる", async () => {
		getDefectSpy.mockClear();
		const { result } = renderHook(
			() => {
				const defect = useDefect();
				return {
					...defect,
					setMapChipFilter: useSetMapChipFilter(),
				};
			},
			{ wrapper: Provider },
		);

		act(() =>
			result.current.setFilter({
				items: [{ field: "defectId", operator: "is", value: 12 }],
				logicOperator: GridLogicOperator.Or,
			}),
		);
		act(() =>
			result.current.setMapChipFilter({
				chipX: 2,
				chipY: -1,
				mFOVno: 7,
				sFOVno: 11,
			}),
		);
		act(() => result.current.setDefect());

		await waitFor(() => expect(getDefectSpy).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(result.current.total).toBe(dummyDefectList.total));
		const query = getDefectSpy.mock.calls[0][1];
		const filter = JSON.parse(new URLSearchParams(query).get("filter") ?? "null");

		expect(filter).toEqual({
			items: [
				{ field: "defectId", operator: "is", value: 12 },
				{ field: "chipX", operator: "=", value: 2 },
				{ field: "chipY", operator: "=", value: -1 },
				{ field: "mFOVno", operator: "=", value: 7 },
				{ field: "sFOVno", operator: "=", value: 11 },
			],
			logicOperator: "and",
		});
	});
});

describe("convertSortField", () => {
	// 本来private関数なのでユニットテストの対象外だが
	// 処理内容を検証したいので useDefectからコピペして確認する
	const fieldConvertMap: Record<string, string> = {
		className: "defectClass",
	};
	const convertSortField = (sorts: Sort[]): Sort[] => {
		return sorts.map((sort) => ({
			...sort,
			field: fieldConvertMap[sort.field] || sort.field,
		}));
	};

	test("変換Mapに存在しない場合、field名を変換しないこと", async () => {
		const inputSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const expectSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const outputSort = convertSortField(inputSort);
		expect(outputSort).toStrictEqual(expectSort);
	});
	test("変換Mapに存在する場合、field名を変換すること", async () => {
		const inputSort: Sort[] = [{ field: "className", direction: "asc" }];
		const expectSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const outputSort = convertSortField(inputSort);
		expect(outputSort).toStrictEqual(expectSort);
	});
});

describe("convertFilterField", () => {
	// 本来private関数なのでユニットテストの対象外だが
	// 処理内容を検証したいので useDefectからコピペして確認する
	const fieldConvertMap: Record<string, string> = {
		defectClassName: "defectClass",
	};
	const convertFilterField = (
		model?: GridFilterModel,
	): GridFilterModel | undefined => {
		if (model == null) return undefined;
		return {
			...model,
			items: model.items.map((item) => ({
				...item,
				field: fieldConvertMap[item.field] || item.field,
			})),
		};
	};

	test("引数 undefined", async () => {
		const outputModel = convertFilterField(undefined);
		expect(outputModel).toBeUndefined();
	});

	test("変換Mapに存在しない場合、field名を変換しないこと", async () => {
		const inputModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const expectModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const outputModel = convertFilterField(inputModel);
		expect(outputModel).toStrictEqual(expectModel);
	});

	test("変換Mapに存在する場合、field名を変換すること", async () => {
		const inputModel: GridFilterModel = {
			items: [{ field: "defectClassName", value: 0, operator: "is" }],
		};
		const expectModel: GridFilterModel = {
			items: [{ field: "defectClass", value: 0, operator: "is" }],
		};
		const outputModel = convertFilterField(inputModel);
		expect(outputModel).toStrictEqual(expectModel);
	});
});

describe("convertDefectFilter", () => {
	test.each([
		{
			name: "AND",
			logicOperator: GridLogicOperator.And,
			expectedLogicOperator: "and",
		},
		{
			name: "OR",
			logicOperator: GridLogicOperator.Or,
			expectedLogicOperator: "or",
		},
	])("field/valueを変換し、通常FILTERSの$nameを維持すること", ({
		logicOperator,
		expectedLogicOperator,
	}) => {
		const converted = convertDefectFilter({
			items: [
				{ field: "width", operator: ">", value: "50" },
				{ field: "defectClassName", operator: "is", value: 1 },
			],
			logicOperator,
		});

		expect(converted).toEqual({
			items: [
				{ field: "width", operator: ">", value: 50 },
				{ field: "defectClass", operator: "is", value: 1 },
			],
			logicOperator: expectedLogicOperator,
		});
	});

	test("FILTERS未指定または空の場合はundefinedを返すこと", () => {
		expect(convertDefectFilter(undefined)).toBeUndefined();
		expect(convertDefectFilter({ items: [] })).toBeUndefined();
	});
});

describe("filterQuerySelectorの確認", () => {
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("filterAtomがundefinedの場合", () => {
		const store = createStore();
		store.set(filterAtom, undefined);
		store.set(mapChipFilterAtom, { chipX: 2, chipY: -1 });
		expect(store.get(filterQuerySelector)).toBeUndefined();
	});

	test("filterAtom.itemsが0件の場合", () => {
		const store = createStore();
		store.set(filterAtom, { items: [] });
		expect(store.get(filterQuerySelector)).toBeUndefined();
	});

	test("filterAtomに値が指定されている場合", async () => {
		const store = createStore();
		const toPagingQueryParamSpy = vi.spyOn(
			pagingQueryParam,
			"toPagingQueryParam",
		);
		toPagingQueryParamSpy.mockReturnValue("OK");
		const toSQLFilterSpy = vi.spyOn(pagingQueryParam, "toSQLFilter");
		const sqlFilter = {
			items: [
				{
					field: "test",
					operator: "=",
					value: "test",
				},
			],
		};
		toSQLFilterSpy.mockReturnValue(sqlFilter);

		const filter = {
			items: [
				{
					field: "defectClassName",
					operator: "is",
					value: 1,
					id: 9999,
				},
			],
		} as GridFilterModel;
		store.set(filterAtom, filter);

		const filterQuery = store.get(filterQuerySelector);
		// convertFilterField で defectClassName は defectClassに変換される
		const convertedFilter = {
			items: [
				{
					field: "defectClass",
					operator: "is",
					value: 1,
					id: 9999,
				},
			],
		} as GridFilterModel;

		expect(filterQuery).toBe("OK");
		expect(toPagingQueryParamSpy).toBeCalledWith(undefined, [], sqlFilter);

		expect(toSQLFilterSpy.mock.calls[0][0]).toStrictEqual(convertedFilter);
		expect(JSON.stringify(toSQLFilterSpy.mock.calls[0][1])).toStrictEqual(
			JSON.stringify(DefectViewColumns([])),
		);
	});
});
