import { atom, useAtom } from "jotai";
import { useAtomCallback } from "jotai/utils";
import { Point } from "pixi.js";
import { type Dispatch, type SetStateAction, useCallback } from "react";
import { useAnalysisMapSelectionStatus } from "~/features/analysis-viewer/core/hooks/useMapSelectionStatus";
import { analysisSelectedDefectAtom } from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import { analysisSelectedFovAtom } from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import { useAnalysisMfovnoForSEMImage } from "./useMfovnoForSEMImage";

const sfovnoAtom = atom<number | undefined>(undefined);

interface UseSfovnoForSEMImage {
	sfovnoForSEMImage: number | undefined;
	setSfovnoForSEMImage: Dispatch<SetStateAction<number | undefined>>;
	initSFovViewSEMImageInfo: () => void;
}

export const useAnalysisSfovnoForSEMImage = (): UseSfovnoForSEMImage => {
	const [sfovnoForSEMImage, setSfovnoForSEMImage] = useAtom(sfovnoAtom);
	const { setMfovnoForSEMImage } = useAnalysisMfovnoForSEMImage();
	const { setSelectedChipIndex } = useAnalysisMapSelectionStatus();

	const initSFovViewSEMImageInfo = useAtomCallback(
		useCallback(
			(get, set) => {
				if (get(sfovnoAtom) != null) return;
				const selectedFov = get(analysisSelectedFovAtom);
				if (selectedFov != null) {
					set(sfovnoAtom, selectedFov.sfovno);
					return;
				}
				const selectedDefect = get(analysisSelectedDefectAtom);
				if (selectedDefect == null) return;
				setMfovnoForSEMImage(selectedDefect.mFOVno);
				set(sfovnoAtom, selectedDefect.sFOVno);
				setSelectedChipIndex(
					new Point(selectedDefect?.chipX, selectedDefect?.chipY),
				);
			},
			[setMfovnoForSEMImage, setSelectedChipIndex],
		),
	);

	return { sfovnoForSEMImage, setSfovnoForSEMImage, initSFovViewSEMImageInfo };
};
