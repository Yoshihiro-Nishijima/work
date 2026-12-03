import { type GridFilterModel, GridLogicOperator } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as defectClassCountsApi from "~/features/defect-list/api/getDefectClassCounts";
import type { DefectClassCount } from "~/features/defect-list/api/getDefectClassCounts";
import { filterAtom } from "~/features/defect-list/hooks/useDefect";
import { useHoverDefectClassCounts } from "~/features/integrated-viewer-map/hooks/useHoverDefectClassCounts";
import * as resultNameHook from "~/features/misc/hooks/useResultName";

const getDefectClassCountsSpy = vi.spyOn(
	defectClassCountsApi,
	"getDefectClassCounts",
);
const useResultNameSpy = vi.spyOn(resultNameHook, "useResultName");

const createHarness = (filter?: GridFilterModel) => {
	const store = createStore();
	if (filter != null) store.set(filterAtom, filter);
	const wrapper = ({ children }: { children: ReactNode }) => (
		<Provider store={store}>{children}</Provider>
	);
	return { store, wrapper };
};

const counts: DefectClassCount[] = [{ defectClass: 4, count: 3 }];

describe("useHoverDefectClassCounts", () => {
	beforeEach(() => {
		getDefectClassCountsSpy.mockReset();
		getDefectClassCountsSpy.mockResolvedValue(counts);
		useResultNameSpy.mockReturnValue({
			resultName: "result-name",
			toolData: "tool-data",
			setResultName: vi.fn(),
		});
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("requests the hovered region and does not refetch for pointer movement within it", async () => {
		const { wrapper } = createHarness();
		const { result, rerender } = renderHook(
			({ region }) => useHoverDefectClassCounts(region),
			{
				wrapper,
				initialProps: { region: { chipX: 2, chipY: 3, mFOVno: 7 } },
			},
		);

		await act(async () => {});

		expect(result.current).toEqual({ status: "success", counts });
		expect(getDefectClassCountsSpy).toHaveBeenCalledOnce();
		expect(getDefectClassCountsSpy.mock.calls[0][0]).toMatchObject({
			resultName: "result-name",
			chipX: 2,
			chipY: 3,
			mFOVno: 7,
		});

		rerender({ region: { chipX: 2, chipY: 3, mFOVno: 7 } });
		expect(getDefectClassCountsSpy).toHaveBeenCalledOnce();
	});

	test("converts the ordinary filter and refetches when it changes", async () => {
		const { store, wrapper } = createHarness();
		const { result } = renderHook(
			() => useHoverDefectClassCounts({ chipX: 1, chipY: 2 }),
			{ wrapper },
		);
		await act(async () => {});

		act(() => {
			store.set(filterAtom, {
				items: [{ field: "defectClassName", operator: "is", value: "A" }],
				logicOperator: GridLogicOperator.Or,
			});
		});
		await act(async () => {});

		expect(getDefectClassCountsSpy).toHaveBeenCalledTimes(2);
		expect(getDefectClassCountsSpy.mock.calls[1][0].filter).toMatchObject({
			logicOperator: GridLogicOperator.Or,
			items: [{ field: "defectClass", value: "A" }],
		});
		expect(result.current.status).toBe("success");
	});

	test("aborts and ignores an older request when the region changes, then resets on leave", async () => {
		const pending: Array<{
			signal: AbortSignal;
			resolve: (value: DefectClassCount[]) => void;
		}> = [];
		getDefectClassCountsSpy.mockImplementation((_query, signal) => {
			return new Promise((resolve) => pending.push({ signal, resolve }));
		});
		const { wrapper } = createHarness();
		const { result, rerender } = renderHook(
			({ region }) => useHoverDefectClassCounts(region),
			{
				wrapper,
				initialProps: { region: { chipX: 1, chipY: 1 } as {
					chipX: number;
					chipY: number;
				} | null },
			},
		);
		await act(async () => {});

		rerender({ region: { chipX: 2, chipY: 2 } });
		expect(pending[0].signal.aborted).toBe(true);
		expect(result.current).toEqual({ status: "loading", counts: [] });
		await act(async () => {
			pending[1].resolve(counts);
		});
		expect(result.current).toEqual({ status: "success", counts });
		await act(async () => {
			pending[0].resolve([{ defectClass: 9, count: 99 }]);
		});
		expect(result.current).toEqual({ status: "success", counts });

		rerender({ region: null });
		expect(pending[1].signal.aborted).toBe(true);
		expect(result.current).toEqual({ status: "idle", counts: [] });
	});

	test("shows error state for a failed request", async () => {
		getDefectClassCountsSpy.mockRejectedValue(new Error("network failure"));
		const { wrapper } = createHarness();
		const { result } = renderHook(
			() => useHoverDefectClassCounts({ chipX: 1, chipY: 1 }),
			{ wrapper },
		);
		await act(async () => {});

		expect(result.current).toEqual({ status: "error", counts: [] });
	});
});
