import { Box } from "@mui/material";
import type { GridColDef, GridColumnHeaderParams } from "@mui/x-data-grid-pro";

export const TOOLTIP_TEXT = "Sort (use ctrl or shift : multi-sorting)";

const getHeaderTooltipTitle = (headerName?: string): string => {
	return headerName != null && headerName !== ""
		? `${headerName}\n${TOOLTIP_TEXT}`
		: TOOLTIP_TEXT;
};

/**
 * DataGridの列定義にソートのツールチップを追加する
 * @param cols 列定義
 * @return ツールチップが追加された列定義
 */
export const WithSortableHeaderTooltip = (cols: GridColDef[]): GridColDef[] => {
	return cols.map((col: GridColDef) => {
		if (col.sortable === false || col.type === "actions") return col;
		const originalRenderHeader = col.renderHeader;
		return {
			...col,
			renderHeader: (params: GridColumnHeaderParams) => (
				<Box>
					<Box
						title={getHeaderTooltipTitle(params.colDef.headerName)}
						sx={{ position: "absolute", inset: 0 }}
					/>
					{originalRenderHeader != null
						? originalRenderHeader(params)
						: (params.colDef.headerName ?? "")}
				</Box>
			),
		};
	});
};
