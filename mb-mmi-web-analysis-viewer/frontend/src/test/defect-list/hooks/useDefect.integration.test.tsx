import { useEffect, type PropsWithChildren } from "react";

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider, createStore, useAtomValue } from "jotai";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { transferableAbortController } from "node:util";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import { API_URL } from "~/config";
import {
	mapChipFilterAtom,
	useDefect,
	useSetMapChipFilter,
} from "~/features/defect-list/hooks/useDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { GridLogicOperator } from "@mui/x-data-grid-pro";

const resultName = "integration_result";
const server = setupServer();

const createDefect = (defectId: number): DefectRecord => ({
	defectId,
	topLeftX: 10,
	topLeftY: 20,
	bottomRightX: 30,
	bottomRightY: 40,
	abnormality: 1,
	defectClass: 2,
	gray: 3,
	grayDiff: 4,
	width: 20,
	height: 20,
	layers: [1],
	caughtBy: 1,
	src: "defect.png",
	coordX: 100,
	coordY: 200,
	chipX: 4,
	chipY: -2,
	mFOVno: 1,
	sFOVno: 2,
	defectNo: defectId,
	area: 5,
});

const useDefectWithFetch = () => {
	const defect = useDefect();
	const setMapChipFilter = useSetMapChipFilter();
	const mapChipFilter = useAtomValue(mapChipFilterAtom);

	useEffect(() => {
		return defect.setDefect();
	}, [defect.setDefect]);

	return { ...defect, mapChipFilter, setMapChipFilter };
};

describe("useDefect Map filter integration", () => {
	beforeAll(() => {
		vi.stubGlobal("AbortController", function () {
			return transferableAbortController();
		});
		server.listen({ onUnhandledRequest: "error" });
	});

	afterEach(() => {
		cleanup();
		server.resetHandlers();
	});

	afterAll(() => {
		server.close();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	test("Map条件変更で実APIを再取得し、同じ条件は状態更新しない", async () => {
		const store = createStore();
		store.set(resultNameAtom, resultName);

		const requests: URL[] = [];
		let responseCount = 0;
		server.use(
			http.get(`${API_URL}/results/${resultName}/defects`, ({ request }) => {
				requests.push(new URL(request.url));
				responseCount += 1;
				return HttpResponse.json({
					total: responseCount,
					defects: [createDefect(responseCount)],
				});
			}),
		);

		const onMapChipFilterChange = vi.fn();
		const unsubscribe = store.sub(
			mapChipFilterAtom,
			onMapChipFilterChange,
		);
		const wrapper = ({ children }: PropsWithChildren) => (
			<Provider store={store}>{children}</Provider>
		);
		const { result } = renderHook(useDefectWithFetch, { wrapper });

		await waitFor(() => expect(requests).toHaveLength(1));
		await waitFor(() => expect(result.current.total).toBe(1));

		act(() => {
			result.current.setFilter({
				items: [{ field: "defectId", operator: "is", value: 11 }],
				logicOperator: GridLogicOperator.Or,
			});
			result.current.setSort([{ field: "defectId", direction: "desc" }]);
			result.current.setPagination({ pageSize: 50, page: 3 });
		});

		await waitFor(() => expect(requests).toHaveLength(2));
		await waitFor(() => expect(result.current.total).toBe(2));
		expect(result.current.pagination).toEqual({ pageSize: 50, page: 3 });

		requests.length = 0;
		onMapChipFilterChange.mockClear();
		act(() => result.current.setMapChipFilter({ chipX: 4, chipY: -2 }));

		expect(result.current.mapChipFilter).toEqual({ chipX: 4, chipY: -2 });
		expect(result.current.pagination).toEqual({ pageSize: 50, page: 0 });
		expect(onMapChipFilterChange).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(requests).toHaveLength(1));
		await waitFor(() => expect(result.current.total).toBe(3));

		const requestUrl = requests[0];
		expect(requestUrl.searchParams.get("start")).toBeNull();
		expect(requestUrl.searchParams.get("limit")).toBe("50");
		expect(JSON.parse(requestUrl.searchParams.get("sort") ?? "null")).toEqual([
			{ field: "defectId", direction: "desc" },
		]);
		expect(
			JSON.parse(requestUrl.searchParams.get("filter") ?? "null"),
		).toEqual({
			items: [
				{ field: "defectId", operator: "is", value: 11 },
				{ field: "chipX", operator: "=", value: 4 },
				{ field: "chipY", operator: "=", value: -2 },
			],
			logicOperator: "and",
		});
		expect(result.current.filter?.items).toEqual([
			{ field: "defectId", operator: "is", value: 11 },
		]);
		expect(result.current.sort).toEqual([
			{ field: "defectId", direction: "desc" },
		]);
		expect(result.current.defectList).toEqual([createDefect(3)]);
		expect(result.current.total).toBe(3);

		act(() => result.current.setPagination({ pageSize: 50, page: 2 }));
		await waitFor(() => expect(requests).toHaveLength(2));
		await waitFor(() => expect(result.current.total).toBe(4));
		requests.length = 0;
		onMapChipFilterChange.mockClear();
		const setDefectBeforeSameCondition = result.current.setDefect;

		act(() => result.current.setMapChipFilter({ chipX: 4, chipY: -2 }));

		expect(result.current.pagination).toEqual({ pageSize: 50, page: 2 });
		expect(result.current.setDefect).toBe(setDefectBeforeSameCondition);
		expect(onMapChipFilterChange).not.toHaveBeenCalled();
		expect(requests).toHaveLength(0);

		unsubscribe();
	});
});