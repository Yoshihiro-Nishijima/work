import { ky } from "~/lib/ky";

import type {
	DefectHistogramApiRequest,
	DefectHistogramResult,
	GetHistogramSnapshotResponse,
	HistogramSnapshotJobProgressResponse,
	PrepareHistogramSnapshotRequest,
	PrepareHistogramSnapshotResponse,
	SnapshotReference,
} from "../types/analysisViewerHistogram";

const snapshotPath = "analysis-viewer/histogram-snapshots";

export const prepareHistogramSnapshot = (
	request: PrepareHistogramSnapshotRequest,
	signal?: AbortSignal,
): Promise<PrepareHistogramSnapshotResponse> =>
	ky
		.post(snapshotPath, { json: request, signal, timeout: false })
		.json<PrepareHistogramSnapshotResponse>();

export const getHistogramSnapshotProgress = (
	jobId: string,
	signal?: AbortSignal,
): Promise<HistogramSnapshotJobProgressResponse> =>
	ky
		.get(`${snapshotPath}/${encodeURIComponent(jobId)}/progress`, {
			signal,
			timeout: false,
		})
		.json<HistogramSnapshotJobProgressResponse>();

export const getHistogramSnapshotForJob = (
	jobId: string,
	signal?: AbortSignal,
): Promise<GetHistogramSnapshotResponse> =>
	ky
		.get(`${snapshotPath}/jobs/${encodeURIComponent(jobId)}/snapshot`, {
			signal,
			timeout: false,
		})
		.json<GetHistogramSnapshotResponse>();

export const cancelHistogramSnapshot = (
	jobId: string,
	signal?: AbortSignal,
): Promise<void> =>
	ky
		.post(`${snapshotPath}/${encodeURIComponent(jobId)}/cancel`, {
			signal,
			timeout: false,
		})
		.then(() => undefined);

export const postAnalysisViewerHistogram = (
	snapshot: SnapshotReference,
	request: Omit<DefectHistogramApiRequest, "snapshotId" | "snapshotSetId">,
	signal?: AbortSignal,
): Promise<DefectHistogramResult> =>
	ky
		.post(
			`${snapshotPath}/${encodeURIComponent(snapshot.snapshotId)}/histogram`,
			{
				json: {
					...request,
					snapshotSetId: snapshot.snapshotSetId,
					snapshotId: snapshot.snapshotId,
				},
				signal,
				timeout: false,
			},
		)
		.json<DefectHistogramResult>();
