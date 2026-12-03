import { useSetAnalysisSFovList } from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";

import { useAnalysisSelectedDefect } from "./useSelectedDefect";

interface UseMapSelectedSFov {
	updateSelectedSFov: (imageid: number) => void;
}

export const useAnalysisMapSelectedSFov = (): UseMapSelectedSFov => {
	const { setSelectedDefect } = useAnalysisSelectedDefect();
	const { setSelectedFovImageId } = useSetAnalysisSFovList();

	// MapでsFOVを選択した場合に実行する処理
	const updateSelectedSFov = (imageid: number): void => {
		setSelectedFovImageId(imageid);
		setSelectedDefect(undefined); // sFOV選択時はdefect選択解除
	};
	return {
		updateSelectedSFov,
	};
};
