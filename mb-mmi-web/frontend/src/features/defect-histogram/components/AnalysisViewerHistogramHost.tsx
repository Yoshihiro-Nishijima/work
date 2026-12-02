import { HTTPError } from "ky";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
	AnalysisViewerHistogramFeatureProvider,
	useAnalysisViewerHistogramProvider,
} from "../providers/AnalysisViewerHistogramFeatureProvider";
import type {
	DefectFilterCondition,
	SnapshotPreparationStatus,
	SnapshotReference,
} from "../types/analysisViewerHistogram";
import { ValueRangeFilterList } from "./ValueRangeFilterList";

type Props = {
	resultName: string;
};

const waitForProgress = (signal: AbortSignal): Promise<void> =>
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

const isExpectedCancel = (error: unknown): boolean =>
	error instanceof HTTPError && error.response.status === 404;

const cancelSnapshotJob = (
	provider: ReturnType<typeof useAnalysisViewerHistogramProvider>,
	jobId: string,
): void => {
	void provider.cancelSnapshot(jobId).catch((error: unknown) => {
		if (!isExpectedCancel(error)) {
			console.error("Failed to cancel histogram snapshot job.", error);
		}
	});
};

const SnapshotBoundHistogramList = ({ resultName }: Props): JSX.Element => {
	const provider = useAnalysisViewerHistogramProvider();
	const [snapshot, setSnapshot] = useState<SnapshotReference | null>(null);
	const [snapshotStatus, setSnapshotStatus] =
		useState<SnapshotPreparationStatus>("idle");
	const [snapshotError, setSnapshotError] = useState<string | null>(null);
	const [reloadSequence, setReloadSequence] = useState(0);
	const previousReloadSequence = useRef(0);
	const filterConditions = useMemo<readonly DefectFilterCondition[]>(
		() => [],
		[],
	);

	const reloadSnapshot = useCallback(() => {
		setReloadSequence((current) => current + 1);
	}, []);

	useEffect(() => {
		const controller = new AbortController();
		let activeJobId: string | null = null;
		const forceRefresh = reloadSequence !== previousReloadSequence.current;
		previousReloadSequence.current = reloadSequence;

		if (resultName.length === 0) {
			setSnapshot(null);
			setSnapshotStatus("idle");
			setSnapshotError(null);
			return () => controller.abort();
		}

		setSnapshot(null);
		setSnapshotStatus("preparing");
		setSnapshotError(null);

		void (async () => {
			const preparation = await provider.prepareSnapshot(
				{ resultName, forceRefresh },
				controller.signal,
			);
			if (controller.signal.aborted) {
				if (preparation.kind === "creating") {
					cancelSnapshotJob(provider, preparation.jobId);
				}
				return null;
			}
			if (preparation.kind === "ready") return preparation.snapshot;

			activeJobId = preparation.jobId;
			while (true) {
				const progress = await provider.getSnapshotProgress(
					preparation.jobId,
					controller.signal,
				);
				switch (progress.status) {
					case "COMPLETED": {
						activeJobId = null;
						return provider.getSnapshotForJob(
							preparation.jobId,
							controller.signal,
						);
					}
					case "FAILED":
						throw new Error(
							progress.error?.message ??
								"Histogram snapshot preparation failed.",
						);
					case "CANCELED":
						throw new Error("Histogram snapshot preparation was canceled.");
					case "PROCESSING":
						await waitForProgress(controller.signal);
						break;
				}
			}
		})()
			.then((nextSnapshot) => {
				if (controller.signal.aborted) return;
				setSnapshot(nextSnapshot);
				setSnapshotStatus("ready");
			})
			.catch((error: unknown) => {
				if (controller.signal.aborted) return;
				setSnapshotError(
					error instanceof Error
						? error.message
						: "Histogram snapshot preparation failed.",
				);
				setSnapshotStatus("error");
			});

		return () => {
			controller.abort();
			if (activeJobId != null) {
				cancelSnapshotJob(provider, activeJobId);
			}
		};
	}, [provider, reloadSequence, resultName]);

	return (
		<ValueRangeFilterList
			resultName={resultName}
			snapshot={snapshot}
			snapshotStatus={snapshotStatus}
			snapshotError={snapshotError}
			filterConditions={filterConditions}
			categoryConditions={null}
			conditionVersion={0}
			onSnapshotReload={reloadSnapshot}
		/>
	);
};

export const AnalysisViewerHistogramHost = ({
	resultName,
}: Props): JSX.Element => (
	<AnalysisViewerHistogramFeatureProvider>
		<SnapshotBoundHistogramList resultName={resultName} />
	</AnalysisViewerHistogramFeatureProvider>
);
