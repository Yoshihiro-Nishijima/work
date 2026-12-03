export const ANALYSIS_VIEWER_MAP_INFO_WIDTH = 200;
export const ANALYSIS_VIEWER_INFO_AREA_HEIGHT = 176;
export const ANALYSIS_VIEWER_FILTER_AREA_WIDTH = 260;
export const ANALYSIS_VIEWER_INSPECTION_INFO_AREA_WIDTH = 300;
export const ANALYSIS_VIEWER_FILTER_PANEL_CONTAINER_ID =
	"analysis-viewer-filter-panel";

export const getAnalysisViewerMapHeight = (
	viewportHeight: number,
	titleBarHeight: number,
): number => viewportHeight - titleBarHeight - ANALYSIS_VIEWER_INFO_AREA_HEIGHT;
