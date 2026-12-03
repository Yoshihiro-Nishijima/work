import { Box } from "@mui/material";
import { Allotment } from "allotment";
import { useSetAtom } from "jotai";
import { useLayoutEffect, useRef, useState } from "react";

import {
	analysisMapAreaHeightAtom,
	analysisMapAreaWidthAtom,
} from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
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
	const mapAreaRef = useRef<HTMLDivElement>(null);
	const [isMapAreaReady, setIsMapAreaReady] = useState(false);
	const setMapAreaWidth = useSetAtom(analysisMapAreaWidthAtom);
	const setMapAreaHeight = useSetAtom(analysisMapAreaHeightAtom);

	useLayoutEffect(() => {
		const mapArea = mapAreaRef.current;
		if (mapArea == null) return;

		const updateMapAreaSize = (width: number, height: number): void => {
			if (
				!Number.isFinite(width) ||
				!Number.isFinite(height) ||
				width <= 0 ||
				height <= 0
			) {
				return;
			}
			setMapAreaWidth(width);
			setMapAreaHeight(height);
			setIsMapAreaReady(true);
		};

		const initialSize = mapArea.getBoundingClientRect();
		if (
			Number.isFinite(initialSize.width) &&
			Number.isFinite(initialSize.height) &&
			initialSize.width > 0 &&
			initialSize.height > 0
		) {
			updateMapAreaSize(initialSize.width, initialSize.height);
			return;
		}

		if (typeof ResizeObserver === "undefined") return;

		let hasMeasuredInitialSize = false;
		let resizeObserver: ResizeObserver | undefined = new ResizeObserver(
			(entries) => {
				if (hasMeasuredInitialSize) return;

				for (const { contentRect } of entries) {
					const { width, height } = contentRect;
					if (
						!Number.isFinite(width) ||
						!Number.isFinite(height) ||
						width <= 0 ||
						height <= 0
					) {
						continue;
					}

					hasMeasuredInitialSize = true;
					updateMapAreaSize(width, height);
					resizeObserver?.disconnect();
					resizeObserver = undefined;
					break;
				}
			},
		);
		resizeObserver.observe(mapArea);

		return () => resizeObserver?.disconnect();
	}, [setMapAreaHeight, setMapAreaWidth]);

	return (
		<Box sx={{ width: "100%", height: "100%", minHeight: 0 }}>
			<Allotment vertical>
				<Allotment.Pane minSize={180}>
					<div
						ref={mapAreaRef}
						style={{
							position: "relative",
							width: "100%",
							height: "100%",
							minHeight: 0,
						}}
					>
						{isMapAreaReady && <AnalysisMap {...props} />}
					</div>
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
