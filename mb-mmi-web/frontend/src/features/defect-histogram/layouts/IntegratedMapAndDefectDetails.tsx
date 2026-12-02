import { Box } from "@mui/material";
import { Allotment } from "allotment";

import {
	IntegratedMap,
	type IntegratedMapProps,
} from "~/features/integrated-viewer-map/layouts/IntegratedMap";
import { useResultName } from "~/features/misc/hooks/useResultName";

import { AnalysisViewerHistogramHost } from "../components/AnalysisViewerHistogramHost";
import { DefectHistogramPanel } from "../components/DefectHistogramPanel";
import { useDefectHistogramPanel } from "../hooks/useDefectHistogram";

export const IntegratedMapAndDefectDetails = (
	props: IntegratedMapProps,
): JSX.Element => {
	const { resultName } = useResultName();
	const { visible: histogramVisible } = useDefectHistogramPanel();

	return (
		<Box sx={{ width: "100%", height: "100%", minHeight: 0 }}>
			<Allotment vertical>
				<Allotment.Pane minSize={180}>
					<IntegratedMap {...props} />
				</Allotment.Pane>
				<Allotment.Pane preferredSize={480} minSize={380}>
					{histogramVisible ? (
						<Allotment vertical>
							<Allotment.Pane minSize={180}>
								<AnalysisViewerHistogramHost resultName={resultName} />
							</Allotment.Pane>
							<Allotment.Pane preferredSize={320} minSize={180}>
								<DefectHistogramPanel />
							</Allotment.Pane>
						</Allotment>
					) : (
						<AnalysisViewerHistogramHost resultName={resultName} />
					)}
				</Allotment.Pane>
			</Allotment>
		</Box>
	);
};
