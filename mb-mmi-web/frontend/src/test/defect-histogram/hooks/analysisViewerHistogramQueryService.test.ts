import { HTTPError } from "ky";
import { describe, expect, it, vi } from "vitest";

import { AnalysisViewerHistogramQueryService } from "~/features/defect-histogram/hooks/analysisViewerHistogramQueryService";
import type { AnalysisViewerHistogramProvider } from "~/features/defect-histogram/providers/AnalysisViewerHistogramProvider";
import type {
	DefectHistogramQuery,
	DefectHistogramResult,
	SnapshotReference,
} from "~/features/defect-histogram/types/analysisViewerHistogram";

const originalSnapshot: SnapshotReference = {
	snapshotSetId: "set-old",
	snapshotId: "snapshot-old",
};
const replacementSnapshot: SnapshotReference = {
	snapshotSetId: "set-new",
	snapshotId: "snapshot-new",
};
const query: DefectHistogramQuery = {
	resultName: "result",
	snapshot: originalSnapshot,
	field: "width",
	conditions: {
		filterConditions: [],
		categoryConditions: null,
		sliderConditions: [],
	},
	conditionVersion: 0,
};
const result: DefectHistogramResult = {
	dataMin: 1,
	dataMax: 3,
	edges: [1, 2, 3],
	counts: [1, 2],
	categories: [],
	matchedCount: 3,
	numericValueCount: 3,
};

const createProvider = (): AnalysisViewerHistogramProvider => ({
	getHistogram: vi.fn(async () => result),
	prepareSnapshot: vi.fn(async () => ({
		kind: "ready" as const,
		snapshot: replacementSnapshot,
	})),
	getSnapshotProgress: vi.fn(),
	getSnapshotForJob: vi.fn(),
	cancelSnapshot: vi.fn(),
});

const notFoundError = (): HTTPError =>
	new HTTPError(
		new Response(null, { status: 404 }),
		new Request("http://localhost/histogram"),
		{
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		},
	);

describe("AnalysisViewerHistogramQueryService", () => {
	it("recreates an expired snapshot and retries the histogram once", async () => {
		const provider = createProvider();
		vi.mocked(provider.getHistogram)
			.mockRejectedValueOnce(notFoundError())
			.mockResolvedValueOnce(result);
		const service = new AnalysisViewerHistogramQueryService(provider);

		const request = service.request("row-1", query);
		await expect(request.promise).resolves.toEqual({
			generation: request.generation,
			result,
			snapshot: replacementSnapshot,
		});

		expect(provider.prepareSnapshot).toHaveBeenCalledOnce();
		expect(provider.getHistogram).toHaveBeenNthCalledWith(
			1,
			query,
			expect.any(AbortSignal),
		);
		expect(provider.getHistogram).toHaveBeenNthCalledWith(
			2,
			{ ...query, snapshot: replacementSnapshot },
			expect.any(AbortSignal),
		);
	});

	it("shares the one-time refresh for concurrent requests using the expired snapshot", async () => {
		const provider = createProvider();
		vi.mocked(provider.getHistogram)
			.mockRejectedValueOnce(notFoundError())
			.mockRejectedValueOnce(notFoundError())
			.mockResolvedValue(result);
		const service = new AnalysisViewerHistogramQueryService(provider);

		const first = service.request("row-1", query);
		const second = service.request("row-2", query);
		await expect(
			Promise.all([first.promise, second.promise]),
		).resolves.toHaveLength(2);

		expect(provider.prepareSnapshot).toHaveBeenCalledOnce();
		expect(provider.getHistogram).toHaveBeenCalledTimes(4);
	});

	it("rejects a failed replacement snapshot job with its backend message", async () => {
		const provider = createProvider();
		vi.mocked(provider.getHistogram).mockRejectedValueOnce(notFoundError());
		vi.mocked(provider.prepareSnapshot).mockResolvedValueOnce({
			kind: "creating",
			jobId: "job-1",
		});
		vi.mocked(provider.getSnapshotProgress).mockResolvedValueOnce({
			jobId: "job-1",
			status: "FAILED",
			stage: "COPYING",
			progress: 25,
			error: { code: "copy_failed", message: "Snapshot copy failed." },
		});
		const service = new AnalysisViewerHistogramQueryService(provider);

		await expect(service.request("row-1", query).promise).rejects.toThrow(
			"Snapshot copy failed.",
		);
		expect(provider.getHistogram).toHaveBeenCalledOnce();
	});
});
