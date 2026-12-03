import { Box } from "@mui/material";

import { DefectDataGridList } from "../components/DefectDataGridList";
import { DefectDataGridThumbnail } from "../components/DefectDataGridThumbnail";
import { DefectDataGridThumbnailList } from "../components/DefectDataGridThumbnailList";
import { useAnalysisDefectListView } from "../hooks/useDefectListView";

export const AnalysisDefectDataGrid = (): JSX.Element => {
	const { defectListView } = useAnalysisDefectListView();
	return (
		<Box sx={{ height: "100%" }}>
			{defectListView === "list" && <DefectDataGridList />}
			{defectListView === "thumbnailList" && <DefectDataGridThumbnailList />}
			{defectListView === "thumbnail" && <DefectDataGridThumbnail />}
		</Box>
	);
};
