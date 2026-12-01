interface ErrorMessageDetail {
	loc: (string | number)[];
	msg: string;
	type: string;
}

export type ErrorMessage = ErrorMessageDetail[];

/**
 * ErrorMessage 型の型ガード関数
 */
export function isErrorMessage(value: unknown): value is ErrorMessage {
	if (!Array.isArray(value)) {
		return false;
	}

	// 空配列は有効な ErrorMessage として扱う
	if (value.length === 0) {
		return true;
	}

	// 全ての要素が ErrorMessageDetail の構造を持つかチェック
	return value.every((item) => {
		if (typeof item !== "object" || item === null) {
			return false;
		}

		const detail = item as Record<string, unknown>;

		// loc が (string | number)[] であることを確認
		if (!Array.isArray(detail.loc)) {
			return false;
		}
		if (
			!detail.loc.every(
				(locItem) => typeof locItem === "string" || typeof locItem === "number",
			)
		) {
			return false;
		}

		// msg が string であることを確認
		if (typeof detail.msg !== "string") {
			return false;
		}

		// type が string であることを確認
		if (typeof detail.type !== "string") {
			return false;
		}

		return true;
	});
}
