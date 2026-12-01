import type { GridFilterModel } from "@mui/x-data-grid-pro";
import { describe, expect, test } from "vitest";

import type {
	Filter,
	Pagination,
	Sort,
} from "~/features/job-manager-info/types";
import {
	isFilterPending,
	toPagingQueryParam,
	toSQLFilter,
} from "~/features/misc/types/pagingQueryParam";

describe("toPagingQueryParam テスト", () => {
	test("全て未指定 出力なし", () => {
		const query = toPagingQueryParam();
		expect(query).toStrictEqual("");
	});

	describe("Pagination 指定", () => {
		test("Pagination 指定 page:1以下 pageSize:0以下は 出力なし ", () => {
			const pagination: Pagination = {
				page: 1,
				pageSize: 0,
			};
			const expectQuery = "";
			const query = toPagingQueryParam(pagination);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Pagination 指定 page:2以上 pageSize:0以下 は 出力なし ", () => {
			const pagination: Pagination = {
				page: 5,
				pageSize: 0,
			};
			const expectQuery = "";
			const query = toPagingQueryParam(pagination);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Pagination 指定 page:1以下 pageSize:1以上 は start, limit 出力 ", () => {
			const pagination: Pagination = {
				page: 1,
				pageSize: 10,
			};
			const expectQuery = `start=${pagination.page * pagination.pageSize}&limit=${pagination.pageSize}&`;
			const query = toPagingQueryParam(pagination);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Pagination 指定 page:2以上 pageSize:1以上 は start, limit 出力 ", () => {
			const pagination: Pagination = {
				page: 2,
				pageSize: 10,
			};
			const expectQuery = `start=${pagination.page * pagination.pageSize}&limit=${pagination.pageSize}&`;
			const query = toPagingQueryParam(pagination);
			expect(query).toStrictEqual(expectQuery);
		});
	});

	describe("Sort 指定", () => {
		test("Sort 指定 空配列: 出力なし ", () => {
			const sort: Sort[] = [];
			const expectQuery = "";
			const query = toPagingQueryParam(undefined, sort);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Sort 指定 field:未指定 direction:指定 出力なし ", () => {
			const sort: Sort[] = [
				{
					field: "",
					direction: "asc",
				},
			];
			const expectQuery = "";
			const query = toPagingQueryParam(undefined, sort);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Sort 指定 field:指定 direction:指定 出力あり ", () => {
			const sort: Sort[] = [
				{
					field: "hogehoge",
					direction: "asc",
				},
			];
			const expectQuery = `sort=${encodeURIComponent(
				JSON.stringify([{ field: sort[0].field, direction: "asc" }]),
			)}&`;
			const query = toPagingQueryParam(undefined, sort);
			expect(query).toStrictEqual(expectQuery);
		});
	});

	describe("Filter 指定", () => {
		test("Filter 指定: 空 出力なし ", () => {
			const filter: Filter = {
				items: [],
			};
			const expectQuery = "";
			const query = toPagingQueryParam(undefined, undefined, filter);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Filter 指定: operator: あり(value必須) value: なし field: あり 出力なし ", () => {
			const filter = toSQLFilter(
				{
					items: [
						{
							operator: "<",
							value: undefined,
							field: "testid",
						},
					],
				},
				[],
			);
			const expectQuery = "";
			const query = toPagingQueryParam(undefined, undefined, filter);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Filter 指定: operator: あり(value必須) value: あり field: あり 出力あり ", () => {
			const filter: Filter = {
				items: [
					{
						operator: ">",
						value: "10",
						field: "testId",
					},
				],
				logicOperator: "and",
			};
			const expectQuery = `filter=${encodeURIComponent(JSON.stringify(filter))}`;
			const query = toPagingQueryParam(undefined, undefined, filter);
			expect(query).toStrictEqual(expectQuery);
		});
		test("Filter 指定: operator: あり(value不要) value: なし field: あり 出力あり ", () => {
			const filter: Filter = {
				items: [
					{
						operator: "isEmpty",
						value: undefined,
						field: "testId",
					},
				],
				logicOperator: "and",
			};
			const expectQuery = `filter=${encodeURIComponent(JSON.stringify(filter))}`;
			const query = toPagingQueryParam(undefined, undefined, filter);
			expect(query).toStrictEqual(expectQuery);
		});
	});

	test("全て指定 出力あり", () => {
		const pagination: Pagination = {
			page: 2,
			pageSize: 10,
		};
		const sort: Sort[] = [
			{
				field: "hogehoge",
				direction: "asc",
			},
		];
		const filter: Filter = {
			items: [
				{
					operator: ">",
					value: "10",
					field: "testId",
				},
			],
			logicOperator: "and",
		};
		const expectQuery = `start=${pagination.page * pagination.pageSize}&limit=${pagination.pageSize}&sort=${encodeURIComponent(JSON.stringify(sort))}&filter=${encodeURIComponent(JSON.stringify(filter))}`;
		const query = toPagingQueryParam(pagination, sort, filter);
		expect(query).toStrictEqual(expectQuery);
	});

	describe("isFilterPending", () => {
		test("valueなし", () => {
			const model: GridFilterModel = {
				items: [
					{
						operator: ">",
						value: "4",
						field: "testId",
					},
					{
						operator: ">",
						field: "testId",
					},
				],
			};
			expect(isFilterPending(model)).toBeTruthy();
		});

		test("value空文字", () => {
			const model: GridFilterModel = {
				items: [
					{
						operator: ">",
						value: "4",
						field: "testId",
					},
					{
						operator: "contains",
						field: "testId2",
						value: "",
					},
				],
			};
			expect(isFilterPending(model)).toBeTruthy();
		});

		test("valueあり", () => {
			const model: GridFilterModel = {
				items: [
					{
						operator: ">",
						value: "4",
						field: "testId",
					},
					{
						operator: "<",
						value: "10",
						field: "testId2",
					},
				],
			};
			expect(isFilterPending(model)).toBeFalsy();
		});

		test("valueなし(isEmpty)", () => {
			const model: GridFilterModel = {
				items: [
					{
						operator: ">",
						value: "4",
						field: "testId",
					},
					{
						operator: "isEmpty",
						field: "testId2",
					},
				],
			};
			expect(isFilterPending(model)).toBeFalsy();
		});

		test("valueなし(isNotEmpty)", () => {
			const model: GridFilterModel = {
				items: [
					{
						operator: ">",
						value: "4",
						field: "testId",
					},
					{
						operator: "isNotEmpty",
						field: "testId2",
					},
				],
			};
			expect(isFilterPending(model)).toBeFalsy();
		});
	});
});
