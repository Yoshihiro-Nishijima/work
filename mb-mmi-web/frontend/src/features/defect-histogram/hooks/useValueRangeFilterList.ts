import { useAtomValue, useStore } from "jotai";
import { useCallback, useEffect, useMemo, useRef } from "react";

import {
	useAnalysisViewerHistogramListAtom,
	useAnalysisViewerHistogramProvider,
} from "../providers/AnalysisViewerHistogramFeatureProvider";
import {
	createInitialHistogramRows,
	createUnconfiguredHistogramRow,
} from "../state/analysisViewerHistogramList";
import type {
	DefectCategoryCondition,
	DefectFilterCondition,
	DefectHistogramField,
	NumericRange,
	SliderCondition,
	SnapshotReference,
	ValueRangeFilterItemModel,
	ValueRangeFilterListModel,
} from "../types";
import {
	buildDefectHistogramQuery,
	getPriorSliderConditions,
	getRecalculationStartIndex,
} from "../utils/analysisViewerHistogramDomain";
import {
	AnalysisViewerHistogramQueryService,
	type HistogramQueryResult,
	SnapshotPreparationError,
} from "./analysisViewerHistogramQueryService";

export type ValueRangeFilterListActions = {
	selectField: (rowId: string, field: DefectHistogramField | null) => void;
	setSelectedRange: (rowId: string, range: NumericRange) => void;
	addRow: () => void;
	removeRow: (rowId: string) => void;
	clearRows: () => void;
	resetAllRanges: () => void;
	reorderRows: (sourceRowId: string, targetRowId: string) => void;
	reload: () => void;
};

export type UseValueRangeFilterListOptions = {
	resultName: string;
	snapshot: SnapshotReference | null;
	snapshotStatus: ValueRangeFilterListModel["snapshotStatus"];
	snapshotError: string | null;
	filterConditions: readonly DefectFilterCondition[];
	categoryConditions: readonly DefectCategoryCondition[] | null;
	conditionVersion: number;
	onSliderConditionsChange?: (conditions: SliderCondition[]) => void;
	onSnapshotReload?: () => void;
};

export type UseValueRangeFilterListResult = {
	model: ValueRangeFilterListModel;
	actions: ValueRangeFilterListActions;
	isInteractive: boolean;
	sliderConditions: SliderCondition[];
};

const errorMessage = (error: unknown): string =>
	error instanceof Error ? error.message : "Histogram request failed.";

const isAbortError = (error: unknown): boolean =>
	error instanceof Error && error.name === "AbortError";

const updateRow = (
	model: ValueRangeFilterListModel,
	rowId: string,
	update: (row: ValueRangeFilterItemModel) => ValueRangeFilterItemModel,
): ValueRangeFilterListModel => ({
	...model,
	rows: model.rows.map((row) => (row.rowId === rowId ? update(row) : row)),
});

const createSliderCondition = (
	field: DefectHistogramField,
	range: NumericRange,
	dataRange: NumericRange,
): SliderCondition | null =>
	range.lower === dataRange.lower && range.upper === dataRange.upper
		? null
		: { field, ...range };

export const useValueRangeFilterList = ({
	resultName,
	snapshot,
	snapshotStatus,
	snapshotError,
	filterConditions,
	categoryConditions,
	conditionVersion,
	onSliderConditionsChange,
	onSnapshotReload,
}: UseValueRangeFilterListOptions): UseValueRangeFilterListResult => {
	const store = useStore();
	const listAtom = useAnalysisViewerHistogramListAtom();
	const model = useAtomValue(listAtom);
	const provider = useAnalysisViewerHistogramProvider();
	const queryService = useMemo(
		() => new AnalysisViewerHistogramQueryService(provider),
		[provider],
	);
	const recalculationGeneration = useRef(0);
	const pendingSliderRecalculation = useRef<number | null>(null);
	const previousInput = useRef<{
		resultName: string;
		snapshot: SnapshotReference | null;
		snapshotStatus: ValueRangeFilterListModel["snapshotStatus"];
		conditionVersion: number;
	} | null>(null);

	const stopRecalculation = useCallback(() => {
		recalculationGeneration.current += 1;
		queryService.cancelAll();
		pendingSliderRecalculation.current = null;
	}, [queryService]);

	const runFrom = useCallback(
		(startIndex: number) => {
			stopRecalculation();
			const executionGeneration = recalculationGeneration.current;
			void (async () => {
				let currentModel = store.get(listAtom);
				if (
					currentModel.snapshotStatus !== "ready" ||
					currentModel.snapshot == null
				) {
					return;
				}

				for (
					let index = startIndex;
					index < currentModel.rows.length;
					index++
				) {
					if (recalculationGeneration.current !== executionGeneration) return;
					currentModel = store.get(listAtom);
					const row = currentModel.rows[index];
					const rowField = row?.field;
					if (row == null || rowField == null) continue;

					const priorSliderConditions = getPriorSliderConditions(
						currentModel.rows,
						index,
					);
					const query = buildDefectHistogramQuery(
						{
							resultName: currentModel.resultName,
							snapshot: currentModel.snapshot,
							filterConditions,
							categoryConditions,
							conditionVersion: currentModel.conditionVersion,
						},
						row,
						priorSliderConditions,
					);
					if (query == null) continue;

					store.set(listAtom, (current) =>
						updateRow(current, row.rowId, (currentRow) => ({
							...currentRow,
							status: "loading",
							result: null,
							error: null,
							requestGeneration: currentRow.requestGeneration + 1,
						})),
					);
					const request = queryService.request(row.rowId, query);
					try {
						const response: HistogramQueryResult = await request.promise;
						if (
							recalculationGeneration.current !== executionGeneration ||
							!queryService.isCurrent(row.rowId, response.generation)
						) {
							return;
						}
						if (response.snapshot != null) {
							stopRecalculation();
							store.set(listAtom, (current) => ({
								...current,
								snapshot: response.snapshot,
								snapshotStatus: "ready",
								snapshotError: null,
								rows: createInitialHistogramRows(),
							}));
							return;
						}

						store.set(listAtom, (current) =>
							updateRow(current, row.rowId, (currentRow) => {
								const dataMin = response.result.dataMin;
								const dataMax = response.result.dataMax;
								const dataRange =
									response.result.numericValueCount > 0 &&
									dataMin != null &&
									dataMax != null
										? { lower: dataMin, upper: dataMax }
										: null;
								const hasData = dataRange != null;
								const selectedRange =
									dataRange == null
										? null
										: (currentRow.selectedRange ?? dataRange);
								return {
									...currentRow,
									status: hasData ? "ready" : "empty",
									result: response.result,
									dataRange,
									selectedRange,
									sliderCondition:
										selectedRange == null || dataRange == null
											? null
											: createSliderCondition(
													rowField,
													selectedRange,
													dataRange,
												),
									error: null,
								};
							}),
						);
					} catch (error) {
						if (
							recalculationGeneration.current !== executionGeneration ||
							!queryService.isCurrent(row.rowId, request.generation) ||
							isAbortError(error)
						) {
							return;
						}
						if (error instanceof SnapshotPreparationError) {
							stopRecalculation();
							store.set(listAtom, (current) => ({
								...current,
								snapshot: null,
								snapshotStatus: "error",
								snapshotError: error.message,
								rows: createInitialHistogramRows(),
							}));
							return;
						}
						store.set(listAtom, (current) =>
							updateRow(current, row.rowId, (currentRow) => ({
								...currentRow,
								status: "error",
								result: null,
								error: errorMessage(error),
							})),
						);
					}
				}
			})();
		},
		[
			categoryConditions,
			filterConditions,
			listAtom,
			queryService,
			stopRecalculation,
			store,
		],
	);

	useEffect(() => {
		const previous = previousInput.current;
		const snapshotChanged =
			previous == null ||
			previous.snapshot?.snapshotSetId !== snapshot?.snapshotSetId ||
			previous.snapshot?.snapshotId !== snapshot?.snapshotId;
		const resultChanged = previous?.resultName !== resultName;
		const conditionChanged = previous?.conditionVersion !== conditionVersion;
		const statusChanged = previous?.snapshotStatus !== snapshotStatus;
		const externalSnapshotChanged = snapshotChanged || resultChanged;
		const externalStatusChanged = statusChanged || externalSnapshotChanged;

		if (externalSnapshotChanged) {
			stopRecalculation();
		}
		store.set(listAtom, (current) => ({
			...current,
			resultName: resultChanged ? resultName : current.resultName,
			snapshot: externalSnapshotChanged ? snapshot : current.snapshot,
			snapshotStatus: externalStatusChanged
				? snapshotStatus
				: current.snapshotStatus,
			snapshotError: externalStatusChanged
				? snapshotError
				: current.snapshotError,
			conditionVersion,
			rows: externalSnapshotChanged
				? createInitialHistogramRows()
				: current.rows,
		}));
		previousInput.current = {
			resultName,
			snapshot,
			snapshotStatus,
			conditionVersion,
		};

		if (
			snapshotStatus === "ready" &&
			snapshot != null &&
			(snapshotChanged || resultChanged || conditionChanged || statusChanged)
		) {
			runFrom(0);
		}
	}, [
		conditionVersion,
		resultName,
		runFrom,
		snapshot,
		snapshotError,
		snapshotStatus,
		stopRecalculation,
		listAtom,
		store,
	]);

	useEffect(
		() => () => {
			stopRecalculation();
		},
		[stopRecalculation],
	);

	const isInteractive =
		model.snapshotStatus === "ready" && model.snapshot != null;
	const sliderConditions = useMemo(
		() => getPriorSliderConditions(model.rows, model.rows.length),
		[model.rows],
	);

	useEffect(() => {
		onSliderConditionsChange?.(sliderConditions);
	}, [onSliderConditionsChange, sliderConditions]);

	const actions = useMemo<ValueRangeFilterListActions>(
		() => ({
			selectField: (rowId, field) => {
				if (!isInteractive) return;
				const current = store.get(listAtom);
				const rowIndex = current.rows.findIndex((row) => row.rowId === rowId);
				if (rowIndex < 0 || current.rows[rowIndex]?.field === field) return;
				stopRecalculation();
				store.set(listAtom, (modelValue) =>
					updateRow(modelValue, rowId, (row) => ({
						...row,
						field,
						dataRange: null,
						selectedRange: null,
						sliderCondition: null,
						result: null,
						status: field == null ? "unconfigured" : "loading",
						error: null,
					})),
				);
				runFrom(rowIndex);
			},
			setSelectedRange: (rowId, range) => {
				if (!isInteractive) return;
				if (
					!Number.isFinite(range.lower) ||
					!Number.isFinite(range.upper) ||
					range.lower > range.upper
				) {
					throw new RangeError("Selected range must be finite and ordered.");
				}
				const current = store.get(listAtom);
				const rowIndex = current.rows.findIndex((row) => row.rowId === rowId);
				const row = current.rows[rowIndex];
				if (
					rowIndex < 0 ||
					row == null ||
					row.field == null ||
					row.status !== "ready"
				) {
					return;
				}
				const field = row.field;
				const startIndex = getRecalculationStartIndex(
					{ type: "sliderChanged", rowIndex },
					current.rows.length,
				);
				store.set(listAtom, (modelValue) =>
					updateRow(modelValue, rowId, (currentRow) => ({
						...currentRow,
						selectedRange: range,
						sliderCondition:
							currentRow.dataRange == null
								? null
								: createSliderCondition(field, range, currentRow.dataRange),
					})),
				);
				if (startIndex != null) {
					for (const affectedRow of current.rows.slice(startIndex)) {
						queryService.cancelRequest(affectedRow.rowId);
					}
					pendingSliderRecalculation.current =
						pendingSliderRecalculation.current == null
							? startIndex
							: Math.min(pendingSliderRecalculation.current, startIndex);
				}
				if (pendingSliderRecalculation.current != null) {
					queryService.schedule("slider-recalculation", () => {
						const pendingStartIndex = pendingSliderRecalculation.current;
						pendingSliderRecalculation.current = null;
						if (pendingStartIndex != null) runFrom(pendingStartIndex);
					});
				}
			},
			addRow: () => {
				if (!isInteractive) return;
				store.set(listAtom, (current) => ({
					...current,
					rows: [...current.rows, createUnconfiguredHistogramRow()],
				}));
			},
			removeRow: (rowId) => {
				if (!isInteractive) return;
				const current = store.get(listAtom);
				const rowIndex = current.rows.findIndex((row) => row.rowId === rowId);
				if (rowIndex < 0) return;
				stopRecalculation();
				const rows = current.rows.filter((row) => row.rowId !== rowId);
				store.set(listAtom, (modelValue) => ({
					...modelValue,
					rows,
				}));
				const startIndex = getRecalculationStartIndex(
					{ type: "rowRemoved", rowIndex },
					rows.length,
				);
				if (startIndex != null) runFrom(startIndex);
			},
			clearRows: () => {
				if (!isInteractive) return;
				stopRecalculation();
				store.set(listAtom, (current) => ({
					...current,
					rows: [],
				}));
			},
			resetAllRanges: () => {
				if (!isInteractive) return;
				const current = store.get(listAtom);
				if (
					!current.rows.some(
						(row) =>
							row.dataRange != null &&
							(row.selectedRange?.lower !== row.dataRange.lower ||
								row.selectedRange?.upper !== row.dataRange.upper),
					)
				) {
					return;
				}
				stopRecalculation();
				store.set(listAtom, (modelValue) => ({
					...modelValue,
					rows: modelValue.rows.map((row) =>
						row.dataRange == null || row.field == null
							? row
							: {
									...row,
									selectedRange: row.dataRange,
									sliderCondition: null,
								},
					),
				}));
				const startIndex = getRecalculationStartIndex(
					{ type: "allRangesReset" },
					current.rows.length,
				);
				if (startIndex != null) runFrom(startIndex);
			},
			reorderRows: (sourceRowId, targetRowId) => {
				if (!isInteractive || sourceRowId === targetRowId) return;
				const current = store.get(listAtom);
				const sourceIndex = current.rows.findIndex(
					(row) => row.rowId === sourceRowId,
				);
				const targetIndex = current.rows.findIndex(
					(row) => row.rowId === targetRowId,
				);
				if (sourceIndex < 0 || targetIndex < 0) return;
				stopRecalculation();
				const rows = [...current.rows];
				const [moved] = rows.splice(sourceIndex, 1);
				if (moved == null) return;
				rows.splice(targetIndex, 0, moved);
				store.set(listAtom, (modelValue) => ({
					...modelValue,
					rows,
				}));
				const startIndex = getRecalculationStartIndex(
					{ type: "rowsReordered" },
					rows.length,
				);
				if (startIndex != null) runFrom(startIndex);
			},
			reload: () => {
				const current = store.get(listAtom);
				if (current.snapshotStatus === "error") {
					onSnapshotReload?.();
					return;
				}
				if (isInteractive) runFrom(0);
			},
		}),
		[
			isInteractive,
			listAtom,
			onSnapshotReload,
			queryService.cancelRequest,
			queryService.schedule,
			runFrom,
			stopRecalculation,
			store,
		],
	);

	return useMemo(
		() => ({ model, actions, isInteractive, sliderConditions }),
		[actions, isInteractive, model, sliderConditions],
	);
};
