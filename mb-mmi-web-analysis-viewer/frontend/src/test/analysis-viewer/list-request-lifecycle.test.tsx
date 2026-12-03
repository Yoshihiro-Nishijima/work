import { act, cleanup, render } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const harness = vi.hoisted(() => ({
	gridProps: null as unknown,
	refreshHandler: undefined as (() => void) | undefined,
}));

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

vi.mock(
	"~/features/analysis-viewer/core/hooks/useMapSelectionStatus",
	() => ({
		useAnalysisMapSelectionStatus: () => ({
			setSelectedChipIndex: vi.fn(),
		}),
	}),
);

vi.mock(
	"~/features/analysis-viewer/core/hooks/useMapClickedStatus",
	() => ({
		useAnalysisMapClickedStatus: () => ({ setClickedPoint: vi.fn() }),
	}),
);

vi.mock(
	"~/features/analysis-viewer/core/hooks/useSelectedDefect",
	() => ({
		useAnalysisSelectedDefect: () => ({
			selectedDefect: undefined,
			setSelectedDefect: vi.fn(),
		}),
	}),
);

vi.mock("~/features/analysis-viewer/map-data/hooks", () => ({
	useAnalysisMfovnoForSEMImage: () => ({ setMfovnoForSEMImage: vi.fn() }),
	useAnalysisSfovnoForSEMImage: () => ({ setSfovnoForSEMImage: vi.fn() }),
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

import { GridLogicOperator, type GridFilterModel } from "@mui/x-data-grid-pro";
import { DefectDataGridList } from "~/features/analysis-viewer/defect-list/components/DefectDataGridList";
import { SFovDataGrid } from "~/features/analysis-viewer/s-fov-list/components/SFovDataGrid";
import { analysisResultNameAtom } from "~/features/analysis-viewer/core/hooks/useResultName";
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
		const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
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
