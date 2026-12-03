import {
	GridToolbarColumnsButton,
	GridToolbarContainer,
	GridToolbarFilterButton,
} from "@mui/x-data-grid-pro";

export const ColumnAndFilterToolBar = (): JSX.Element => {
	return (
		<GridToolbarContainer>
			<GridToolbarColumnsButton />
			<GridToolbarFilterButton
				PopperProps={{
					sx: {
						"& .MuiTooltip-tooltip": {
							fontSize: "1em",
						},
					},
				}}
			/>
		</GridToolbarContainer>
	);
};
