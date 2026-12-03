import type { GridColumnVisibilityModel } from "@mui/x-data-grid-pro";
import { atom, useAtom, useAtomValue, useSetAtom } from "jotai";
import { Point } from "pixi.js";
import {
	type Dispatch,
	type SetStateAction,
	useCallback,
	useEffect,
	useRef,
} from "react";

import { useAnalysisMapClickedStatus } from "~/features/analysis-viewer/core/hooks/useMapClickedStatus";
import { useAnalysisMapSelectionStatus } from "~/features/analysis-viewer/core/hooks/useMapSelectionStatus";
import { useAnalysisResultName } from "~/features/analysis-viewer/core/hooks/useResultName";
import { useAnalysisSelectedDefect } from "~/features/analysis-viewer/core/hooks/useSelectedDefect";
import {
	useAnalysisMfovnoForSEMImage,
	useAnalysisSfovnoForSEMImage,
} from "~/features/analysis-viewer/map-data/hooks";
import { useSFovListOfDisplayedMFovAtAllTime } from "~/features/analysis-viewer/map/hooks/useMapSFovs";
import type { Pagination, Sort } from "~/features/job-manager-info/types";
import {
	toPagingQueryParam,
	toSQLFilter,
} from "~/features/misc/types/pagingQueryParam";

import { atomWithReset } from "jotai/utils";
import { getFov } from "~/features/s-fov-list/api/getFov";
import type { Fov } from "~/features/s-fov-list/types/index";
import { useAnalysisFovFilter } from "./useFovFilter";

export const analysisSelectedFovAtom = atomWithReset<Fov | undefined>(
	undefined,
);
export const analysisFovListAtom = atom<Fov[]>([]);
const totalAtom = atom(0);
const paginationAtom = atom<Pagination>({ pageSize: 10000, page: 0 });
const sortAtom = atom<Sort[]>([]);
const columnVisibilityModelAtom = atom<GridColumnVisibilityModel | undefined>(
	undefined,
);

interface UseFovList {
	total: number;
	fovList: Fov[];
	pagination: Pagination;
	selectedFov: Fov | undefined;
	getFovByFovNo: (mFovNo: number, sFovNo: number) => Fov | undefined;
}

export const useAnalysisFovList = (): UseFovList => {
	const fovList = useAtomValue(analysisFovListAtom);
	const total = useAtomValue(totalAtom);
	const selectedFov = useAtomValue(analysisSelectedFovAtom);
	const pagination = useAtomValue(paginationAtom);

	const getFovByFovNo = useCallback(
		(mFovNo: number, sFovNo: number): Fov | undefined => {
			return fovList.find((f) => f.mfovno === mFovNo && f.sfovno === sFovNo);
		},
		[fovList],
	);

	return {
		fovList,
		total,
		pagination,
		selectedFov,
		getFovByFovNo,
	};
};

interface UseDefaultSelectedSFov {
	/** sFOV選択中か否か */
	hasSelectedSFov: boolean;
	/** sFOV選択初期化処理(選択中の場合は何もしない) */
	initSelectedSFov: (defaultSFov: Fov | undefined) => void;
}
// sFOV選択初期化用フック
export const useAnalysisDefaultSelectedSFov = (): UseDefaultSelectedSFov => {
	const fovList = useAtomValue(analysisFovListAtom);
	const [selectedFov, setSelectedFov] = useAtom(analysisSelectedFovAtom);
	const { selectedDefect } = useAnalysisSelectedDefect();
	const { setMfovnoForSEMImage } = useAnalysisMfovnoForSEMImage();
	const { setSfovnoForSEMImage } = useAnalysisSfovnoForSEMImage();
	const { setSelectedChipIndex } = useAnalysisMapSelectionStatus();

	const hasSelectedSFov =
		fovList.length === 0 || selectedDefect != null || selectedFov != null;
	const initSelectedSFov = (defaultSFov: Fov | undefined) => {
		if (hasSelectedSFov) return;
		if (defaultSFov != null && selectedFov == null) {
			// Fov未選択の場合は初回のみDefault選択Fovを選択状態にする。
			// 見つからない場合はリストの先頭を選択状態にする。
			// (初回以外はMap画面やsFOVリスト上でのsFOV選択に従う。)
			const firstFov =
				fovList.find(
					(fov) =>
						fov.mfovno === defaultSFov.mfovno &&
						fov.sfovno === defaultSFov.sfovno &&
						fov.indexX === defaultSFov.indexX &&
						fov.indexY === defaultSFov.indexY,
				) ?? fovList[0];
			setSelectedFov(firstFov);
			setMfovnoForSEMImage(firstFov.mfovno);
			setSfovnoForSEMImage(firstFov.sfovno);
			// Map部全体およびMap部WaferMapレベルで使用する選択Chipをセット
			setSelectedChipIndex(new Point(firstFov.indexX, firstFov.indexY));
		} else if (defaultSFov == null && selectedFov == null) {
			// Fov未選択で、Default選択Fovが未指定の場合は先頭Fovを選択状態にする。
			setSelectedFov(fovList[0]);
			setMfovnoForSEMImage(fovList[0].mfovno);
			setSfovnoForSEMImage(fovList[0].sfovno);
			setSelectedChipIndex(new Point(fovList[0].indexX, fovList[0].indexY));
		}
	};
	return { hasSelectedSFov, initSelectedSFov };
};

interface UseSetFovList {
	setPagination: Dispatch<SetStateAction<Pagination>>;
	sort: Sort[];
	setSort: Dispatch<SetStateAction<Sort[]>>;
	columnVisibilityModel: GridColumnVisibilityModel | undefined;
	setColumnVisibilityModel: Dispatch<
		SetStateAction<GridColumnVisibilityModel | undefined>
	>;
	setSelectedFovImageId: (index: number) => void;
	setFetchedFovList: () => (() => void) | undefined;
	setFovList: (newFovList: Fov[]) => void;
	resetResultFovState: () => void;
}

export const useSetAnalysisSFovList = (): UseSetFovList => {
	const [fovList, setFovList] = useAtom(analysisFovListAtom);
	const setSelectedFov = useSetAtom(analysisSelectedFovAtom);
	const setTotal = useSetAtom(totalAtom);
	const [pagination, setPagination] = useAtom(paginationAtom);
	const [sort, setSort] = useAtom(sortAtom);
	const [columnVisibilityModel, setColumnVisibilityModel] = useAtom(
		columnVisibilityModelAtom,
	);
	const { setMfovnoForSEMImage } = useAnalysisMfovnoForSEMImage();
	const { setSfovnoForSEMImage } = useAnalysisSfovnoForSEMImage();

	const { resultName } = useAnalysisResultName();
	const { filter, filterColumns } = useAnalysisFovFilter();
	const { setSelectedChipIndex } = useAnalysisMapSelectionStatus();
	const { setClickedPoint } = useAnalysisMapClickedStatus();
	const { sFovListOfDisplayedMFovAtAllTime } =
		useSFovListOfDisplayedMFovAtAllTime();
	const requestControllerRef = useRef<AbortController>();
	const requestIdRef = useRef(0);
	const resetResultFovState = useCallback(() => {
		setFovList([]);
		setTotal(0);
		setSelectedFov(undefined);
	}, [setFovList, setSelectedFov, setTotal]);
	const query = toPagingQueryParam(
		pagination,
		sort,
		toSQLFilter(filter, filterColumns),
	);
	const requestParamsRef = useRef({ resultName, query });
	requestParamsRef.current = { resultName, query };

	useEffect(
		() => () => {
			requestIdRef.current += 1;
			requestControllerRef.current?.abort();
			requestControllerRef.current = undefined;
		},
		[],
	);

	// sFov選択時の設定処理(統合Viewer/ProgressMonitor)
	const setSelectedFovImageId = useCallback(
		(imageId: number): void => {
			const newSelectedFov =
				fovList.find((fov) => fov.imageid === imageId) ??
				sFovListOfDisplayedMFovAtAllTime.find((fov) => fov.imageid === imageId);
			if (newSelectedFov == null) return;
			setSelectedFov(newSelectedFov);
			setMfovnoForSEMImage(newSelectedFov.mfovno);
			setSfovnoForSEMImage(newSelectedFov.sfovno);
			// Map部全体およびMap部WaferMapレベルで使用する選択Chipをセット
			setClickedPoint(undefined);
			// mFOVMapレベルで使用する選択Chipをセット
			setSelectedChipIndex(
				new Point(newSelectedFov.indexX, newSelectedFov.indexY),
			);
		},
		[
			fovList,
			sFovListOfDisplayedMFovAtAllTime,
			setClickedPoint,
			setMfovnoForSEMImage,
			setSelectedChipIndex,
			setSelectedFov,
			setSfovnoForSEMImage,
		],
	);

	const setFetchedFovList = useCallback(() => {
		if (resultName.length === 0) return;
		requestControllerRef.current?.abort();
		const controller = new AbortController();
		const requestId = ++requestIdRef.current;
		requestControllerRef.current = controller;
		const isCurrentRequest = () =>
			requestIdRef.current === requestId &&
			requestControllerRef.current === controller &&
			!controller.signal.aborted &&
			requestParamsRef.current.resultName === resultName &&
			requestParamsRef.current.query === query;

		getFov(resultName, query, controller.signal)
			.then((res) => {
				if (!isCurrentRequest()) return;
				res.total != null && setTotal(res.total);
				res.fovs != null && setFovList(res.fovs);
			})
			.catch((error) => {
				if (error.name === "AbortError" || !isCurrentRequest()) return;
				console.error("getFov fetch fail.", error);
			})
			.finally(() => {
				if (isCurrentRequest()) requestControllerRef.current = undefined;
			});
		return () => {
			if (requestControllerRef.current !== controller) return;
			requestIdRef.current += 1;
			controller.abort();
			requestControllerRef.current = undefined;
		};
	}, [resultName, query, setTotal, setFovList]);

	return {
		setPagination,
		sort,
		setSort,
		columnVisibilityModel,
		setColumnVisibilityModel,
		setSelectedFovImageId,
		setFetchedFovList,
		setFovList,
		resetResultFovState,
	};
};
