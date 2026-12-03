import { atom, useAtom } from "jotai";
import { useEffect } from "react";

import { useAnalysisDefect } from "~/features/analysis-viewer/defect-list/hooks/useDefect";
import { useAnalysisSelectedDefect } from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import type { FixedImgDataType } from "~/features/defect-list/types/index";
import { useFixedSizeGridProp } from "./useFixedSizeGridProp";

/* capture-rate-calculator画面のソート順（order） */
const useClippingItemAtom = atom<FixedImgDataType[][]>([]);

export interface UseClippingItem {
	clippingItem: FixedImgDataType[][];
}

export const useAnalysisClippingItem = (): UseClippingItem => {
	const [clippingItem, setClippingItem] = useAtom(useClippingItemAtom);

	const { defectList } = useAnalysisDefect();
	const { selectedDefect } = useAnalysisSelectedDefect();
	const { columnCount } = useFixedSizeGridProp();

	useEffect(() => {
		const mockData: FixedImgDataType[] = [];
		const newImgList: FixedImgDataType[][] = [];
		defectList.forEach((data, idx) => {
			mockData.push({
				id: data.defectId,
				img: data.src,
				coordX: data.coordX,
				coordY: data.coordY,
				abnormality: data.abnormality,
				mFOVNo: data.mFOVno,
				sFOVNo: data.sFOVno,
				selectmode: 0,
				imgborder: 5,
				imgbordercolor:
					data.defectId === selectedDefect?.defectId ? "blue" : "silver",
				chipX: data.chipX,
				chipY: data.chipY,
				No: idx,
			});
			if ((idx + 1) % columnCount === 0) {
				newImgList.push([...mockData]);
				mockData.length = 0;
			}
		});
		if (mockData.length !== 0) {
			newImgList.push([...mockData]);
		}
		setClippingItem(newImgList);
	}, [columnCount, setClippingItem, defectList, selectedDefect?.defectId]);

	return { clippingItem };
};
