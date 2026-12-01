import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as chipHeatMapApi from "~/features/integrated-viewer-map/api/getChipHeatMapCounts";
import * as idwHook from "~/features/map/hooks/useIdw";
import * as resultNameHook from "~/features/misc/hooks/useResultName";
import { useChipHeatMapCounts } from "~/features/integrated-viewer-map/hooks/useChipHeatMapCounts";

const getChipHeatMapCountsSpy = vi.spyOn(
	chipHeatMapApi,
	"getChipHeatMapCounts",
);
const useResultNameSpy = vi.spyOn(resultNameHook, "useResultName");
const useIdwSpy = vi.spyOn(idwHook, "useIdw");

let resultName = "result-one";
const setResultName = vi.fn();
const setIdwTransform = (offsetX: number, offsetY: number) => {
	useIdwSpy.mockReturnValue({
		idw: {} as ReturnType<typeof idwHook.useIdw>["idw"],
		toDrawChipIndex: (point: Point) =>
			new Point(point.x + offsetX, point.y + offsetY),
	} as ReturnType<typeof idwHook.useIdw>);
};

const counts = [{ chipX: -2, chipY: 3, count: 12 }];

describe("useChipHeatMapCounts", () => {
	beforeEach(() => {
		resultName = "result-one";
		getChipHeatMapCountsSpy.mockReset();
		getChipHeatMapCountsSpy.mockResolvedValue(counts);
		useResultNameSpy.mockImplementation(() => ({
			resultName,
			toolData: "tool-data",
			setResultName,
		}));
		setIdwTransform(4, 6);
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("loads only when enabled and converts counts to drawing coordinates", async () => {
		const { result, rerender } = renderHook(
			({ enabled }) => useChipHeatMapCounts(enabled),
			{ initialProps: { enabled: false } },
		);
		expect(getChipHeatMapCountsSpy).not.toHaveBeenCalled();

		rerender({ enabled: true });
		expect(result.current.status).toBe("loading");
		await act(async () => {});

		expect(result.current).toMatchObject({
			status: "success",
			isReady: true,
			maxChipCount: 12,
		});
		expect([...result.current.counts.entries()]).toEqual([["2,9", 12]]);
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledOnce();
		expect(getChipHeatMapCountsSpy.mock.calls[0][0]).toBe("result-one");
	});

	test("reuses successful counts across OFF and ON", async () => {
		const { result, rerender } = renderHook(
			({ enabled }) => useChipHeatMapCounts(enabled),
			{ initialProps: { enabled: true } },
		);
		await act(async () => {});
		rerender({ enabled: false });
		rerender({ enabled: true });

		expect(result.current.status).toBe("success");
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledOnce();
	});

	test("aborts and ignores the old Result response, then loads the new Result on enable", async () => {
		const pending: Array<{
			signal: AbortSignal;
			resolve: (value: typeof counts) => void;
		}> = [];
		getChipHeatMapCountsSpy.mockImplementation((_name, signal) =>
			new Promise((resolve) => pending.push({ signal, resolve })),
		);
		const { result, rerender } = renderHook(
			({ enabled }) => useChipHeatMapCounts(enabled),
			{ initialProps: { enabled: true } },
		);
		await act(async () => {});

		resultName = "result-two";
		rerender({ enabled: false });
		expect(pending[0].signal.aborted).toBe(true);
		expect(result.current).toMatchObject({ status: "idle", isReady: false });
		rerender({ enabled: true });
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledTimes(2);
		await act(async () => {
			pending[1].resolve([{ chipX: 1, chipY: 2, count: 8 }]);
		});
		expect([...result.current.counts.entries()]).toEqual([["5,8", 8]]);
		await act(async () => {
			pending[0].resolve([{ chipX: 9, chipY: 9, count: 99 }]);
		});
		expect([...result.current.counts.entries()]).toEqual([["5,8", 8]]);
	});

	test("reports errors without converting them to zero counts and retries on next enable", async () => {
		getChipHeatMapCountsSpy.mockRejectedValueOnce(new Error("network error"));
		const { result, rerender } = renderHook(
			({ enabled }) => useChipHeatMapCounts(enabled),
			{ initialProps: { enabled: true } },
		);
		await act(async () => {});
		expect(result.current).toMatchObject({ status: "error", isReady: false });
		expect(result.current.counts.size).toBe(0);
		expect(result.current.maxChipCount).toBeNull();

		rerender({ enabled: false });
		rerender({ enabled: true });
		await act(async () => {});
		expect(result.current.status).toBe("success");
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledTimes(2);
	});

	test("returns the maximum raw Chip count and zero for an empty response", async () => {
		getChipHeatMapCountsSpy.mockResolvedValueOnce([
			{ chipX: 1, chipY: 2, count: 8 },
			{ chipX: 3, chipY: 4, count: 11 },
		]);
		const { result } = renderHook(() => useChipHeatMapCounts(true));
		await act(async () => {});
		expect(result.current).toMatchObject({ status: "success", maxChipCount: 11 });

		cleanup();
		getChipHeatMapCountsSpy.mockResolvedValueOnce([]);
		const emptyResult = renderHook(() => useChipHeatMapCounts(true));
		await act(async () => {});
		expect(emptyResult.result.current).toMatchObject({
			status: "success",
			maxChipCount: 0,
		});
	});

	test("returns zero when every Chip count is zero", async () => {
		getChipHeatMapCountsSpy.mockResolvedValueOnce([
			{ chipX: 1, chipY: 2, count: 0 },
			{ chipX: 3, chipY: 4, count: 0 },
		]);
		const { result } = renderHook(() => useChipHeatMapCounts(true));
		await act(async () => {});

		expect(result.current).toMatchObject({ status: "success", maxChipCount: 0 });
	});
});
