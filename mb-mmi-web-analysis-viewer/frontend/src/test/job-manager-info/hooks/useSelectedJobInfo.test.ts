import { cleanup, renderHook } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, describe, expect, test } from "vitest";

import { useSelectedJobInfo } from "~/features/job-manager-info/hooks/useSelectedJobInfo";

describe("選択ジョブ管理用カスタムフック 確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("ToolDataの初期値確認", () => {
		const expectInitValue = "";
		const { selectedToolDataJobName } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		}).result.current;
		expect(selectedToolDataJobName).toBe(expectInitValue);
	});

	test("ToolData setter 確認", () => {
		const expectSetValue = "TestJob";
		const { result, rerender } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		});
		result.current.setSelectedToolDataJobName(expectSetValue);
		rerender();
		expect(result.current.selectedToolDataJobName).toBe(expectSetValue);
	});

	test("Resultsの初期値確認", () => {
		const expectInitValue = "";
		const { selectedResultsJobName } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		}).result.current;
		expect(selectedResultsJobName).toBe(expectInitValue);
	});

	test("Results setter 確認", () => {
		const expectSetValue = "TestJob";
		const { result, rerender } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		});
		result.current.setSelectedResultsJobName(expectSetValue);
		rerender();
		expect(result.current.selectedResultsJobName).toBe(expectSetValue);
	});

	test("Designの初期値確認", () => {
		const expectInitValue = "";
		const { selectedDesignJobName } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		}).result.current;
		expect(selectedDesignJobName).toBe(expectInitValue);
	});

	test("Design setter 確認", () => {
		const expectSetValue = "TestJob";
		const { result, rerender } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		});
		result.current.setSelectedDesignJobName(expectSetValue);
		rerender();
		expect(result.current.selectedDesignJobName).toBe(expectSetValue);
	});

	test("Nodeの初期値確認", () => {
		const expectInitValue = "";
		const { selectedNodeJobName } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		}).result.current;
		expect(selectedNodeJobName).toBe(expectInitValue);
	});

	test("Node setter 確認", () => {
		const expectSetValue = "TestJob";
		const { result, rerender } = renderHook(() => useSelectedJobInfo(), {
			wrapper: Provider,
		});
		result.current.setSelectedNodeJobName(expectSetValue);
		rerender();
		expect(result.current.selectedNodeJobName).toBe(expectSetValue);
	});
});
