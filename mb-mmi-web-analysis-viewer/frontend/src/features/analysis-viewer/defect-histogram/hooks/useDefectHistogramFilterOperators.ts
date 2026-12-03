import {
	type GridFilterOperator,
	getGridNumericOperators,
} from "@mui/x-data-grid-pro";
import { useCallback, useMemo } from "react";

import { isDefectHistogramField } from "~/features/defect-histogram/types/index";
import { DEFECT_HISTOGRAM_FIELD_REGISTRY } from "~/features/defect-histogram/types/registry";
import { DefectHistogramFilterInput } from "../components/DefectHistogramFilterInput";
import { useAnalysisDefectHistogram } from "./useDefectHistogram";

export const useAnalysisDefectHistogramFilterOperators = (
	fieldHeaderNames: Readonly<Record<string, string>>,
): {
	defectHistogramFilterOperators: GridFilterOperator[];
} => {
	const { addHistogram } = useAnalysisDefectHistogram();
	const openHistogram = useCallback(
		(field: string, item: Parameters<typeof addHistogram>[1]) => {
			if (!isDefectHistogramField(field)) return;
			const fieldLabel = fieldHeaderNames[field];
			if (fieldLabel == null) {
				throw new Error(
					`Missing DataGrid headerName for histogram field: ${field}`,
				);
			}
			addHistogram(field, item, fieldLabel);
		},
		[addHistogram, fieldHeaderNames],
	);
	return {
		defectHistogramFilterOperators: useMemo(() => {
			const allowedOperators = new Set<string>(
				Object.values(DEFECT_HISTOGRAM_FIELD_REGISTRY).flatMap(
					(definition) => definition.allowedOperators,
				),
			);
			return getGridNumericOperators()
				.filter((operator) => allowedOperators.has(operator.value))
				.map((operator) => ({
					...operator,
					InputComponent: DefectHistogramFilterInput,
					InputComponentProps: { onOpenHistogram: openHistogram },
				}));
		}, [openHistogram]),
	};
};
