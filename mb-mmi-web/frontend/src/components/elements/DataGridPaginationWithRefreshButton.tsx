import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import { IconButton } from "@mui/material";
import { GridFooterContainer, GridPagination } from "@mui/x-data-grid-pro";

interface DataGridPaginationWithRefreshButtonProp {
	handleClickRefresh: () => void;
	enableGridPagination?: boolean;
}

export const DataGridPaginationWithRefreshButton = ({
	handleClickRefresh,
	enableGridPagination = true,
}: DataGridPaginationWithRefreshButtonProp): JSX.Element => {
	return (
		<GridFooterContainer>
			{enableGridPagination && <GridPagination />}
			<IconButton aria-label="refresh" onClick={handleClickRefresh}>
				<RefreshOutlinedIcon />
			</IconButton>
		</GridFooterContainer>
	);
};
