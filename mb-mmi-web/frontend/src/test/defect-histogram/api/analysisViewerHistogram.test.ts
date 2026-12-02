import { describe, expect, it, vi } from "vitest";

import { BackendAnalysisViewerHistogramProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramProvider";
import type {
	DefectHistogramQuery,
	DefectHistogramResult,
} from "~/features/defect-histogram/types/analysisViewerHistogram";
import { ky } from "~/lib/ky";

const histogram: DefectHistogramResult = {
	dataMin: 1,
	dataMax: 10,
	edges: [1, 5, 10],
	counts: [2, 3],
	categories: [],
	matchedCount: 5,
	numericValueCount: 5,
};

describe("BackendAnalysisViewerHistogramProvider", () => {
	it("sends the snapshot reference in both the path and request body", async () => {
		const postSpy = vi.spyOn(ky, "post").mockReturnValue({
			json: () => Promise.resolve(histogram),
		} as ReturnType<typeof ky.post>);
		const query: DefectHistogramQuery = {
			resultName: "result",
			snapshot: {
				snapshotSetId: "snapshot-set",
				snapshotId: "snapshot-id",
			},
			field: "width",
			conditions: {
				filterConditions: [],
				categoryConditions: null,
				sliderConditions: [{ field: "height", lower: 2, upper: 8 }],
			},
			conditionVersion: 3,
		};
		const controller = new AbortController();
		const provider = new BackendAnalysisViewerHistogramProvider();

		await expect(
			provider.getHistogram(query, controller.signal),
		).resolves.toEqual(histogram);
		expect(postSpy).toHaveBeenCalledWith(
			"analysis-viewer/histogram-snapshots/snapshot-id/histogram",
			{
				json: {
					snapshotSetId: "snapshot-set",
					snapshotId: "snapshot-id",
					field: "width",
					filterConditions: [],
					categoryConditions: null,
					sliderConditions: [{ field: "height", lower: 2, upper: 8 }],
				},
				signal: controller.signal,
				timeout: false,
			},
		);
	});
});
