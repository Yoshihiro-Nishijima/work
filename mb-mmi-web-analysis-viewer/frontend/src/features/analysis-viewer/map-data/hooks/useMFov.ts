import { useEffect, useState } from "react";

import { useAnalysisMapSelectionStatus } from "~/features/analysis-viewer/core/hooks/useMapSelectionStatus";
import { useAnalysisResultName } from "~/features/analysis-viewer/core/hooks/useResultName";

import { getMFov } from "~/features/map/api/getMFov";
import type { GetMFovParam, MFov } from "~/features/map/types/index";

interface UseMFov {
	mFovList: MFov[];
	findMFov: (mfovNo: number | undefined) => MFov | undefined;
}

export const useMFov = (): UseMFov => {
	const [mFovList, setMFovList] = useState<MFov[]>([]);
	const { resultName } = useAnalysisResultName();
	const { selectedChipIndex } = useAnalysisMapSelectionStatus();

	const findMFov = (mfovNo: number | undefined): MFov | undefined => {
		const findMFov = mFovList.find((mfov) => {
			return mfov.mfovNo === mfovNo;
		});
		return findMFov;
	};

	useEffect(() => {
		if (resultName.length === 0) return;
		const param: GetMFovParam = {
			resultName,
			chipIndex: selectedChipIndex,
		};
		const controller = new AbortController();
		getMFov(param, controller.signal)
			.then((res) => {
				setMFovList(res);
			})
			.catch((error) => {
				if (error.name === "AbortError") return;
				console.error("getMFov fetch fail.", error);
			});
		return () => {
			controller.abort();
		};
	}, [resultName, selectedChipIndex]);

	return { mFovList, findMFov };
};
