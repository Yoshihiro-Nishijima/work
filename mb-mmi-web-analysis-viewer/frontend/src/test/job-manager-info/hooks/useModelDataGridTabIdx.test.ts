import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { useModelDataGridTabIdx } from "~/features/job-manager-info/hooks/useModelDataGridTabIdx";

describe("useModelDataGridTabIdx", () => {
	afterEach(() => {
		cleanup();
	});
	test("getModelDataGridTabIdxの初期値確認 ", () => {
		const expectIdx = 0;
		const { result } = renderHook(() => useModelDataGridTabIdx(), {
			wrapper,
		});
		expect(result.current.modelDataGridTabIdx).toStrictEqual(expectIdx);
		expect(result.current.trainingType).toEqual("D2D");
	});
	test("setModelDataGridTabIdxの確認(D2DB)", () => {
		const expectIdx = 1;
		const { result } = renderHook(() => useModelDataGridTabIdx(), {
			wrapper,
		});
		act(() => {
			result.current.setModelDataGridTabIdx(expectIdx);
		});
		expect(result.current.modelDataGridTabIdx).toStrictEqual(expectIdx);
		expect(result.current.trainingType).toEqual("D2DB");
	});
	test("setModelDataGridTabIdxの確認(範囲外)", () => {
		const expectIdx = 10;
		const { result } = renderHook(() => useModelDataGridTabIdx(), {
			wrapper,
		});
		act(() => {
			result.current.setModelDataGridTabIdx(expectIdx);
		});
		expect(result.current.modelDataGridTabIdx).toStrictEqual(expectIdx);
		expect(result.current.trainingType).toEqual("D2D");
	});
});
