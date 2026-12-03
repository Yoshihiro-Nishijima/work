// MapAreaのブラウザ内有効サイズを算出
import { atom, useAtomValue } from "jotai";

import { getAnalysisViewerMapHeight } from "~/features/analysis-viewer/core/layouts/analysisViewerLayout";
// import { useLayoutEffect } from 'react' //TODO：useLayoutEffect(途中でのブラウザリサイズ契機)対応時

export { ANALYSIS_VIEWER_MAP_INFO_WIDTH } from "~/features/analysis-viewer/core/layouts/analysisViewerLayout";

export const ANALYSIS_VIEWER_MENU_WIDTH = 57;
// TitleBarの高さ(32px) + Border(1px × 2)
export const ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT = 34;
export const PADDING = 55;

const measuredMapAreaSizeAtom = atom<{
	width?: number;
	height?: number;
}>({});

export const analysisMapAreaWidthAtom = atom(
	(get) =>
		get(measuredMapAreaSizeAtom).width ??
		window.innerWidth - ANALYSIS_VIEWER_MENU_WIDTH,
	(get, set, width: number) => {
		set(measuredMapAreaSizeAtom, {
			...get(measuredMapAreaSizeAtom),
			width,
		});
	},
);

export const analysisMapAreaHeightAtom = atom(
	(get) =>
		get(measuredMapAreaSizeAtom).height ??
		getAnalysisViewerMapHeight(
			window.innerHeight,
			ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT,
		),
	(get, set, height: number) => {
		set(measuredMapAreaSizeAtom, {
			...get(measuredMapAreaSizeAtom),
			height,
		});
	},
);

interface UseMapAreaInfo {
	analysisMapAreaWidth: number;
	analysisMapAreaHeight: number;
}

/** Atomを返すだけだが、コンポーネントから直接Atom参照させないために提供 */
export const useAnalysisMapAreaInfo = (): UseMapAreaInfo => {
	/*
  //TODO:途中でのブラウザリサイズ契機に対応する場合は、こちらの形にする必要あり。
  //     ただし、こちらの処理にした場合、chip選択枠やdefect描画などがずれる(viewport上の座標リサイズが行われない部分がある)
  //     ため、MAP部全体再描画の検討が必要(useChipMapInfo.tsのpixelSizeをリサイズ契機に更新できれば対応できる可能性あり）。
  useLayoutEffect(() => {
    const updateSize = (): void => {
      const mapWidth = window.innerWidth - ANALYSIS_VIEWER_MENU_WIDTH
      const mapHeight = window.innerHeight - ANALYSIS_VIEWER_MAP_TITLEBAR_HEIGHT
      setAnalysisMapAreaWidth(mapWidth)
      setAnalysisMapAreaHeight(mapHeight)
    }

    window.addEventListener('resize', updateSize)
    updateSize()

    return () => { window.removeEventListener('resize', updateSize) }
    // 初回のみ実施（イベントリスナー登録)
  }, [])
  */

	return {
		analysisMapAreaWidth: useAtomValue(analysisMapAreaWidthAtom),
		analysisMapAreaHeight: useAtomValue(analysisMapAreaHeightAtom),
	};
};
