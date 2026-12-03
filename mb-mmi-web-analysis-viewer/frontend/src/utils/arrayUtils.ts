/**
 * 配列内の値を数値として昇順または降順にソートする
 * 数値に変換できない場合は文字列としてソートする
 * @param values ソート対象の配列
 * @param order ソート順
 * @returns ソートされた配列
 */
export const sortNumeric = (
	values: string[],
	order: "asc" | "desc" = "asc",
): string[] => {
	const direction = order === "asc" ? 1 : -1;
	const numericValues = values.map((value) => Number(value));
	const isAllNumeric = numericValues.every((value) => Number.isFinite(value));
	if (!isAllNumeric) {
		return [...values].sort((a, b) => a.localeCompare(b) * direction);
	}
	return [...numericValues]
		.sort((a, b) => (a - b) * direction)
		.map((value) => String(value));
};