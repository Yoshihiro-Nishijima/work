import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { useSearchResults } from "~/features/job-manager-info/hooks/useSearchResults";
import type {
	Filter,
	Pagination,
	SearchParam,
	SearchResults,
	Sort,
} from "~/features/job-manager-info/types";

const fetchMock = {
	fetch: async (
		_param: SearchParam,
		_signal: AbortSignal,
	): Promise<SearchResults<string>> =>
		await Promise.resolve({ total: 2, results: ["data1", "data2"] }),
};

const fetchMockError = {
	fetch: async (
		_param: SearchParam,
		_signal: AbortSignal,
	): Promise<SearchResults<string>> => await Promise.reject(new Error("fail")),
};

describe("ジョブ管理情報検索用カスタムフック 確認", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});
	afterEach(() => {
		cleanup();
	});

	const searchResultFetchDataSpy = vi.spyOn(fetchMock, "fetch");

	const searchResultFetchDataSpyError = vi.spyOn(fetchMockError, "fetch");

	test("初期値確認(初期検索条件の検索結果が格納される)", async () => {
		const controller = new AbortController();
		const expectTotalInit = 2;
		const expectDataListInit: string[] = ["data1", "data2"];
		const expectPaginationInit: Pagination = { pageSize: 50, page: 0 };
		const { result } = renderHook(() =>
			useSearchResults<string>(fetchMock.fetch),
		);
		await waitFor(() => {
			expect(result.current.total).toBe(expectTotalInit);
		});
		await waitFor(() => {
			expect(result.current.datalist).toStrictEqual(expectDataListInit);
		});
		await waitFor(() => {
			expect(result.current.pagination).toStrictEqual(expectPaginationInit);
		});
		expect(searchResultFetchDataSpy).toBeCalledWith(
			{
				start: 0,
				limit: 50,
				sort: [
					{
						direction: "desc",
						field: "executionDate",
					},
				],
				filter: undefined,
			},
			controller.signal,
		);
	});

	test("検索パラメータ setter 確認", async () => {
		const controller = new AbortController();
		const expectTotalInit = 2;
		const expectDataListInit: string[] = ["data1", "data2"];
		const expectPaginationInit: Pagination = { pageSize: 5, page: 2 };
		const { result } = renderHook(() =>
			useSearchResults<string>(fetchMock.fetch),
		);
		result.current.setPagination(expectPaginationInit);
		result.current.setSort([{ field: "col1", direction: "asc" }]);
		result.current.setFilter({
			items: [{ field: "col1", operator: "<", value: 10 }],
		});
		await waitFor(() => {
			expect(result.current.total).toBe(expectTotalInit);
			expect(result.current.datalist).toStrictEqual(expectDataListInit);
			expect(result.current.pagination).toStrictEqual(expectPaginationInit);
		});
		// セットした検索パラメータが使用されていることを確認
		expect(searchResultFetchDataSpy).toBeCalledWith(
			{
				start: 10,
				limit: 5,
				sort: [
					{
						direction: "asc",
						field: "col1",
					},
				],
				filter: {
					items: [
						{
							field: "col1",
							operator: "<",
							value: 10,
						},
					],
				},
			},
			controller.signal,
		);
	});

	test("searchResultFetchData実行時のエラー処理の確認", async () => {
		const controller = new AbortController();
		const expectTotalInit = 0;
		const expectPaginationInit: Pagination = { pageSize: 50, page: 0 };
		const { result } = renderHook(() =>
			useSearchResults<string>(fetchMockError.fetch),
		);
		await waitFor(() => {
			expect(result.current.total).toBe(expectTotalInit);
			expect(result.current.datalist).toStrictEqual([]);
			expect(result.current.pagination).toStrictEqual(expectPaginationInit);
		});
		// セットした検索パラメータが使用されていることを確認
		expect(searchResultFetchDataSpyError).toBeCalledWith(
			{
				start: 0,
				limit: 50,
				sort: [
					{
						direction: "desc",
						field: "executionDate",
					},
				],
				filter: undefined,
			},
			controller.signal,
		);
	});

	test("カスタムdefaultSortを指定した場合、初期ソートが適用される", async () => {
		// Arrange
		const controller = new AbortController();
		const customSort: Sort[] = [
			{ field: "name", direction: "asc" },
			{ field: "createdDate", direction: "desc" },
		];

		// Act
		const { result } = renderHook(() =>
			useSearchResults<string>(
				fetchMock.fetch,
				10000,
				customSort,
				undefined,
				undefined,
			),
		);

		// Assert
		await waitFor(() => {
			expect(result.current.total).toBe(2);
		});
		expect(searchResultFetchDataSpy).toHaveBeenCalledWith(
			{
				start: 0,
				limit: 50,
				sort: customSort,
				filter: undefined,
			},
			controller.signal,
		);
	});

	test("カスタムdefaultPaginationを指定した場合、初期ページネーションが適用される", async () => {
		// Arrange
		const controller = new AbortController();
		const customPagination: Pagination = { pageSize: 25, page: 2 };

		// Act
		const { result } = renderHook(() =>
			useSearchResults<string>(
				fetchMock.fetch,
				10000,
				undefined,
				customPagination,
				undefined,
			),
		);

		// Assert
		await waitFor(() => {
			expect(result.current.total).toBe(2);
		});
		expect(result.current.pagination).toStrictEqual(customPagination);
		expect(searchResultFetchDataSpy).toHaveBeenCalledWith(
			{
				start: 50,
				limit: 25,
				sort: [{ field: "executionDate", direction: "desc" }],
				filter: undefined,
			},
			controller.signal,
		);
	});

	test("カスタムdefaultFilterを指定した場合、初期フィルタが適用される", async () => {
		// Arrange
		const controller = new AbortController();
		const customFilter: Filter = {
			items: [{ field: "status", operator: "is", value: "active" }],
		};

		// Act
		const { result } = renderHook(() =>
			useSearchResults<string>(
				fetchMock.fetch,
				10000,
				undefined,
				undefined,
				customFilter,
			),
		);

		// Assert
		await waitFor(() => {
			expect(result.current.total).toBe(2);
		});
		expect(searchResultFetchDataSpy).toHaveBeenCalledWith(
			{
				start: 0,
				limit: 50,
				sort: [{ field: "executionDate", direction: "desc" }],
				filter: customFilter,
			},
			controller.signal,
		);
	});

	test("全てのデフォルトパラメータを同時にカスタマイズできる", async () => {
		// Arrange
		const controller = new AbortController();
		const customSort: Sort[] = [{ field: "name", direction: "asc" }];
		const customPagination: Pagination = { pageSize: 10, page: 1 };
		const customFilter: Filter = {
			items: [{ field: "type", operator: "contains", value: "test" }],
		};

		// Act
		const { result } = renderHook(() =>
			useSearchResults<string>(
				fetchMock.fetch,
				5000,
				customSort,
				customPagination,
				customFilter,
			),
		);

		// Assert
		await waitFor(() => {
			expect(result.current.total).toBe(2);
		});
		expect(result.current.pagination).toStrictEqual(customPagination);
		expect(searchResultFetchDataSpy).toHaveBeenCalledWith(
			{
				start: 10,
				limit: 10,
				sort: customSort,
				filter: customFilter,
			},
			controller.signal,
		);
	});
});
