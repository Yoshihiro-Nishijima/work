import { HTTPError } from "ky";

import {
	type AnalysisViewerHistogramProvider,
	BackendAnalysisViewerHistogramProvider,
} from "../providers/AnalysisViewerHistogramProvider";
import type {
	DefectHistogramQuery,
	DefectHistogramResult,
	SnapshotReference,
} from "../types/analysisViewerHistogram";

type ActiveRequest = {
	controller: AbortController;
	generation: number;
};

export type HistogramQueryResult = {
	generation: number;
	result: DefectHistogramResult;
	snapshot: SnapshotReference | null;
};

export class SnapshotPreparationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "SnapshotPreparationError";
	}
}

const isNotFound = (error: unknown): boolean =>
	error instanceof HTTPError && error.response.status === 404;

const waitForNextPoll = (signal: AbortSignal): Promise<void> =>
	new Promise((resolve, reject) => {
		if (signal.aborted) {
			reject(new DOMException("The operation was aborted.", "AbortError"));
			return;
		}

		const timer = setTimeout(() => {
			signal.removeEventListener("abort", onAbort);
			resolve();
		}, 250);
		const onAbort = () => {
			clearTimeout(timer);
			signal.removeEventListener("abort", onAbort);
			reject(new DOMException("The operation was aborted.", "AbortError"));
		};
		signal.addEventListener("abort", onAbort, { once: true });
	});

export class AnalysisViewerHistogramQueryService {
	private readonly activeRequests = new Map<string, ActiveRequest>();
	private readonly generations = new Map<string, number>();
	private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
	private readonly snapshotRefreshes = new Map<
		string,
		Promise<SnapshotReference>
	>();

	constructor(
		private readonly provider: AnalysisViewerHistogramProvider = new BackendAnalysisViewerHistogramProvider(),
	) {}

	request(
		rowId: string,
		query: DefectHistogramQuery,
	): { generation: number; promise: Promise<HistogramQueryResult> } {
		this.cancelRequest(rowId);
		const generation = (this.generations.get(rowId) ?? 0) + 1;
		this.generations.set(rowId, generation);
		const controller = new AbortController();
		this.activeRequests.set(rowId, { controller, generation });

		const promise = this.fetchHistogram(query, controller.signal)
			.then(({ result, snapshot }) => ({ generation, result, snapshot }))
			.finally(() => {
				if (this.activeRequests.get(rowId)?.controller === controller) {
					this.activeRequests.delete(rowId);
				}
			});

		return { generation, promise };
	}

	isCurrent(rowId: string, generation: number): boolean {
		return this.generations.get(rowId) === generation;
	}

	schedule(rowId: string, callback: () => void, delay = 180): void {
		this.cancelScheduled(rowId);
		this.timers.set(
			rowId,
			setTimeout(() => {
				this.timers.delete(rowId);
				callback();
			}, delay),
		);
	}

	cancelScheduled(rowId: string): void {
		const timer = this.timers.get(rowId);
		if (timer != null) clearTimeout(timer);
		this.timers.delete(rowId);
	}

	cancelRequest(rowId: string): void {
		this.cancelScheduled(rowId);
		const request = this.activeRequests.get(rowId);
		if (request != null) {
			request.controller.abort();
			this.activeRequests.delete(rowId);
		}
		this.generations.set(rowId, (this.generations.get(rowId) ?? 0) + 1);
	}

	cancelAll(): void {
		for (const rowId of this.timers.keys()) this.cancelScheduled(rowId);
		for (const rowId of this.activeRequests.keys()) {
			this.cancelRequest(rowId);
		}
	}

	private async fetchHistogram(
		query: DefectHistogramQuery,
		signal: AbortSignal,
	): Promise<{
		result: DefectHistogramResult;
		snapshot: SnapshotReference | null;
	}> {
		try {
			return {
				result: await this.provider.getHistogram(query, signal),
				snapshot: null,
			};
		} catch (error) {
			if (!isNotFound(error) || signal.aborted) throw error;

			let snapshot: SnapshotReference;
			try {
				snapshot = await this.getReplacementSnapshot(query, signal);
			} catch (refreshError) {
				if (signal.aborted) throw refreshError;
				throw new SnapshotPreparationError(
					refreshError instanceof Error
						? refreshError.message
						: "Histogram snapshot preparation failed.",
				);
			}
			let result: DefectHistogramResult;
			try {
				result = await this.provider.getHistogram(
					{ ...query, snapshot },
					signal,
				);
			} catch (retryError) {
				if (isNotFound(retryError) && !signal.aborted) {
					throw new SnapshotPreparationError(
						"Histogram snapshot was not available after recreation.",
					);
				}
				throw retryError;
			}
			return { result, snapshot };
		}
	}

	private getReplacementSnapshot(
		query: DefectHistogramQuery,
		signal: AbortSignal,
	): Promise<SnapshotReference> {
		const existing = this.snapshotRefreshes.get(query.snapshot.snapshotId);
		if (existing != null) return existing;

		const refresh = this.prepareReplacementSnapshot(query.resultName, signal);
		this.snapshotRefreshes.set(query.snapshot.snapshotId, refresh);
		void refresh.catch(() => {
			if (
				signal.aborted &&
				this.snapshotRefreshes.get(query.snapshot.snapshotId) === refresh
			) {
				this.snapshotRefreshes.delete(query.snapshot.snapshotId);
			}
		});
		return refresh;
	}

	private async prepareReplacementSnapshot(
		resultName: string,
		signal: AbortSignal,
	): Promise<SnapshotReference> {
		const preparation = await this.provider.prepareSnapshot(
			{ resultName },
			signal,
		);
		if (preparation.kind === "ready") return preparation.snapshot;

		while (true) {
			const progress = await this.provider.getSnapshotProgress(
				preparation.jobId,
				signal,
			);
			switch (progress.status) {
				case "COMPLETED":
					return this.provider.getSnapshotForJob(preparation.jobId, signal);
				case "FAILED":
					throw new Error(
						progress.error?.message ?? "Histogram snapshot preparation failed.",
					);
				case "CANCELED":
					throw new Error("Histogram snapshot preparation was canceled.");
				case "PROCESSING":
					await waitForNextPoll(signal);
					break;
			}
		}
	}
}
