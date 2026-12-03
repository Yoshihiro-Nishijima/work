import "allotment/dist/style.css";

import MonitorIcon from "@mui/icons-material/Monitor";
import { AppBar, Box } from "@mui/material";
import { useCallback, useEffect, useState } from "react";

import { ANALYSIS_VIEWER_PATH } from "~/config";
import { useAnalysisResultJobType } from "~/features/analysis-viewer/core/hooks/useResultsJobType";
import { AnalysisMapAndDefectDetails } from "~/features/analysis-viewer/defect-histogram/layouts/AnalysisMapAndDefectDetails";
import { AnalysisDefectDataGrid } from "~/features/analysis-viewer/defect-list/layouts/AnalysisDefectDataGrid";
import { ColorMapSettingsDialog } from "~/features/analysis-viewer/map/components/ColorMapSettingsDialog";
import { InspectionInfo } from "~/features/analysis-viewer/map/components/InspectionInfo";
import { ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT } from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import {
	type ColorMapSettings,
	DEFAULT_COLOR_MAP_SETTINGS,
} from "~/features/analysis-viewer/map/utils/colorMap";
import { AnalysisSFovListController } from "~/features/analysis-viewer/s-fov-list/components/SFovDataGrid";
import {
	ANALYSIS_VIEWER_FILTER_AREA_WIDTH,
	ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID,
	ANALYSIS_VIEWER_INSPECTION_INFO_AREA_WIDTH,
} from "../core/layouts/analysisViewerLayout";

import { UserMenuBar } from "~/features/users/layouts/UserMenuBar";
import { getPathParams } from "~/utils/urlUtils";
import { useAnalysisResultName } from "../core/hooks/useResultName";

function getResultName(): string {
	// URLパス /analysis-viewer/{ResultName} から ResultName を取得
	const pathParams = getPathParams(`${ANALYSIS_VIEWER_PATH}/`);
	return pathParams.length > 0 ? pathParams[0] : "";
}

const AnalysisViewer = (): JSX.Element => {
	const { resultName, setResultName } = useAnalysisResultName();
	const { enableDefect } = useAnalysisResultJobType();
	const [isShowHeatMap, setIsShowHeatMap] = useState(false);
	const [heatMapResultName, setHeatMapResultName] = useState(resultName);
	const [colorMapSettings, setColorMapSettings] = useState<ColorMapSettings>(
		DEFAULT_COLOR_MAP_SETTINGS,
	);
	const [isColorMapSettingsOpen, setIsColorMapSettingsOpen] = useState(false);
	const [heatMapMaxChipCount, setHeatMapMaxChipCount] = useState<{
		resultName: string;
		maxChipCount: number;
	} | null>(null);
	const [manualMaxResultName, setManualMaxResultName] = useState<string | null>(
		null,
	);
	const isCurrentHeatMapResult = heatMapResultName === resultName;
	const showHeatMap = isCurrentHeatMapResult && isShowHeatMap;
	const maxChipCount =
		heatMapMaxChipCount?.resultName === resultName
			? heatMapMaxChipCount.maxChipCount
			: null;
	const colorMapSettingsForResult =
		manualMaxResultName === resultName
			? colorMapSettings
			: {
					...colorMapSettings,
					maxCount: Math.max(maxChipCount ?? 0, 1),
				};
	const handleIsShowHeatMapChange = useCallback((nextValue: boolean) => {
		setIsShowHeatMap(nextValue);
	}, []);
	const handleMaxChipCountReady = useCallback(
		(reportedResultName: string, reportedMaxChipCount: number) => {
			if (reportedResultName !== resultName) return;
			setHeatMapMaxChipCount({
				resultName: reportedResultName,
				maxChipCount: reportedMaxChipCount,
			});
		},
		[resultName],
	);
	const handleApplyColorMapSettings = useCallback(
		(nextSettings: ColorMapSettings) => {
			if (nextSettings.maxCount !== colorMapSettingsForResult.maxCount) {
				setManualMaxResultName(resultName);
			}
			setColorMapSettings(nextSettings);
		},
		[colorMapSettingsForResult.maxCount, resultName],
	);

	document.title = "AnalysisViewer";

	useEffect(() => {
		setResultName(getResultName());
	}, [setResultName]);

	useEffect(() => {
		if (isCurrentHeatMapResult) return;
		setHeatMapResultName(resultName);
		setIsShowHeatMap(false);
		setManualMaxResultName(null);
		setIsColorMapSettingsOpen(false);
	}, [isCurrentHeatMapResult, resultName]);

	useEffect(() => {
		if (maxChipCount === 0) setIsColorMapSettingsOpen(false);
	}, [maxChipCount]);

	if (resultName.length === 0) return <></>;
	// SFovViewについてはModalWindowとして、初期状態は非表示
	return (
		<>
			<Box sx={{ height: "100vh", width: "100vw" }}>
				<AppBar
					position="fixed"
					sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
				>
					<Box
						sx={{
							border: "1px solid",
							height: 32,
							width: "100%",
							p: 1,
							verticalAlign: "center",
						}}
					>
						<MonitorIcon fontSize="small" sx={{ mr: 1 }} />
						AnalysisViewer (ResultName : {getResultName()} ){" "}
					</Box>
				</AppBar>
				<Box height={ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT} />
				<AnalysisSFovListController />
				<Box
					data-testid="analysis-viewer-layout"
					sx={{
						display: "grid",
						gridTemplateColumns: `minmax(0, ${ANALYSIS_VIEWER_FILTER_AREA_WIDTH}px) minmax(0, 1fr) minmax(0, ${ANALYSIS_VIEWER_INSPECTION_INFO_AREA_WIDTH}px)`,
						gridTemplateRows: "minmax(0, 2fr) minmax(0, 1fr)",
						height: `calc(100% - ${ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT}px)`,
						minHeight: 0,
						width: "100%",
					}}
				>
					<Box
						data-testid="analysis-viewer-filter-area"
						sx={{
							gridColumn: 1,
							gridRow: "1 / span 2",
							minWidth: 0,
							minHeight: 0,
							position: "relative",
						}}
					>
						<Box
							id={ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID}
							data-testid="analysis-viewer-filter-panel"
							sx={{
								position: "absolute",
								top: 0,
								right: 0,
								bottom: 0,
								left: 0,
								minWidth: 0,
								overflowX: "hidden",
								overflowY: "auto",
								zIndex: (theme) => theme.zIndex.drawer + 1,
								bgcolor: "background.paper",
								boxSizing: "border-box",
								p: 1,
								"& .MuiDataGrid-panelWrapper": {
									width: "100%",
									minWidth: 0,
									maxWidth: "100%",
								},
								"& .MuiDataGrid-panelContent": {
									width: "100%",
									minWidth: 0,
									overflowX: "hidden",
									overflowY: "auto",
								},
								"& .MuiDataGrid-filterForm": {
									display: "grid",
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
									gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
									gridTemplateAreas:
										'"column operator" "value value" "logic delete"',
									columnGap: 0.5,
									rowGap: 0.5,
								},
								"& .MuiDataGrid-filterFormDeleteIcon": {
									gridArea: "delete",
									width: 34,
									minWidth: 0,
									justifySelf: "end",
									margin: 0,
								},
								"& .MuiDataGrid-filterFormLogicOperatorInput": {
									gridArea: "logic",
									width: "100%",
									marginRight: 0,
								},
								"& .MuiDataGrid-filterFormColumnInput": {
									gridArea: "column",
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-filterFormOperatorInput": {
									gridArea: "operator",
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-filterFormValueInput": {
									gridArea: "value",
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-filterFormColumnInput .MuiInputBase-root": {
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-filterFormOperatorInput .MuiInputBase-root": {
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-filterFormValueInput .MuiInputBase-root": {
									width: "100%",
									minWidth: 0,
									boxSizing: "border-box",
								},
								"& .MuiDataGrid-panelFooter": {
									minWidth: 0,
									flexWrap: "wrap",
									justifyContent: "flex-start",
									gap: 0.5,
								},
							}}
						/>
					</Box>
					<Box
						data-testid="analysis-viewer-defect-check-area"
						sx={{
							gridColumn: 2,
							gridRow: 1,
							minWidth: 0,
							minHeight: 0,
						}}
					>
						<AnalysisMapAndDefectDetails
							isShowHeatMap={isShowHeatMap}
							showHeatMap={showHeatMap}
							onIsShowHeatMapChange={handleIsShowHeatMapChange}
							onMaxChipCountReady={handleMaxChipCountReady}
							colorMapSettings={colorMapSettingsForResult}
							maxChipCount={maxChipCount}
							onOpenColorMapSettings={() => {
								if (maxChipCount != null && maxChipCount > 0) {
									setIsColorMapSettingsOpen(true);
								}
							}}
						/>
					</Box>
					<Box
						data-testid="analysis-viewer-inspection-info-area"
						sx={{
							gridColumn: 3,
							gridRow: 1,
							display: "flex",
							alignItems: "flex-end",
							justifyContent: "flex-end",
							minWidth: 0,
							minHeight: 0,
							overflow: "hidden",
						}}
					>
						<InspectionInfo />
					</Box>
					<Box
						data-testid="analysis-viewer-defect-details-area"
						sx={{
							gridColumn: "2 / span 2",
							gridRow: 2,
							minWidth: 0,
							minHeight: 0,
							boxSizing: "border-box",
							overflow: "hidden",
						}}
					>
						<Box
							data-testid="analysis-viewer-defect-list"
							sx={{ height: "100%", minWidth: 0, minHeight: 0 }}
						>
							{enableDefect && <AnalysisDefectDataGrid />}
						</Box>
					</Box>
				</Box>
				<ColorMapSettingsDialog
					open={isColorMapSettingsOpen}
					settings={colorMapSettingsForResult}
					onClose={() => setIsColorMapSettingsOpen(false)}
					onApply={handleApplyColorMapSettings}
				/>
			</Box>
			<UserMenuBar
				top={-2}
				sx={{ zIndex: (theme) => theme.zIndex.drawer + 2 }}
			/>
		</>
	);
};
export default AnalysisViewer;
