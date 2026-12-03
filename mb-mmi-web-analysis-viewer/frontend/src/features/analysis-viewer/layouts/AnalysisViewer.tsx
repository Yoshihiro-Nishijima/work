import "allotment/dist/style.css";

import MonitorIcon from "@mui/icons-material/Monitor";
import { AppBar, Box } from "@mui/material";
import { Allotment } from "allotment";
import { useCallback, useEffect, useState } from "react";

import { ANALYSIS_VIEWER_PATH } from "~/config";
import { AnalysisMapAndDefectDetails } from "~/features/analysis-viewer/defect-histogram/layouts/AnalysisMapAndDefectDetails";
import { ColorMap } from "~/features/analysis-viewer/map/components/ColorMap";
import { ColorMapSettingsDialog } from "~/features/analysis-viewer/map/components/ColorMapSettingsDialog";
import { InspectionInfo } from "~/features/analysis-viewer/map/components/InspectionInfo";
import {
	ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT,
	ANALYSIS_VIEWER_MENU_WIDTH,
	useAnalysisMapAreaInfo,
} from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import {
	type ColorMapSettings,
	DEFAULT_COLOR_MAP_SETTINGS,
} from "~/features/analysis-viewer/map/utils/colorMap";
import { AnalysisMenu } from "~/features/analysis-viewer/menu/layouts/AnalysisMenu";

import { UserMenuBar } from "~/features/users/layouts/UserMenuBar";
import { getPathParams } from "~/utils/urlUtils";
import { useAnalysisResultName } from "../core/hooks/useResultName";
import { ANALYSIS_VIEWER_INFO_AREA_HEIGHT } from "../core/layouts/analysisViewerLayout";

function getResultName(): string {
	// URLパス /analysis-viewer/{ResultName} から ResultName を取得
	const pathParams = getPathParams(`${ANALYSIS_VIEWER_PATH}/`);
	return pathParams.length > 0 ? pathParams[0] : "";
}

const AnalysisViewer = (): JSX.Element => {
	const { resultName, setResultName } = useAnalysisResultName();
	const { analysisMapAreaWidth, analysisMapAreaHeight } =
		useAnalysisMapAreaInfo();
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
				<Allotment>
					<Allotment.Pane>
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
						<Box
							sx={{
								height: `calc(100% - ${ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT}px)`,
							}}
						>
							<Allotment
								maxSize={300}
								minSize={100}
								defaultSizes={[
									ANALYSIS_VIEWER_MENU_WIDTH,
									analysisMapAreaWidth,
								]}
							>
								<Allotment.Pane
									minSize={ANALYSIS_VIEWER_MENU_WIDTH}
									maxSize={ANALYSIS_VIEWER_MENU_WIDTH}
								>
									{/* 操作メニュー・List部エリア */}
									<AnalysisMenu />
								</Allotment.Pane>
								<Allotment.Pane
									maxSize={analysisMapAreaWidth}
									preferredSize={analysisMapAreaWidth}
								>
									<Box
										sx={{
											display: "flex",
											flexDirection: "column",
											height: "100%",
											minHeight: 0,
										}}
									>
										<Box sx={{ flex: 1, minHeight: 0, position: "relative" }}>
											<AnalysisMapAndDefectDetails
												isShowHeatMap={isShowHeatMap}
												showHeatMap={showHeatMap}
												onIsShowHeatMapChange={handleIsShowHeatMapChange}
												onMaxChipCountReady={handleMaxChipCountReady}
												colorMapSettings={colorMapSettingsForResult}
												mapAreaHeight={analysisMapAreaHeight}
											/>
										</Box>
										<Box
											sx={{
												display: "flex",
												alignItems: "stretch",
												gap: 2,
												height: ANALYSIS_VIEWER_INFO_AREA_HEIGHT,
												flexShrink: 0,
												boxSizing: "border-box",
												pl: 1,
												pr: 0,
												py: 0.25,
											}}
										>
											<Box
												sx={{
													flex: "0 1 480px",
													maxWidth: 480,
													minWidth: 0,
													height: "100%",
													alignSelf: "stretch",
													display: "flex",
													flexDirection: "column",
													alignItems: "stretch",
													justifyContent: "flex-start",
													paddingTop: 0,
													marginTop: 0,
												}}
											>
												<ColorMap
													showHeatMap={showHeatMap}
													settings={colorMapSettingsForResult}
													maxChipCount={maxChipCount}
													onOpenSettings={() => {
														if (maxChipCount != null && maxChipCount > 0) {
															setIsColorMapSettingsOpen(true);
														}
													}}
												/>
											</Box>
											<Box
												sx={{
													flex: "1 1 0%",
													minWidth: 0,
													height: "100%",
													alignSelf: "stretch",
													display: "flex",
													flexDirection: "column",
													alignItems: "flex-end",
													justifyContent: "flex-start",
													boxSizing: "border-box",
													padding: 0,
													paddingTop: 0,
													marginTop: 0,
												}}
											>
												<InspectionInfo />
											</Box>
										</Box>
									</Box>
								</Allotment.Pane>
							</Allotment>
						</Box>
					</Allotment.Pane>
				</Allotment>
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
