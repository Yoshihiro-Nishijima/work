import type { Screen } from "@testing-library/react";
import { expect } from "vitest";

/**
 * DataGridのカラム検証用のヘルパー関数群
 */

export interface ExpectedColumn {
	/** カラムのfield名 */
	field: string;
	/** カラムのヘッダーテキスト */
	headerText: string;
}

export interface DataGridColumnValidationResult {
	/** data-fieldを持つヘッダー要素の配列 */
	headers: Element[];
	/** 実際のfield名の配列 */
	actualFields: (string | null)[];
	/** 実際のヘッダーテキストの配列 */
	actualHeaderTexts: (string | undefined)[];
}

/**
 * DataGridからカラム情報を取得する
 * @param screen Testing Libraryのscreenオブジェクト
 * @returns カラムの検証に必要な情報
 */
export const getDataGridColumns = (
	screen: Screen,
): DataGridColumnValidationResult => {
	const grid = screen.getByRole("grid");
	const allHeaders = Array.from(grid.querySelectorAll('[role="columnheader"]'));

	// 実カラムのみ（data-field があるもの）に限定
	const headers = allHeaders.filter((h) => h.getAttribute("data-field"));

	const actualFields = headers.map((h) => h.getAttribute("data-field"));
	const actualHeaderTexts = headers.map((h) => h.textContent?.trim());

	return {
		headers,
		actualFields,
		actualHeaderTexts,
	};
};

/**
 * DataGridのカラム定義の期待値と実際の値を検証
 *
 * @param screen Testing Libraryのscreenオブジェクト
 * @param expectedColumns 期待するカラム定義の配列
 */
export const assertDataGridColumns = (
	screen: Screen,
	expectedColumns: ExpectedColumn[],
) => {
	const result = getDataGridColumns(screen);
	const expectedFields = expectedColumns.map((col) => col.field);
	const expectedHeaderTexts = expectedColumns.map((col) => col.headerText);

	expect(result.actualFields).toEqual(expectedFields);
	expect(result.actualHeaderTexts).toEqual(expectedHeaderTexts);
};

/**
 * 特定のカラムのソート状態を取得する
 * @param headers ヘッダー要素の配列（getDataGridColumnsの結果から取得）
 * @param field 検証対象のfield名
 * @returns ソート状態（"ascending" | "descending" | "none" | null）
 */
export const getColumnSort = (
	headers: Element[],
	field: string,
): string | null => {
	const targetHeader = headers.find(
		(h) => h.getAttribute("data-field") === field,
	);

	if (!targetHeader) {
		throw new Error(`Column with field "${field}" not found`);
	}

	return targetHeader.getAttribute("aria-sort");
};
