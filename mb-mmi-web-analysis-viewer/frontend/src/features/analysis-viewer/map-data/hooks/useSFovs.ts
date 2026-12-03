import { atom, useAtom } from "jotai";
import { useEffect } from "react";

import { useAnalysisResultName } from "~/features/analysis-viewer/core/hooks/useResultName";

import { getSFovs } from "~/features/map/api/getSFovs";
import type { SFov } from "~/features/map/types/index";

const sFovListAtom = atom<SFov[] | undefined>(undefined);

interface UseSFovs {
	sFovList: SFov[] | undefined;
}

export const useAnalysisSFovs = (): UseSFovs => {
	const [sFovList, setSFovList] = useAtom(sFovListAtom);
	const { resultName } = useAnalysisResultName();

	useEffect(() => {
		if (resultName.length === 0) return;

		const controller = new AbortController();
		getSFovs(resultName, controller.signal)
			.then((res) => {
				setSFovList(res);
			})
			.catch((error) => {
				if (error.name === "AbortError") return;
				console.error("getMFov fetch fail.", error);
			});
		return () => {
			controller.abort();
		};
	}, [resultName, setSFovList]);

	return { sFovList };
};
