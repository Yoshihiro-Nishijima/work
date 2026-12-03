import { Box } from "@mui/material";
import { Allotment } from "allotment";

import {
	AnalysisMap,
	type AnalysisMapProps,
} from "~/features/analysis-viewer/map/layouts/AnalysisMap";

import { DefectHistogramPanel } from "../components/DefectHistogramPanel";
import { useAnalysisDefectHistogramPanel } from "../hooks/useDefectHistogram";

export const AnalysisMapAndDefectDetails = (
	props: AnalysisMapProps,
): JSX.Element => {
	const { visible: histogramVisible } = useAnalysisDefectHistogramPanel();

	return (
		<Box sx={{ width: "100%", height: "100%", minHeight: 0 }}>
			<Allotment vertical>
				<Allotment.Pane minSize={180}>
					<AnalysisMap {...props} />
				</Allotment.Pane>
				{histogramVisible && (
					<Allotment.Pane preferredSize={480} minSize={280}>
						<DefectHistogramPanel />
					</Allotment.Pane>
				)}
			</Allotment>
		</Box>
	);
};
