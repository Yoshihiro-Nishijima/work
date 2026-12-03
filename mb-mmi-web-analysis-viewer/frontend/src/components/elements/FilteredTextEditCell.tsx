import TextField from "@mui/material/TextField";
import type { GridRenderEditCellParams } from "@mui/x-data-grid-pro";
import type React from "react";

/**
 * リアルタイム入力制限編集セル
 * 入力許可文字を反映する
 * 最大文字数までの入力を反映する
 * @param allowedCharRegex 入力許可文字
 * @param maxLength 最大文字数
 * @returns
 */
export const FilteredTextEditCell = (
	allowedCharRegex: RegExp,
	maxLength?: number,
): React.FC<GridRenderEditCellParams> => {
	return (params) => {
		const filterValue = (value: string): string => {
			const filtered = value
				.split("")
				.filter((char) => allowedCharRegex.test(char))
				.join("");

			return typeof maxLength === "number"
				? filtered.slice(0, maxLength)
				: filtered;
		};

		const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
			const filtered = filterValue(event.target.value);
			params.api.setEditCellValue(
				{ id: params.id, field: params.field, value: filtered },
				event,
			);
		};

		return (
			<TextField
				value={params.value || ""}
				error={params.error}
				onChange={handleChange}
				fullWidth
				variant="standard"
				sx={{
					padding: "4px 8px",
					"& .MuiInput-input": {
						padding: "6px 8px",
					},
				}}
			/>
		);
	};
};
