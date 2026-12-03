import { afterEach, describe, expect, test } from "vitest";

import { analysisDefectHistogramQueryService } from "~/features/analysis-viewer/defect-histogram/hooks/defectHistogramQueryService";
import { defectHistogramQueryService } from "~/features/defect-histogram/hooks/defectHistogramQueryService";
import type { DefectHistogramRangeRequest } from "~/features/defect-histogram/types";

let testCase = 0;

describe("Analysis Viewer histogram query state", () => {
	afterEach(() => {
		testCase += 1;
	});

	test("range request generation is isolated from Integrated Viewer", () => {
		const id = `analysis-isolation-${testCase}`;
		const request: DefectHistogramRangeRequest = {
			field: "defectId",
			lower: 1,
			upper: 10,
		};
		const changedRequest = { ...request, lower: 2 };

		const integratedGeneration = defectHistogramQueryService.prepareRange(
			id,
			request,
		);
		const analysisGeneration = analysisDefectHistogramQueryService.prepareRange(
			id,
			request,
		);
		const latestAnalysisGeneration =
			analysisDefectHistogramQueryService.prepareRange(id, changedRequest);

		expect(
			defectHistogramQueryService.isLatestRange(
				id,
				request,
				integratedGeneration,
			),
		).toBe(true);
		expect(
			analysisDefectHistogramQueryService.isLatestRange(
				id,
				request,
				analysisGeneration,
			),
		).toBe(false);
		expect(
			analysisDefectHistogramQueryService.isLatestRange(
				id,
				changedRequest,
				latestAnalysisGeneration,
			),
		).toBe(true);
	});
});
