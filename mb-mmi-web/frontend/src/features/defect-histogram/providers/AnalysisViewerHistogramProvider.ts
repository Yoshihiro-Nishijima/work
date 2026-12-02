import {
	cancelHistogramSnapshot,
	getHistogramSnapshotForJob,
	getHistogramSnapshotProgress,
	postAnalysisViewerHistogram,
	prepareHistogramSnapshot,
} from "../api/analysisViewerHistogram";
import type {
	DefectHistogramQuery,
	DefectHistogramResult,
	HistogramSnapshotJobProgressResponse,
	PrepareHistogramSnapshotRequest,
	PrepareHistogramSnapshotResponse,
	SnapshotReference,
} from "../types/analysisViewerHistogram";

export interface AnalysisViewerHistogramProvider {
	getHistogram(
		query: DefectHistogramQuery,
		signal?: AbortSignal,
	): Promise<DefectHistogramResult>;
	prepareSnapshot(
		request: PrepareHistogramSnapshotRequest,
		signal?: AbortSignal,
	): Promise<PrepareHistogramSnapshotResponse>;
	getSnapshotProgress(
		jobId: string,
		signal?: AbortSignal,
	): Promise<HistogramSnapshotJobProgressResponse>;
	getSnapshotForJob(
		jobId: string,
		signal?: AbortSignal,
	): Promise<SnapshotReference>;
	cancelSnapshot(jobId: string, signal?: AbortSignal): Promise<void>;
}

export class BackendAnalysisViewerHistogramProvider
	implements AnalysisViewerHistogramProvider
{
	getHistogram(
		query: DefectHistogramQuery,
		signal?: AbortSignal,
	): Promise<DefectHistogramResult> {
		return postAnalysisViewerHistogram(
			query.snapshot,
			{
				field: query.field,
				filterConditions: query.conditions.filterConditions,
				categoryConditions: query.conditions.categoryConditions,
				sliderConditions: query.conditions.sliderConditions,
			},
			signal,
		);
	}

	prepareSnapshot(
		request: PrepareHistogramSnapshotRequest,
		signal?: AbortSignal,
	): Promise<PrepareHistogramSnapshotResponse> {
		return prepareHistogramSnapshot(request, signal);
	}

	async getSnapshotProgress(
		jobId: string,
		signal?: AbortSignal,
	): Promise<HistogramSnapshotJobProgressResponse> {
		return getHistogramSnapshotProgress(jobId, signal);
	}

	async getSnapshotForJob(
		jobId: string,
		signal?: AbortSignal,
	): Promise<SnapshotReference> {
		const response = await getHistogramSnapshotForJob(jobId, signal);
		return response.snapshot;
	}

	cancelSnapshot(jobId: string, signal?: AbortSignal): Promise<void> {
		return cancelHistogramSnapshot(jobId, signal);
	}
}
