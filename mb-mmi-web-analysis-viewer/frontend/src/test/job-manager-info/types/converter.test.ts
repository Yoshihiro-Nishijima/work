import type { GridSortItem } from "@mui/x-data-grid-pro";
import { describe, expect, test } from "vitest";

import {
	type Sort,
	toGridSortModel,
	toSortParam,
} from "~/features/job-manager-info/types";

describe("toSortParamのテスト", () => {
	test("sort by ASCを指定した場合の戻り値が想定通りであること", () => {
		const sortModel = [
			{
				field: "executionDate",
				sort: "asc",
			},
		] as GridSortItem[];

		const exceptValue = [
			{
				field: "executionDate",
				direction: "asc",
			},
		];
		const result = toSortParam(sortModel);
		expect(result).toStrictEqual(exceptValue);
	});
	test("sort by DESCを指定した場合の戻り値が想定通りであること", () => {
		const sortModel = [
			{
				field: "jobType",
				sort: "desc",
			},
		] as GridSortItem[];
		const exceptValue = [
			{
				field: "jobType",
				direction: "desc",
			},
		];
		const result = toSortParam(sortModel);
		expect(result).toStrictEqual(exceptValue);
	});
	test("Unsortを指定した場合の戻り値が想定通りであること", () => {
		const sortModel = [] as GridSortItem[];
		const exceptValue: Sort[] = [];
		const result = toSortParam(sortModel);
		expect(result).toStrictEqual(exceptValue);
	});

	test("複数のソート条件を変換できる", () => {
		const sortModel = [
			{
				field: "name",
				sort: "asc",
			},
			{
				field: "createdDate",
				sort: "desc",
			},
		] as GridSortItem[];
		const exceptValue = [
			{
				field: "name",
				direction: "asc",
			},
			{
				field: "createdDate",
				direction: "desc",
			},
		];
		const result = toSortParam(sortModel);
		expect(result).toStrictEqual(exceptValue);
	});

	test("sortがnullの場合はascに変換される", () => {
		const sortModel = [
			{
				field: "status",
				sort: null,
			},
		] as GridSortItem[];
		const exceptValue = [
			{
				field: "status",
				direction: "asc",
			},
		];
		const result = toSortParam(sortModel);
		expect(result).toStrictEqual(exceptValue);
	});
});

describe("toGridSortModelのテスト", () => {
	test("ASCソートを指定した場合の戻り値が想定通りであること", () => {
		// Arrange
		const sort: Sort[] = [
			{
				field: "executionDate",
				direction: "asc",
			},
		];

		// Act
		const result = toGridSortModel(sort);

		// Assert
		expect(result).toStrictEqual([
			{
				field: "executionDate",
				sort: "asc",
			},
		]);
	});

	test("DESCソートを指定した場合の戻り値が想定通りであること", () => {
		// Arrange
		const sort: Sort[] = [
			{
				field: "jobType",
				direction: "desc",
			},
		];

		// Act
		const result = toGridSortModel(sort);

		// Assert
		expect(result).toStrictEqual([
			{
				field: "jobType",
				sort: "desc",
			},
		]);
	});

	test("空配列を指定した場合は空配列を返す", () => {
		// Arrange
		const sort: Sort[] = [];

		// Act
		const result = toGridSortModel(sort);

		// Assert
		expect(result).toStrictEqual([]);
	});

	test("複数のソート条件を変換できる", () => {
		// Arrange
		const sort: Sort[] = [
			{
				field: "name",
				direction: "asc",
			},
			{
				field: "createdDate",
				direction: "desc",
			},
			{
				field: "status",
				direction: "asc",
			},
		];

		// Act
		const result = toGridSortModel(sort);

		// Assert
		expect(result).toStrictEqual([
			{
				field: "name",
				sort: "asc",
			},
			{
				field: "createdDate",
				sort: "desc",
			},
			{
				field: "status",
				sort: "asc",
			},
		]);
	});

	test("toSortParamとtoGridSortModelが逆変換の関係にある", () => {
		// Arrange
		const originalSort: Sort[] = [
			{ field: "field1", direction: "asc" },
			{ field: "field2", direction: "desc" },
		];

		// Act
		const gridModel = toGridSortModel(originalSort);
		const convertedBack = toSortParam(gridModel);

		// Assert
		expect(convertedBack).toStrictEqual(originalSort);
	});
});
