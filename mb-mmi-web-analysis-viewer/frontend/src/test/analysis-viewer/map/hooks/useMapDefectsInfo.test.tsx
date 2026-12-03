import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
	analysisFilterAtom,
} from "~/features/analysis-viewer/defect-list/hooks/useDefect";
import { analysisResultNameAtom } from "~/features/analysis-viewer/core/hooks/useResultName";
import { useAnalysisMapDefectsInfo } from "~/features/analysis-viewer/map/hooks/useMapDefectsInfo";
import { useAnalysisMapNotification } from "~/features/analysis-viewer/map/hooks/useMapNotification";
import { getChipDefectsInfo } from "~/features/defect-list/api/getChipDefectsInfo";
import type { RangedDefectInfo } from "~/features/defect-list/types";
import type { QuadTree } from "~/features/analysis-viewer/map/utils/QuadTree";
import { GridLogicOperator, type GridFilterModel } from "@mui/x-data-grid-pro";

const mocks = vi.hoisted(() => ({
	chipMapInfo: {
		pixelSizeX: 10,
		pixelSizeY: 10,
		chipArrayCountX: 1,
		chipArrayCountY: 1,
		chipExist: ["1"],
		scaleX: 1,
		scaleY: 1,
	},
	enableChipSet: new Set(["0,0"]),
	extractApiErrorInfo: vi.fn(),
}));

vi.mock("~/features/analysis-viewer/map/hooks/useChipMapInfo", () => ({
	useChipMapInfo: () => ({ chipMapInfo: mocks.chipMapInfo }),
}));

vi.mock("~/features/analysis-viewer/map-data/hooks", async () => {
	const { atom } = await import("jotai");
	return {
		idwSelector: atom({
			mapOrigin: { x: 0, y: 0 },
			chipArray: { x: 1, y: 1 },
		}),
		useAnalysisChipDefects: () => ({
			chipColorMap: new Map(),
			enableChipSet: mocks.enableChipSet,
		}),
	};
});

vi.mock("~/features/analysis-viewer/map/hooks/useMapInfo", async () => {
	const { atom } = await import("jotai");
	return { scaleAtom: atom(1) };
});

vi.mock("~/features/analysis-viewer/training-mode/hooks/useViewport", async () => {
	const { atom } = await import("jotai");
	return { useViewportAtom: atom({ worldWidth: 100, worldHeight: 100 }) };
});

vi.mock("~/features/defect-list/api/getChipDefectsInfo", () => ({
	getChipDefectsInfo: vi.fn(),
	getChipDefectsInfoWithBinning: vi.fn(),
}));

vi.mock("~/lib/extractApiErrorMessage", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("~/lib/extractApiErrorMessage")>();
	return {
		...actual,
		extractApiErrorInfo: mocks.extractApiErrorInfo,
	};
});

type RequestParam = Parameters<typeof getChipDefectsInfo>[0];
type Response = Awaited<ReturnType<typeof getChipDefectsInfo>>;
type ExtractedErrorInfo = {
	aborted: boolean;
	status?: number;
	message?: string;
	timeout?: boolean;
};

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
	reject: (reason?: unknown) => void;
}

interface PendingRequest {
	param: RequestParam;
	signal: AbortSignal;
	deferred: Deferred<Response>;
}

const requests: PendingRequest[] = [];

const createDeferred = <T,>(): Deferred<T> => {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((resolvePromise, rejectPromise) => {
		resolve = resolvePromise;
		reject = rejectPromise;
	});
	return { promise, resolve, reject };
};

const filterFor = (defectId: number): GridFilterModel => ({
	items: [{ field: "defectId", operator: "=", value: defectId }],
	logicOperator: GridLogicOperator.And,
});

const responseFor = (defectId: number): RangedDefectInfo[] => [
	{
		indexX: 0,
		indexY: 0,
		defects: [
			{
				defectId,
				defectClass: 1,
				mfovno: 1,
				sfovno: 1,
				coordX: 1,
				coordY: 2,
			},
		],
	},
];

const defectIds = (tree: QuadTree | undefined): number[] =>
	tree?.getAllDefects().map(({ defectId }) => defectId) ?? [];

const makeWrapper = (store: ReturnType<typeof createStore>) =>
	({ children }: PropsWithChildren): JSX.Element => (
		<Provider store={store}>{children}</Provider>
	);

const waitForRequestCount = async (count: number): Promise<void> => {
	await waitFor(() => expect(requests).toHaveLength(count));
};

describe("useAnalysisMapDefectsInfo request lifecycle", () => {
	beforeEach(() => {
		requests.length = 0;
		vi.mocked(getChipDefectsInfo).mockReset();
		mocks.extractApiErrorInfo.mockReset();
		vi.mocked(getChipDefectsInfo).mockImplementation((param, signal) => {
			const deferred = createDeferred<Response>();
			requests.push({ param, signal, deferred });
			return deferred.promise;
		});
	});

	afterEach(() => {
		cleanup();
		vi.mocked(getChipDefectsInfo).mockReset();
		vi.restoreAllMocks();
	});

	test("Filter Bの応答後にFilter Aの遅延応答がMap stateを上書きしない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));

		const { result } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper: makeWrapper(store),
		});
		await waitForRequestCount(1);
		const requestA = requests[0];

		act(() => store.set(analysisFilterAtom, filterFor(2)));
		await waitForRequestCount(2);
		const requestB = requests[1];
		expect(requestA.param.filterQuery).not.toBe(requestB.param.filterQuery);

		await act(async () => {
			requestB.deferred.resolve(responseFor(202));
			await requestB.deferred.promise;
		});
		await waitFor(() =>
			expect(defectIds(result.current.defectQuadTree)).toEqual([202]),
		);

		await act(async () => {
			requestA.deferred.resolve(responseFor(101));
			await requestA.deferred.promise;
		});

		expect(defectIds(result.current.defectQuadTree)).toEqual([202]);
	});

	test("Filter変更時にAのrequestをcancelし、Aの結果をMap stateへ反映しない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));

		const { result } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper: makeWrapper(store),
		});
		await waitForRequestCount(1);
		const requestA = requests[0];

		act(() => store.set(analysisFilterAtom, filterFor(2)));
		await waitForRequestCount(2);
		const requestB = requests[1];
		const wasRequestAAborted = requestA.signal.aborted;

		await act(async () => {
			requestA.deferred.resolve(responseFor(101));
			await requestA.deferred.promise;
		});

		expect.soft(wasRequestAAborted).toBe(true);
		expect.soft(defectIds(result.current.defectQuadTree)).toEqual([]);

		await act(async () => {
			requestB.deferred.resolve(responseFor(202));
			await requestB.deferred.promise;
		});
	});

	test("unmount時にrequestをcancelし、遅延応答がQuadTree stateを更新しない", async () => {
		const consoleError = vi.spyOn(console, "error");
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));
		const wrapper = makeWrapper(store);
		const { unmount } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper,
		});
		await waitForRequestCount(1);
		const requestA = requests[0];

		unmount();
		const wasRequestAAborted = requestA.signal.aborted;
		await act(async () => {
			requestA.deferred.resolve(responseFor(101));
			await requestA.deferred.promise;
		});

		const renderedTrees: Array<QuadTree | undefined> = [];
		renderHook(
			() => {
				const value = useAnalysisMapDefectsInfo(true);
				renderedTrees.push(value.defectQuadTree);
				return value;
			},
			{ wrapper },
		);

		expect.soft(wasRequestAAborted).toBe(true);
		expect.soft(defectIds(renderedTrees[0])).toEqual([]);
		expect.soft(consoleError).not.toHaveBeenCalled();
	});

	test("Filter変更後に完了した旧requestのerror infoは通知・ログ・stateへ反映しない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));
		const wrapper = makeWrapper(store);
		const { result } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper,
		});
		const { result: notification } = renderHook(
			() => useAnalysisMapNotification(),
			{ wrapper },
		);
		const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
		await waitForRequestCount(1);
		const requestA = requests[0];
		const error = new Error("timeout");
		const errorInfo = createDeferred<ExtractedErrorInfo>();
		mocks.extractApiErrorInfo.mockReturnValue(errorInfo.promise);

		await act(async () => {
			requestA.deferred.reject(error);
			await Promise.resolve();
		});
		await waitFor(() =>
			expect(mocks.extractApiErrorInfo).toHaveBeenCalledWith(error),
		);

		act(() => store.set(analysisFilterAtom, filterFor(2)));
		await waitForRequestCount(2);
		await act(async () => {
			requests[1].deferred.resolve(responseFor(202));
			await requests[1].deferred.promise;
		});
		await waitFor(() =>
			expect(defectIds(result.current.defectQuadTree)).toEqual([202]),
		);
		const logCountBeforeStaleErrorInfo = consoleLog.mock.calls.length;

		await act(async () => {
			errorInfo.resolve({
				aborted: false,
				status: 408,
				message: "Request timed out",
				timeout: true,
			});
			await errorInfo.promise;
		});

		expect(requestA.signal.aborted).toBe(true);
		expect(notification.current.notification).toEqual({
			isOpen: false,
			message: "",
		});
		expect(defectIds(result.current.defectQuadTree)).toEqual([202]);
		expect(consoleLog).toHaveBeenCalledTimes(logCountBeforeStaleErrorInfo);
		expect(consoleError).not.toHaveBeenCalled();
	});

	test("unmount後に完了した旧requestのerror infoは通知しない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));
		const wrapper = makeWrapper(store);
		const { unmount } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper,
		});
		const { result: notification } = renderHook(
			() => useAnalysisMapNotification(),
			{ wrapper },
		);
		const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
		await waitForRequestCount(1);
		const request = requests[0];
		const errorInfo = createDeferred<ExtractedErrorInfo>();
		mocks.extractApiErrorInfo.mockReturnValue(errorInfo.promise);

		await act(async () => {
			request.deferred.reject(new Error("timeout"));
			await Promise.resolve();
		});
		await waitFor(() => expect(mocks.extractApiErrorInfo).toHaveBeenCalled());

		unmount();
		const logCountBeforeStaleErrorInfo = consoleLog.mock.calls.length;
		await act(async () => {
			errorInfo.resolve({
				aborted: false,
				status: 408,
				message: "Request timed out",
				timeout: true,
			});
			await errorInfo.promise;
		});

		expect(request.signal.aborted).toBe(true);
		expect(notification.current.notification.isOpen).toBe(false);
		expect(consoleLog).toHaveBeenCalledTimes(logCountBeforeStaleErrorInfo);
		expect(consoleError).not.toHaveBeenCalled();
	});

	test("Result変更後に完了した旧requestのerror infoは通知しない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result-A");
		store.set(analysisFilterAtom, filterFor(1));
		const wrapper = makeWrapper(store);
		const { result } = renderHook(() => useAnalysisMapDefectsInfo(false), {
			wrapper,
		});
		const { result: notification } = renderHook(
			() => useAnalysisMapNotification(),
			{ wrapper },
		);
		const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
		await waitForRequestCount(1);
		const requestA = requests[0];
		const errorInfo = createDeferred<ExtractedErrorInfo>();
		mocks.extractApiErrorInfo.mockReturnValue(errorInfo.promise);

		await act(async () => {
			requestA.deferred.reject(new Error("timeout"));
			await Promise.resolve();
		});
		await waitFor(() => expect(mocks.extractApiErrorInfo).toHaveBeenCalled());

		act(() => store.set(analysisResultNameAtom, "result-B"));
		await waitForRequestCount(2);
		await act(async () => {
			requests[1].deferred.resolve(responseFor(202));
			await requests[1].deferred.promise;
		});
		await waitFor(() =>
			expect(defectIds(result.current.defectQuadTree)).toEqual([202]),
		);

		const logCountBeforeStaleErrorInfo = consoleLog.mock.calls.length;
		await act(async () => {
			errorInfo.resolve({
				aborted: false,
				status: 408,
				message: "Request timed out",
				timeout: true,
			});
			await errorInfo.promise;
		});

		expect(requestA.signal.aborted).toBe(true);
		expect(notification.current.notification.isOpen).toBe(false);
		expect(consoleLog).toHaveBeenCalledTimes(logCountBeforeStaleErrorInfo);
		expect(defectIds(result.current.defectQuadTree)).toEqual([202]);
		expect(consoleError).not.toHaveBeenCalled();
	});

	test("現在requestのtimeoutは通知し、AbortErrorは通常Errorとして通知しない", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "result");
		store.set(analysisFilterAtom, filterFor(1));
		const wrapper = makeWrapper(store);
		renderHook(() => useAnalysisMapDefectsInfo(false), { wrapper });
		const { result: notification } = renderHook(
			() => useAnalysisMapNotification(),
			{ wrapper },
		);
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
		await waitForRequestCount(1);
		mocks.extractApiErrorInfo
			.mockResolvedValueOnce({
				aborted: false,
				status: 408,
				message: "Request timed out",
				timeout: true,
			})
			.mockResolvedValueOnce({ aborted: true });

		await act(async () => {
			requests[0].deferred.reject(new Error("timeout"));
			await Promise.resolve();
		});
		await waitFor(() =>
			expect(notification.current.notification.isOpen).toBe(true),
		);
		expect(consoleError).toHaveBeenCalledWith(
			"getChipDefectsInfo fetch fail.",
			408,
			"Request timed out",
		);

		act(() => notification.current.resetNotification());
		store.set(analysisFilterAtom, filterFor(2));
		await waitForRequestCount(2);
		await act(async () => {
			requests[1].deferred.reject(
				Object.assign(new Error("aborted"), { name: "AbortError" }),
			);
			await Promise.resolve();
		});
		await waitFor(() =>
			expect(mocks.extractApiErrorInfo).toHaveBeenCalledTimes(2),
		);
		expect(consoleError).toHaveBeenCalledTimes(1);
		expect(notification.current.notification.isOpen).toBe(false);
	});
});
