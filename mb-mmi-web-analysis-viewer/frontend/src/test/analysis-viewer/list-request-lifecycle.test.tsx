import {
	act,
	cleanup,
	render,
	renderHook,
	waitFor,
} from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const harness = vi.hoisted(() => {
	const selectedDefectState: { value: unknown } = { value: undefined };
	return {
		gridProps: null as unknown,
		refreshHandler: undefined as (() => void) | undefined,
		get selectedDefect() {
			return selectedDefectState.value;
		},
		set selectedDefect(value: unknown) {
			selectedDefectState.value = value;
		},
		setSelectedDefect: vi.fn((value: unknown) => {
			selectedDefectState.value = value;
		}),
		setClickedPoint: vi.fn(),
		setMfovnoForSEMImage: vi.fn(),
		setSfovnoForSEMImage: vi.fn(),
		setSelectedChipIndex: vi.fn(),
	};
});

vi.mock("@mui/x-data-grid-pro", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/x-data-grid-pro")>();
	return {
		...actual,
		DataGridPro: (props: {
			slots?: { pagination?: () => unknown };
		}) => {
			harness.gridProps = props;
			props.slots?.pagination?.();
			return null;
		},
		useGridApiRef: () => ({ current: {} }),
	};
});

vi.mock("~/components/elements", () => ({
	ColumnAndFilterToolBar: () => null,
	DataGridPaginationWithRefreshButton: (props: {
		handleClickRefresh: () => void;
	}) => {
		harness.refreshHandler = props.handleClickRefresh;
		return null;
	},
	sortToolTipText: {},
}));

vi.mock("~/components/elements/DataGrid/WithSortableHeaderTooltip", () => ({
	WithSortableHeaderTooltip: (columns: unknown[]) => columns,
}));

vi.mock("~/components/elements/SizedContainer", () => ({
	SizedContainer: ({ children }: { children?: ReactNode }) => children ?? null,
}));

vi.mock(
	"~/features/analysis-viewer/defect-list/components/DefectViewColumns",
	() => ({
		DefectViewColumns: () => [{ field: "defectId", type: "number" }],
		useDefectViewColumns: () => [{ field: "defectId", type: "number" }],
	}),
);

vi.mock(
	"~/features/analysis-viewer/defect-list/components/DefectDataGridToolBar",
	() => ({ DefectDataGridToolBar: () => null }),
);

vi.mock("~/features/analysis-viewer/core/hooks/useMapSelectionStatus", () => ({
	useAnalysisMapSelectionStatus: () => ({
		setSelectedChipIndex: harness.setSelectedChipIndex,
	}),
}));

vi.mock("~/features/analysis-viewer/core/hooks/useMapClickedStatus", () => ({
	useAnalysisMapClickedStatus: () => ({
		setClickedPoint: harness.setClickedPoint,
	}),
}));

vi.mock("~/features/analysis-viewer/core/hooks/useSelectedDefect", () => ({
	useAnalysisSelectedDefect: () => ({
		selectedDefect: harness.selectedDefect,
		setSelectedDefect: harness.setSelectedDefect,
	}),
}));

vi.mock("~/features/analysis-viewer/map-data/hooks", () => ({
	useAnalysisMfovnoForSEMImage: () => ({
		setMfovnoForSEMImage: harness.setMfovnoForSEMImage,
	}),
	useAnalysisSfovnoForSEMImage: () => ({
		setSfovnoForSEMImage: harness.setSfovnoForSEMImage,
	}),
}));

vi.mock("~/features/analysis-viewer/map/hooks/useMapSFovs", () => ({
	useSFovListOfDisplayedMFovAtAllTime: () => ({
		sFovListOfDisplayedMFovAtAllTime: [],
	}),
}));

vi.mock(
	"~/features/analysis-viewer/core/hooks/useResultName",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("~/features/analysis-viewer/core/hooks/useResultName")
			>();
		return {
			...actual,
			useAnalysisResultsRecord: () => ({
				resultsRecord: {
					toolData: "",
					class: "",
					defectCount: 0,
					defectDensity: 0,
				},
				refreshResultsRecord: vi.fn(),
			}),
		};
	},
);

vi.mock("~/features/defect-list/api/getDefect", () => ({
	getDefect: vi.fn(),
}));

vi.mock("~/features/s-fov-list/api/getFov", () => ({
	getFov: vi.fn(),
}));

import { type GridFilterModel, GridLogicOperator } from "@mui/x-data-grid-pro";
import { analysisResultNameAtom } from "~/features/analysis-viewer/core/hooks/useResultName";
import { DefectDataGridList } from "~/features/analysis-viewer/defect-list/components/DefectDataGridList";
import {
	analysisCategoryDefectClassAtom,
	analysisMapChipFilterAtom,
} from "~/features/analysis-viewer/defect-list/hooks/useDefect";
import {
	ANALYSIS_SFOV_DATA_GRID_COLUMNS,
	AnalysisSFovListController,
	SFovDataGrid,
} from "~/features/analysis-viewer/s-fov-list/components/SFovDataGrid";
import { useAnalysisFovFilter } from "~/features/analysis-viewer/s-fov-list/hooks/useFovFilter";
import {
	analysisFovListAtom,
	analysisSelectedFovAtom,
	useAnalysisFovList,
	useSetAnalysisSFovList,
} from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import { getDefect } from "~/features/defect-list/api/getDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import { getFov } from "~/features/s-fov-list/api/getFov";
import type { Fov } from "~/features/s-fov-list/types";

type DefectResponse = { total: number; defects: DefectRecord[] };
type FovResponse = { total: number; fovs: Fov[] };

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T) => void;
}

interface DefectRequest extends Deferred<DefectResponse> {
	signal: AbortSignal;
}

interface FovRequest extends Deferred<FovResponse> {
	signal: AbortSignal;
}

interface DefectGridProps {
	rows: DefectRecord[];
	rowCount: number;
	onFilterModelChange: (model: GridFilterModel) => void;
}

interface FovGridProps {
	rows: Fov[];
	rowCount: number;
	onFilterModelChange: (model: GridFilterModel) => void;
}

const deferred = <T,>(): Deferred<T> => {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((resolvePromise) => {
		resolve = resolvePromise;
	});
	return { promise, resolve };
};

const currentGridProps = <T,>(): T => {
	if (harness.gridProps == null) {
		throw new Error("DataGridPro props were not captured");
	}
	return harness.gridProps as T;
};

const filterModel = (field: string, value: number): GridFilterModel => ({
	items: [{ field, operator: "=", value }],
	logicOperator: GridLogicOperator.And,
});

const makeDefect = (defectId: number): DefectRecord => ({
	defectId,
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 1,
	bottomRightY: 1,
	abnormality: 0,
	defectClass: 0,
	gray: 0,
	grayDiff: 0,
	width: 1,
	height: 1,
	layers: [],
	caughtBy: 0,
	src: "",
	coordX: 0,
	coordY: 0,
	chipX: 0,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: defectId,
	area: 0,
});

const makeFov = (imageid: number): Fov => ({
	imageid,
	mfovno: 1,
	sfovno: imageid,
	areano: 1,
	seqno: imageid,
	indexX: imageid,
	indexY: 0,
	coordX: imageid,
	coordY: 0,
	defectNum: 0,
});

const defectIds = (rows: DefectRecord[]) => rows.map((row) => row.defectId);
const fovIds = (rows: Fov[]) => rows.map((row) => row.imageid);

const mountDefectList = () => {
	const store = createStore();
	store.set(analysisResultNameAtom, "tool_result");
	const view = render(
		<Provider store={store}>
			<DefectDataGridList />
		</Provider>,
	);
	return { store, view };
};

const mountFovList = async () => {
	const store = createStore();
	store.set(analysisResultNameAtom, "tool_result");
	vi.mocked(getFov).mockResolvedValue({ total: 0, fovs: [] });
	const view = render(
		<Provider store={store}>
			<SFovDataGrid />
		</Provider>,
	);
	await act(async () => {
		await Promise.resolve();
	});
	vi.mocked(getFov).mockClear();
	const requests: FovRequest[] = [];
	vi.mocked(getFov).mockImplementation((_resultName, _query, signal) => {
		const request = deferred<FovResponse>();
		requests.push({ ...request, signal });
		return request.promise;
	});
	return { store, view, requests };
};

const resolveDefect = async (
	request: DefectRequest,
	response: DefectResponse,
) => {
	await act(async () => {
		request.resolve(response);
		await request.promise;
	});
};

const resolveFov = async (request: FovRequest, response: FovResponse) => {
	await act(async () => {
		request.resolve(response);
		await request.promise;
	});
};

beforeEach(() => {
	harness.gridProps = null;
	harness.refreshHandler = undefined;
	harness.selectedDefect = undefined;
	vi.clearAllMocks();
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe("Analysis Viewer Defect list request lifecycle", () => {
	const configureRequests = () => {
		const requests: DefectRequest[] = [];
		vi.mocked(getDefect).mockImplementation((_resultName, _query, signal) => {
			const request = deferred<DefectResponse>();
			requests.push({ ...request, signal });
			return request.promise;
		});
		return requests;
	};

	test("D1: Filter応答逆転では新しいFilterの一覧と件数を維持する", async () => {
		const requests = configureRequests();
		mountDefectList();
		const firstFilter = currentGridProps<DefectGridProps>().onFilterModelChange;
		act(() => firstFilter(filterModel("defectId", 1)));
		expect(requests).toHaveLength(2);

		await resolveDefect(requests[1], {
			total: 22,
			defects: [makeDefect(202)],
		});
		await resolveDefect(requests[0], {
			total: 11,
			defects: [makeDefect(101)],
		});

		const props = currentGridProps<DefectGridProps>();
		expect({ ids: defectIds(props.rows), count: props.rowCount }).toEqual({
			ids: [202],
			count: 22,
		});
	});

	test("D2: Filter変更時に旧requestをcancelし旧結果を反映しない", async () => {
		const requests = configureRequests();
		mountDefectList();
		act(() =>
			currentGridProps<DefectGridProps>().onFilterModelChange(
				filterModel("defectId", 2),
			),
		);
		await resolveDefect(requests[1], {
			total: 22,
			defects: [makeDefect(202)],
		});
		await resolveDefect(requests[0], {
			total: 11,
			defects: [makeDefect(101)],
		});

		const props = currentGridProps<DefectGridProps>();
		expect({
			oldSignalAborted: requests[0].signal.aborted,
			ids: defectIds(props.rows),
			count: props.rowCount,
		}).toEqual({ oldSignalAborted: true, ids: [202], count: 22 });
	});

	test("D3: unmountでrequestをcancelしstateを更新しない", async () => {
		const requests = configureRequests();
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const { store, view } = mountDefectList();
		view.unmount();
		await resolveDefect(requests[0], {
			total: 11,
			defects: [makeDefect(101)],
		});

		const remounted = mountDefectListWithStore(store);
		const propsAfterUnmount = currentGridProps<DefectGridProps>();
		await resolveDefect(requests[1], { total: 0, defects: [] });

		expect({
			signalAborted: requests[0].signal.aborted,
			idsAfterRemount: defectIds(propsAfterUnmount.rows),
			countAfterRemount: propsAfterUnmount.rowCount,
			consoleErrors: consoleError.mock.calls.length,
		}).toEqual({
			signalAborted: true,
			idsAfterRemount: [],
			countAfterRemount: 0,
			consoleErrors: 0,
		});
		remounted.unmount();
	});

	test("D4: 連続Refreshでは後のrequestの一覧と件数を維持する", async () => {
		const requests = configureRequests();
		mountDefectList();
		await resolveDefect(requests[0], { total: 0, defects: [] });

		act(() => harness.refreshHandler?.());
		act(() => harness.refreshHandler?.());
		expect(requests).toHaveLength(3);

		await resolveDefect(requests[2], {
			total: 32,
			defects: [makeDefect(302)],
		});
		await resolveDefect(requests[1], {
			total: 31,
			defects: [makeDefect(301)],
		});

		const props = currentGridProps<DefectGridProps>();
		expect({ ids: defectIds(props.rows), count: props.rowCount }).toEqual({
			ids: [302],
			count: 32,
		});
	});
});

const mountDefectListWithStore = (store: ReturnType<typeof createStore>) => {
	return render(
		<Provider store={store}>
			<DefectDataGridList />
		</Provider>,
	);
};

describe("Analysis Viewer sFOV list request lifecycle", () => {
	const prepareRequests = async () => {
		return await mountFovList();
	};

	test("F1: 条件変更時の応答逆転では新しい条件の一覧を維持する", async () => {
		const { requests } = await prepareRequests();
		act(() =>
			currentGridProps<FovGridProps>().onFilterModelChange(
				filterModel("imageid", 1),
			),
		);
		expect(requests).toHaveLength(1);
		act(() =>
			currentGridProps<FovGridProps>().onFilterModelChange(
				filterModel("imageid", 2),
			),
		);
		expect(requests).toHaveLength(2);

		await resolveFov(requests[1], { total: 2, fovs: [makeFov(202)] });
		await resolveFov(requests[0], { total: 1, fovs: [makeFov(101)] });

		const props = currentGridProps<FovGridProps>();
		expect({ ids: fovIds(props.rows), count: props.rowCount }).toEqual({
			ids: [202],
			count: 2,
		});
	});

	test("F2: 条件変更時に旧requestをcancelする", async () => {
		const { requests } = await prepareRequests();
		act(() =>
			currentGridProps<FovGridProps>().onFilterModelChange(
				filterModel("imageid", 3),
			),
		);
		act(() =>
			currentGridProps<FovGridProps>().onFilterModelChange(
				filterModel("imageid", 4),
			),
		);
		await resolveFov(requests[1], { total: 2, fovs: [makeFov(202)] });
		await resolveFov(requests[0], { total: 1, fovs: [makeFov(101)] });

		const props = currentGridProps<FovGridProps>();
		expect({
			oldSignalAborted: requests[0].signal.aborted,
			ids: fovIds(props.rows),
			count: props.rowCount,
		}).toEqual({ oldSignalAborted: true, ids: [202], count: 2 });
	});

	test("F3: unmountでrequestをcancelし古い一覧を残さない", async () => {
		const { store, view, requests } = await prepareRequests();
		act(() => harness.refreshHandler?.());
		expect(requests).toHaveLength(1);
		view.unmount();
		await resolveFov(requests[0], { total: 1, fovs: [makeFov(101)] });

		const remounted = mountFovListWithStore(store);
		const propsAfterUnmount = currentGridProps<FovGridProps>();
		await act(async () => {
			await Promise.resolve();
		});
		for (const request of requests.slice(1)) {
			await resolveFov(request, { total: 0, fovs: [] });
		}
		expect({
			signalAborted: requests[0].signal.aborted,
			idsAfterRemount: fovIds(propsAfterUnmount.rows),
			countAfterRemount: propsAfterUnmount.rowCount,
		}).toEqual({
			signalAborted: true,
			idsAfterRemount: [],
			countAfterRemount: 0,
		});
		remounted.unmount();
	});

	test("F4: 連続Refreshでは後のrequestの一覧を維持する", async () => {
		const { requests } = await prepareRequests();
		await act(async () => {
			await Promise.resolve();
		});
		act(() => harness.refreshHandler?.());
		act(() => harness.refreshHandler?.());
		expect(requests).toHaveLength(2);

		await resolveFov(requests[1], { total: 2, fovs: [makeFov(202)] });
		await resolveFov(requests[0], { total: 1, fovs: [makeFov(101)] });

		const props = currentGridProps<FovGridProps>();
		expect({ ids: fovIds(props.rows), count: props.rowCount }).toEqual({
			ids: [202],
			count: 2,
		});
	});
});

const mountFovListWithStore = (store: ReturnType<typeof createStore>) => {
	return render(
		<Provider store={store}>
			<SFovDataGrid />
		</Provider>,
	);
};

describe("Analysis Viewer sFOV list controller", () => {
	test("hidden controller retrieves sFOVs and applies the initial Map/SEM selection", async () => {
		const target = makeFov(101);
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		vi.mocked(getFov).mockResolvedValue({
			total: 1,
			fovs: [target],
		});

		const { container } = render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);

		expect(container.firstChild).toBeNull();
		await waitFor(() => {
			expect(store.get(analysisFovListAtom)).toEqual([target]);
			expect(store.get(analysisSelectedFovAtom)).toEqual(target);
		});
		expect(getFov).toHaveBeenCalledTimes(1);
		expect(vi.mocked(getFov).mock.calls[0]?.[0]).toBe("tool_result");
		expect(vi.mocked(getFov).mock.calls.at(-1)?.[1]).toContain("limit=10000");
		expect(harness.setMfovnoForSEMImage).toHaveBeenCalledWith(target.mfovno);
		expect(harness.setSfovnoForSEMImage).toHaveBeenCalledWith(target.sfovno);
		expect(harness.setSelectedChipIndex).toHaveBeenCalledWith(
			expect.objectContaining({ x: target.indexX, y: target.indexY }),
		);
	});

	test("hidden controller preserves existing filter, sort, and pagination in the request", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		const { result, unmount } = renderHook(
			() => ({
				list: useSetAnalysisSFovList(),
				filter: useAnalysisFovFilter(),
			}),
			{
				wrapper: ({ children }) => (
					<Provider store={store}>{children}</Provider>
				),
			},
		);
		act(() => {
			result.current.list.setPagination({ page: 2, pageSize: 25 });
			result.current.list.setSort([{ field: "imageid", direction: "desc" }]);
			result.current.filter.initFilterData(ANALYSIS_SFOV_DATA_GRID_COLUMNS);
			result.current.filter.setGridFilterData(filterModel("imageid", 7), false);
		});
		unmount();

		vi.mocked(getFov).mockResolvedValue({ total: 0, fovs: [] });
		render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);

		await waitFor(() => expect(getFov).toHaveBeenCalledTimes(1));
		const query = new URLSearchParams(vi.mocked(getFov).mock.calls[0]?.[1]);
		expect(query.get("start")).toBe("50");
		expect(query.get("limit")).toBe("25");
		expect(JSON.parse(query.get("sort") ?? "[]")).toEqual([
			{ field: "imageid", direction: "desc" },
		]);
		expect(JSON.parse(query.get("filter") ?? "{}")).toMatchObject({
			items: [{ field: "imageid", operator: "=", value: 7 }],
			logicOperator: "and",
		});
	});

	test("Defect選択中は一覧取得後もsFOV初期選択を抑制する", async () => {
		const target = makeFov(102);
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		harness.selectedDefect = makeDefect(1);
		vi.mocked(getFov).mockResolvedValue({
			total: 1,
			fovs: [target],
		});

		render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);

		await waitFor(() => {
			expect(store.get(analysisFovListAtom)).toEqual([target]);
		});
		expect(store.get(analysisSelectedFovAtom)).toBeUndefined();
		expect(harness.setMfovnoForSEMImage).not.toHaveBeenCalled();
		expect(harness.setSfovnoForSEMImage).not.toHaveBeenCalled();
		expect(harness.setSelectedChipIndex).not.toHaveBeenCalled();
	});

	test("連続Result切替では旧取得を中断し最新の応答だけを反映する", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		const requests: Array<FovRequest & { resultName: string }> = [];
		vi.mocked(getFov).mockImplementation((resultName, _query, signal) => {
			const request = deferred<FovResponse>();
			requests.push({ ...request, signal, resultName });
			return request.promise;
		});

		const view = render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);
		await waitFor(() => expect(requests).toHaveLength(1));
		act(() => store.set(analysisResultNameAtom, "next_result"));
		await waitFor(() => expect(requests).toHaveLength(2));
		act(() => store.set(analysisResultNameAtom, "latest_result"));
		await waitFor(() => expect(requests).toHaveLength(3));

		expect(requests.map(({ resultName }) => resultName)).toEqual([
			"tool_result",
			"next_result",
			"latest_result",
		]);
		expect(requests[0]?.signal.aborted).toBe(true);
		expect(requests[1]?.signal.aborted).toBe(true);

		const [firstRequest, secondRequest, latestRequest] = requests;
		if (
			firstRequest == null ||
			secondRequest == null ||
			latestRequest == null
		) {
			throw new Error("Expected three sFOV requests after Result changes");
		}
		const latestFov = makeFov(303);
		await resolveFov(latestRequest, { total: 3, fovs: [latestFov] });
		await resolveFov(secondRequest, { total: 2, fovs: [makeFov(202)] });
		await resolveFov(firstRequest, { total: 1, fovs: [makeFov(101)] });
		expect(store.get(analysisFovListAtom)).toEqual([latestFov]);
		view.unmount();
	});

	test("Result切替時は新取得の完了前に旧一覧・選択を消す", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		store.set(analysisMapChipFilterAtom, { chipX: 9, chipY: 8 });
		store.set(analysisCategoryDefectClassAtom, 4);
		const { result: fovListResult } = renderHook(() => useAnalysisFovList(), {
			wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
		});
		const requests: Array<FovRequest & { resultName: string }> = [];
		vi.mocked(getFov).mockImplementation((resultName, _query, signal) => {
			const request = deferred<FovResponse>();
			requests.push({ ...request, signal, resultName });
			return request.promise;
		});

		const view = render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);
		await waitFor(() => expect(requests).toHaveLength(1));
		const firstRequest = requests[0];
		if (firstRequest == null) throw new Error("Expected initial sFOV request");
		const oldFov = makeFov(101);
		await resolveFov(firstRequest, { total: 1, fovs: [oldFov] });
		await waitFor(() =>
			expect(store.get(analysisFovListAtom)).toEqual([oldFov]),
		);
		await waitFor(() => {
			expect(store.get(analysisSelectedFovAtom)).toEqual(oldFov);
			expect(fovListResult.current.total).toBe(1);
		});
		const selectedChipCallsBeforeSwitch =
			harness.setSelectedChipIndex.mock.calls.length;

		harness.selectedDefect = makeDefect(3);
		act(() => store.set(analysisResultNameAtom, "next_result"));
		await waitFor(() => expect(requests).toHaveLength(2));

		expect(harness.selectedDefect).toBeUndefined();
		expect(harness.setSelectedDefect).toHaveBeenCalledTimes(1);
		expect(harness.setSelectedDefect).toHaveBeenCalledWith(undefined);
		expect(harness.setMfovnoForSEMImage).toHaveBeenNthCalledWith(2, undefined);
		expect(harness.setSfovnoForSEMImage).toHaveBeenNthCalledWith(2, undefined);
		expect(harness.setSelectedChipIndex).toHaveBeenLastCalledWith(
			expect.objectContaining({ x: 0, y: 0 }),
		);
		expect(harness.setSelectedChipIndex).toHaveBeenCalledTimes(
			selectedChipCallsBeforeSwitch + 1,
		);
		expect(harness.setClickedPoint).toHaveBeenCalledWith(undefined);
		expect(store.get(analysisMapChipFilterAtom)).toBeNull();
		expect(store.get(analysisCategoryDefectClassAtom)).toBeNull();
		expect
			.soft({
				fovList: store.get(analysisFovListAtom),
				selectedFov: store.get(analysisSelectedFovAtom),
			})
			.toEqual({ fovList: [], selectedFov: undefined });
		expect(fovListResult.current.total).toBe(0);

		const newFov = makeFov(202);
		const secondRequest = requests[1];
		if (secondRequest == null) throw new Error("Expected next sFOV request");
		await resolveFov(secondRequest, { total: 1, fovs: [newFov] });
		await waitFor(() =>
			expect(store.get(analysisFovListAtom)).toEqual([newFov]),
		);
		await waitFor(() => {
			expect(store.get(analysisSelectedFovAtom)).toEqual(newFov);
			expect(fovListResult.current.total).toBe(1);
		});
		expect(harness.setMfovnoForSEMImage).toHaveBeenLastCalledWith(
			newFov.mfovno,
		);
		expect(harness.setSfovnoForSEMImage).toHaveBeenLastCalledWith(
			newFov.sfovno,
		);
		expect(harness.setSelectedChipIndex).toHaveBeenLastCalledWith(
			expect.objectContaining({ x: newFov.indexX, y: newFov.indexY }),
		);
		view.unmount();
	});

	test("controller unmount aborts all active sFOV requests", async () => {
		const store = createStore();
		store.set(analysisResultNameAtom, "tool_result");
		const requests: FovRequest[] = [];
		vi.mocked(getFov).mockImplementation((_resultName, _query, signal) => {
			const request = deferred<FovResponse>();
			requests.push({ ...request, signal });
			return request.promise;
		});

		const view = render(
			<Provider store={store}>
				<AnalysisSFovListController />
			</Provider>,
		);
		await waitFor(() => expect(requests).toHaveLength(1));
		view.unmount();

		expect(requests.every(({ signal }) => signal.aborted)).toBe(true);
		for (const request of requests) {
			await resolveFov(request, { total: 0, fovs: [] });
		}
		expect(store.get(analysisFovListAtom)).toEqual([]);
	});
});
