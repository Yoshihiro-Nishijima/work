import { atom, useAtom } from "jotai";
import { useAtomCallback } from "jotai/utils";
import { useCallback } from "react";
import { useAnalysisSFov } from "~/features/analysis-viewer/map/hooks/useSFov";
import { useAnalysisSfovnoForSEMImage } from "~/features/analysis-viewer/map-data/hooks/useSfovnoForSEMImage";
import { analysisSelectedDefectAtom } from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import { existsCoordAtom } from "~/features/analysis-viewer/s-fov-image/hooks/useSEMImage";
import {
	analysisSelectedFovAtom,
	useAnalysisFovList,
} from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";

/* SFovViewModa表示状態管理 */
const analysisIsSFovViewModalOpenAtom = atom(false);

export interface UseSFovViewModal {
	isSFovViewModalOpen: boolean;
	updateSFovViewModalOpen: (isOpen: boolean) => void;
}

export const useAnalysisSFovViewModal = (): UseSFovViewModal => {
	const { initSFovViewSEMImageInfo } = useAnalysisSfovnoForSEMImage();
	const [isSFovViewModalOpen, setSFovViewModalOpen] = useAtom(
		analysisIsSFovViewModalOpenAtom,
	);
	const { getFovByFovNo } = useAnalysisFovList();

	const { setIsSpecifiedCoordInSelectedSFov } = useAnalysisSFov();

	const setIsSpecifiedCoord = useAtomCallback(
		useCallback(
			(get, _set) => {
				const existsCoord = get(existsCoordAtom);
				if (existsCoord) return;
				const selectedFov = get(analysisSelectedFovAtom);
				if (selectedFov != null) {
					setIsSpecifiedCoordInSelectedSFov(
						selectedFov.indexX,
						selectedFov.indexY,
						selectedFov.coordX,
						selectedFov.coordY,
					);
					return;
				}
				const selectedDefect = get(analysisSelectedDefectAtom);
				if (selectedDefect != null) {
					// Defectが含まれているsFovを取得
					const fov = getFovByFovNo(
						selectedDefect.mFOVno,
						selectedDefect.sFOVno,
					);
					if (fov != null) {
						setIsSpecifiedCoordInSelectedSFov(
							fov.indexX,
							fov.indexY,
							fov.coordX,
							fov.coordY,
						);
					}
				}
			},
			[setIsSpecifiedCoordInSelectedSFov, getFovByFovNo],
		),
	);

	const updateSFovViewModalOpen = (isOpen: boolean): void => {
		if (isOpen) {
			initSFovViewSEMImageInfo();
			setIsSpecifiedCoord();
		}
		setSFovViewModalOpen(isOpen);
	};
	return { isSFovViewModalOpen, updateSFovViewModalOpen };
};
