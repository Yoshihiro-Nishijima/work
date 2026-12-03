export const ANALYSIS_VIEWER_MAP_INFO_WIDTH = 200;
export const ANALYSIS_VIEWER_INFO_AREA_HEIGHT = 176;

export const getAnalysisViewerMapHeight = (
	viewportHeight: number,
	titleBarHeight: number,
): number =>
	viewportHeight -
	titleBarHeight -
	ANALYSIS_VIEWER_INFO_AREA_HEIGHT;