import { type GridFilterModel, GridLogicOperator } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider, createStore, useAtomValue } from "jotai";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as getDefectApi from "~/features/defect-list/api/getDefect";
import {
	buildDefectQuery,
	filterAtom,
} from "~/features/defect-list/hooks/useDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import { useAutoSelectHighestAbnormalityDefect } from "~/features/integrated-viewer-map/hooks/useAutoSelectHighestAbnormalityDefect";
import * as useResultName from "~/features/misc/hooks/useResultName";
import { selectedDefectAtom } from "~/features/misc/hooks/useSelectedDefect";
const getDefectSpy = vi.spyOn(getDefectApi, "getDefect");
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");

const defect = (defectId: number, abnormality: number): DefectRecord => ({
	defectId,
	topLeftX: 1,
	topLeftY: 1,
	bottomRightX: 2,
	bottomRightY: 2,
	abnormality,
	defectClass: 1,
	gray: 100,
	grayDiff: 10,
	width: 1,
	height: 1,
	layers: [],
	caughtBy: 0,
	src: "defect.png",
	coordX: 10,
	coordY: 20,
	chipX: 3,
	chipY: 4,
	mFOVno: 5,
	sFOVno: 6,
	defectNo: defectId,
	area: 1,
});

const ordinaryFilter: GridFilterModel = {
	items: [{ field: "defectId", operator: "is", value: 99 }],
	logicOperator: GridLogicOperator.Or,
};

const createHarness = (options?: {
	filter?: GridFilterModel;
	selectedDefect?: DefectRecord;
}) => {
	const store = createStore();
	if (options?.filter != null) store.set(filterAtom, options.filter);
	if (options?.selectedDefect != null)
		store.set(selectedDefectAtom, options.selectedDefect);
	const wrapper = ({ children }: { children: ReactNode }) => (
		<Provider store={store}>{children}</Provider>
	);
	return { store, wrapper };
};

const region = {
	chipX: 3,
	chipY: 4,
	mFOVno: 5,
	sFOVno: 6,
};

describe("buildDefectQuery for highest-Abnormality search", () => {
	test("ANDs committed filters with the region and serializes deterministic sort and limit", () => {
		const query = buildDefectQuery({
			pagination: { page: 0, pageSize: 1 },
			sort: [
				{ field: "abnormality", direction: "desc" },
				{ field: "defectId", direction: "asc" },
			],
			filter: ordinaryFilter,
			mapChipFilter: region,
		});
		const params = new URLSearchParams(query);

		expect(params.get("start")).toBeNull();
		expect(params.get("limit")).toBe("1");
		expect(JSON.parse(params.get("sort") ?? "null")).toEqual([
			{ field: "abnormality", direction: "desc" },
			{ field: "defectId", direction: "asc" },
		]);
		expect(JSON.parse(params.get("filter") ?? "null")).toEqual({
			items: [
				{ field: "defectId", operator: "is", value: 99 },
				{ field: "chipX", operator: "=", value: 3 },
				{ field: "chipY", operator: "=", value: 4 },
				{ field: "mFOVno", operator: "=", value: 5 },
				{ field: "sFOVno", operator: "=", value: 6 },
			],
			logicOperator: GridLogicOperator.And,
		});
	});

	test("adds defectClass only when a category is selected", () => {
		const query = buildDefectQuery({
			pagination: { page: 0, pageSize: 1 },
			sort: [
				{ field: "abnormality", direction: "desc" },
				{ field: "defectId", direction: "asc" },
			],
			mapChipFilter: region,
			defectClass: 4,
		});

		expect(JSON.parse(new URLSearchParams(query).get("filter") ?? "null")).toEqual({
			items: [
				{ field: "defectClass", operator: "=", value: 4 },
				{ field: "chipX", operator: "=", value: 3 },
				{ field: "chipY", operator: "=", value: 4 },
				{ field: "mFOVno", operator: "=", value: 5 },
				{ field: "sFOVno", operator: "=", value: 6 },
			],
			logicOperator: GridLogicOperator.And,
		});
	});
});

describe("useAutoSelectHighestAbnormalityDefect", () => {
	beforeEach(() => {
		getDefectSpy.mockReset();
		getDefectSpy.mockResolvedValue({ total: 1, defects: [defect(1, 9)] });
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

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("searches the explicit region with committed filters and selects the complete record", async () => {
		const { store, wrapper } = createHarness({ filter: ordinaryFilter });
		const highestDefect = defect(7, 20);
		getDefectSpy.mockResolvedValue({ total: 1, defects: [highestDefect] });
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region);
		});

		expect(getDefectSpy).toHaveBeenCalledTimes(1);
		expect(getDefectSpy).toHaveBeenCalledWith(
			"result-name",
			expect.any(String),
			expect.any(AbortSignal),
		);
		const query = getDefectSpy.mock.calls[0][1];
		expect(new URLSearchParams(query).get("limit")).toBe("1");
		expect(JSON.parse(new URLSearchParams(query).get("sort") ?? "null")).toEqual([
			{ field: "abnormality", direction: "desc" },
			{ field: "defectId", direction: "asc" },
		]);
		expect(result.current.selectedDefect).toBe(highestDefect);
		expect(store.get(filterAtom)).toBe(ordinaryFilter);
	});

	test("clears selectedDefect when a successful search returns no records", async () => {
		const previousDefect = defect(2, 8);
		const { wrapper } = createHarness({ selectedDefect: previousDefect });
		getDefectSpy.mockResolvedValue({ total: 0, defects: [] });
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region);
		});

		expect(result.current.selectedDefect).toBeUndefined();
	});

	test("adds the selected category without changing filterAtom", async () => {
		const { store, wrapper } = createHarness({ filter: ordinaryFilter });
		const { result } = renderHook(
			() => useAutoSelectHighestAbnormalityDefect(),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region, 4);
		});

		const query = getDefectSpy.mock.calls[0][1];
		const filter = JSON.parse(new URLSearchParams(query).get("filter") ?? "null");
		expect(filter.items).toContainEqual({
			field: "defectClass",
			operator: "=",
			value: 4,
		});
		expect(store.get(filterAtom)).toBe(ordinaryFilter);
	});

	test("keeps the current selectedDefect when the API fails", async () => {
		const previousDefect = defect(2, 8);
		const { wrapper } = createHarness({ selectedDefect: previousDefect });
		getDefectSpy.mockRejectedValue(new Error("network failure"));
		const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region);
		});

		expect(result.current.selectedDefect).toBe(previousDefect);
		expect(consoleErrorSpy).toHaveBeenCalledOnce();
	});

	test("does not log Error, DOMException, or structurally named AbortError values", async () => {
		const abortErrors = [
			Object.assign(new Error("aborted"), { name: "AbortError" }),
			new DOMException("aborted", "AbortError"),
			{ name: "AbortError" },
		];
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const { wrapper } = createHarness();
		const { result } = renderHook(
			() => useAutoSelectHighestAbnormalityDefect(),
			{ wrapper },
		);

		for (const abortError of abortErrors) {
			getDefectSpy.mockRejectedValueOnce(abortError);
			await act(async () => {
				await result.current.selectHighestAbnormalityDefect(region);
			});
		}

		expect(consoleErrorSpy).not.toHaveBeenCalled();
	});

	test("logs a non-object rejection without throwing while checking its name", async () => {
		getDefectSpy.mockRejectedValue("network failure");
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const { wrapper } = createHarness();
		const { result } = renderHook(
			() => useAutoSelectHighestAbnormalityDefect(),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region);
		});

		expect(consoleErrorSpy).toHaveBeenCalledWith(
			"getDefect fetch fail.",
			"network failure",
		);
	});

	test("does not replace the record when the same defectId is already selected", async () => {
		const currentDefect = defect(7, 10);
		const responseDefect = defect(7, 20);
		const { wrapper } = createHarness({ selectedDefect: currentDefect });
		getDefectSpy.mockResolvedValue({ total: 1, defects: [responseDefect] });
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);

		await act(async () => {
			await result.current.selectHighestAbnormalityDefect(region);
		});

		expect(result.current.selectedDefect).toBe(currentDefect);
	});

	test("aborts older requests and ignores their late responses", async () => {
		const firstDefect = defect(10, 9);
		const latestDefect = defect(11, 10);
		const pending: Array<{
			signal: AbortSignal;
			resolve: (response: { total: number; defects: DefectRecord[] }) => void;
		}> = [];
		getDefectSpy.mockImplementation((_name, _query, signal) => {
			return new Promise((resolve) => pending.push({ signal, resolve }));
		});
		const { wrapper } = createHarness();
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);
		let firstRequest!: Promise<void>;
		let latestRequest!: Promise<void>;

		act(() => {
			firstRequest = result.current.selectHighestAbnormalityDefect({
				chipX: 1,
				chipY: 1,
			});
		});
		act(() => {
			latestRequest = result.current.selectHighestAbnormalityDefect({
				chipX: 2,
				chipY: 2,
			});
		});

		expect(pending[0].signal.aborted).toBe(true);
		expect(pending[1].signal.aborted).toBe(false);
		await act(async () => {
			pending[1].resolve({ total: 1, defects: [latestDefect] });
			await latestRequest;
		});
		await act(async () => {
			pending[0].resolve({ total: 1, defects: [firstDefect] });
			await firstRequest;
		});

		expect(result.current.selectedDefect).toBe(latestDefect);
	});

	test("a new region selection aborts an in-flight category search", async () => {
		const categoryDefect = defect(40, 15);
		const regionDefect = defect(41, 16);
		const pending: Array<{
			signal: AbortSignal;
			resolve: (response: { total: number; defects: DefectRecord[] }) => void;
		}> = [];
		getDefectSpy.mockImplementation((_name, _query, signal) =>
			new Promise((resolve) => pending.push({ signal, resolve })),
		);
		const { wrapper } = createHarness();
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);
		let categoryRequest!: Promise<void>;
		let regionRequest!: Promise<void>;

		act(() => {
			categoryRequest = result.current.selectHighestAbnormalityDefect(region, 4);
		});
		act(() => {
			regionRequest = result.current.selectHighestAbnormalityDefect({
				chipX: 8,
				chipY: 9,
			});
		});

		expect(pending[0].signal.aborted).toBe(true);
		expect(pending[1].signal.aborted).toBe(false);
		await act(async () => {
			pending[1].resolve({ total: 1, defects: [regionDefect] });
			await regionRequest;
		});
		await act(async () => {
			pending[0].resolve({ total: 1, defects: [categoryDefect] });
			await categoryRequest;
		});

		expect(result.current.selectedDefect).toBe(regionDefect);
	});

	test("aborts an in-flight request when committed filters change", async () => {
		const pending: Array<{
			signal: AbortSignal;
			resolve: (response: { total: number; defects: DefectRecord[] }) => void;
		}> = [];
		getDefectSpy.mockImplementation((_name, _query, signal) => {
			return new Promise((resolve) => pending.push({ signal, resolve }));
		});
		const { store, wrapper } = createHarness({ filter: ordinaryFilter });
		const { result } = renderHook(
			() => ({
				...useAutoSelectHighestAbnormalityDefect(),
				selectedDefect: useAtomValue(selectedDefectAtom),
			}),
			{ wrapper },
		);
		let request!: Promise<void>;

		act(() => {
			request = result.current.selectHighestAbnormalityDefect(region);
		});
		act(() => {
			store.set(filterAtom, {
				items: [{ field: "defectId", operator: "is", value: 100 }],
				logicOperator: GridLogicOperator.And,
			});
		});

		expect(pending[0].signal.aborted).toBe(true);
		await act(async () => {
			pending[0].resolve({ total: 1, defects: [defect(20, 11)] });
			await request;
		});
		expect(result.current.selectedDefect).toBeUndefined();
	});

	test("aborts and invalidates an in-flight request on unmount", async () => {
		const pending: Array<{
			signal: AbortSignal;
			resolve: (response: { total: number; defects: DefectRecord[] }) => void;
		}> = [];
		getDefectSpy.mockImplementation((_name, _query, signal) => {
			return new Promise((resolve) => pending.push({ signal, resolve }));
		});
		const { wrapper } = createHarness();
		const { result, unmount } = renderHook(
			() => useAutoSelectHighestAbnormalityDefect(),
			{ wrapper },
		);
		let request!: Promise<void>;

		act(() => {
			request = result.current.selectHighestAbnormalityDefect(region);
		});
		unmount();

		expect(pending[0].signal.aborted).toBe(true);
		await act(async () => {
			pending[0].resolve({ total: 1, defects: [defect(30, 12)] });
			await request;
		});
	});
});
