import { useAtomValue } from "jotai";
import { useCallback, useEffect, useState } from "react";
import type { DefectRecord } from "~/features/defect-list/types";
import { useAnalysisResultName } from "~/features/analysis-viewer/core/hooks/useResultName";
import { analysisSelectedDefectAtom } from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import { getFovInfo } from "~/features/recipe/api/getFovInfo";
import type { modeFov } from "~/features/recipe/types";
import { useAnalysisFovList } from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

// SFov付帯情報を取得
export const useSFovInfo = (): modeFov | undefined => {
	const [fov, setFov] = useState<modeFov>();
	const { resultName } = useAnalysisResultName();
	const { selectedFov } = useAnalysisFovList();
	const selectedDefect = useAtomValue(analysisSelectedDefectAtom);

	// 選択条件からsFOV情報取得対象の fovNo(mFovNo, sFovNo) を取得
	const getFovNos = useCallback(
		(
			selectedDefect?: DefectRecord,
			selectedFov?: Fov,
		): { mFovNo: number; sFovNo: number } | undefined => {
			if (selectedDefect != null) {
				return { mFovNo: selectedDefect.mFOVno, sFovNo: selectedDefect.sFOVno };
			}
			if (selectedFov != null) {
				return { mFovNo: selectedFov.mfovno, sFovNo: selectedFov.sfovno };
			}
			return undefined;
		},
		[],
	);
	const fovNos = getFovNos(selectedDefect, selectedFov);

	useEffect(() => {
		if (resultName.length === 0) return;

		if (fovNos == null) {
			setFov(undefined);
			return;
		}
		if (fovNos.mFovNo === 0 || fovNos.sFovNo === 0) return;
		if (
			fov != null &&
			fov.mfovNo === fovNos.mFovNo &&
			fov.sfovNo === fovNos.sFovNo
		) {
			return;
		}

		const controller = new AbortController();
		getFovInfo({ resultName, ...fovNos }, controller.signal)
			.then(setFov)
			.catch((error) => {
				if (error.name === "AbortError") return;
				console.error("getFovInfo fetch fail.", error);
			});

		return () => {
			controller.abort();
		};
	}, [resultName, fovNos, fov]);

	return fov;
};
