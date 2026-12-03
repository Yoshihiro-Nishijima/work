import { Box } from "@mui/material";

import { Tabs } from "~/components/layouts";
import { ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT } from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import { SFovDataGrid } from "~/features/analysis-viewer/s-fov-list/components/SFovDataGrid";

const tabStyle = {
	minHeight: "34px",
	height: "34px",
};

export const ListSection = (): JSX.Element => {
	return (
		<Box sx={{ ml: 7.2, height: "100%" }}>
			<Box height={ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT} />
			<Box style={{ overflow: "hidden" }} sx={{ height: "100%" }}>
				<Tabs
					labels={["s FOV"]}
					panels={[<SFovDataGrid key={0} />]}
					initIdx={0}
					style={{ height: `calc(100% - ${tabStyle.height})` }}
					isCentered={false}
					tabStyle={tabStyle}
				/>
			</Box>
		</Box>
	);
};
