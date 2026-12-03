import { type GridFilterModel, GridLogicOperator } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { analysisFilterAtom } from "~/features/analysis-viewer/defect-list/hooks/useDefect";
import {
	DEFAULT_FILTER_ITEM,
	useAnalysisDefectFilter,
} from "~/features/analysis-viewer/defect-list/hooks/useDefectFilter";

describe("Analysis Viewer useAnalysisDefectFilter", () => {
	afterEach(() => {
		cleanup();
	});

	test("確定条件だけをatomへ反映し、入力途中は保持、全解除で初期条件に戻す", () => {
		const store = createStore();
		const committed: GridFilterModel = {
			items: [{ field: "width", operator: ">", value: "50" }],
			logicOperator: GridLogicOperator.Or,
		};
		const pending: GridFilterModel = {
			items: [
				...committed.items,
				{ field: "height", operator: "<", value: "" },
			],
			logicOperator: GridLogicOperator.Or,
		};

		const { result } = renderHook(() => useAnalysisDefectFilter(), {
			wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
		});

		act(() => result.current.setGridFilterData(committed, false));
		expect(store.get(analysisFilterAtom)).toEqual(committed);

		act(() => result.current.setGridFilterData(pending, true));
		expect(result.current.filterManagement).toEqual(pending);
		expect(store.get(analysisFilterAtom)).toEqual(committed);

		act(() => result.current.setGridFilterData({ items: [] }, false));
		expect(store.get(analysisFilterAtom)).toEqual(DEFAULT_FILTER_ITEM);
	});
});
