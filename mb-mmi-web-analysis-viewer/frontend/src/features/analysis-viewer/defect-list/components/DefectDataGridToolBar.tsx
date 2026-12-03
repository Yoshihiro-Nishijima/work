import GridViewIcon from "@mui/icons-material/GridView";
import ListAltIcon from "@mui/icons-material/ListAlt";
import SplitscreenIcon from "@mui/icons-material/Splitscreen";
import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";
import {
	type GridColDef,
	GridFilterPanel,
	GridToolbarColumnsButton,
} from "@mui/x-data-grid-pro";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SortButton } from "~/components/elements/DataGrid/SortButton";
import { ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID } from "../../core/layouts/analysisViewerLayout";
import { useAnalysisDefect } from "../hooks/useDefect";
import { useAnalysisDefectListView } from "../hooks/useDefectListView";

export const DefectDataGridToolBar = (columns: GridColDef[]): JSX.Element => {
	const { sort, setSort } = useAnalysisDefect();
	const { defectListView, setDefectListView } = useAnalysisDefectListView();
	const [filterPanelContainer, setFilterPanelContainer] =
		useState<HTMLElement | null>(null);

	useEffect(() => {
		setFilterPanelContainer(
			document.getElementById(ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID),
		);
	}, []);

	const handleChange = (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
		newListView: "list" | "thumbnailList" | "thumbnail",
	): void => {
		if (newListView != null) {
			setDefectListView(newListView);
		}
	};

	return (
		<>
			<Box sx={{ display: "flex", gap: 2 }}>
				<ToggleButtonGroup
					value={defectListView}
					exclusive
					onChange={handleChange}
				>
					<ToggleButton value="list">
						<ListAltIcon />
					</ToggleButton>
					<ToggleButton value="thumbnailList">
						<SplitscreenIcon />
					</ToggleButton>
					<ToggleButton value="thumbnail">
						<GridViewIcon />
					</ToggleButton>
				</ToggleButtonGroup>
				{defectListView !== "thumbnail" && <GridToolbarColumnsButton />}
				<SortButton columns={columns} sort={sort} setSort={setSort} />
			</Box>
			{filterPanelContainer != null &&
				createPortal(<GridFilterPanel />, filterPanelContainer)}
		</>
	);
};
