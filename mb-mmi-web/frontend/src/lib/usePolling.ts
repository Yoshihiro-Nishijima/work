import { useCallback, useRef } from "react";

export interface UsePolling {
	start: (
		fn: (signal: AbortSignal) => Promise<void>,
		intervalMs?: number,
	) => void;
	stop: () => void;
}

export function usePolling(): UsePolling {
	const abortRef = useRef<AbortController | null>(null);
	const timerRef = useRef<number | null>(null);

	const clearTimer = useCallback(() => {
		if (timerRef.current != null) {
			window.clearTimeout(timerRef.current);
			timerRef.current = null;
		}
	}, []);

	const stop = useCallback(() => {
		clearTimer();
		abortRef.current?.abort();
		abortRef.current = null;
	}, [clearTimer]);

	const start = useCallback(
		(fn: (signal: AbortSignal) => Promise<void>, intervalMs = 10000) => {
			stop();
			abortRef.current = new AbortController();
			const loop = async () => {
				const controller = abortRef.current;
				if (!controller || controller.signal.aborted) return;
				await fn(controller.signal);
				timerRef.current = window.setTimeout(loop, intervalMs);
			};
			loop();
		},
		[stop],
	);

	return { start, stop };
}
