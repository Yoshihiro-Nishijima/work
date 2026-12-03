import type { GridRenderEditCellParams } from "@mui/x-data-grid-pro";

/**
 * カラーピッカー入力セル
 *
 * @returns
 */
export const ColorPickerEditCell = (): React.FC<GridRenderEditCellParams> => {
	return (params) => {
		const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
			params.api.setEditCellValue(
				{ id: params.id, field: params.field, value: event.target.value },
				event,
			);
		};

		return (
			<input
				type="color"
				value={params.value || ""}
				onChange={handleChange}
				style={{
					width: "100%",
					height: "40px",
					border: "none",
					cursor: "pointer",
				}}
			/>
		);
	};
};
