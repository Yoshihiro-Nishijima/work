import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, describe, expect, test } from "vitest";

import { useDefectListView } from "~/features/defect-list/hooks/useDefectListView";

describe("useDefectListView", () => {
	afterAll(() => {
		cleanup();
	});
	test("defectListView 初期値(list)確認", () => {
		const { result } = renderHook(() => useDefectListView(), { wrapper });
		expect(result.current.defectListView).toStrictEqual("list");
	});
	test("defectListView thumbnailList確認", () => {
		const defectListView = "thumbnailList";
		const { result } = renderHook(() => useDefectListView(), { wrapper });
		act(() => {
			result.current.setDefectListView(defectListView);
		});
		expect(result.current.defectListView).toBe(defectListView);
	});
	test("defectListView thumbnail確認", () => {
		const defectListView = "thumbnail";
		const { result } = renderHook(() => useDefectListView(), { wrapper });
		act(() => {
			result.current.setDefectListView(defectListView);
		});
		expect(result.current.defectListView).toBe(defectListView);
	});
});
