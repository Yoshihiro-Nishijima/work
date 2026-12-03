import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { useDataset } from "~/features/adc-annotation/hooks/useDataset";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

describe("useDataset", () => {
	afterEach(() => {
		cleanup();
	});

	test("useDataset 初期値確認", () => {
		const { result } = renderHook(() => useDataset(), {
			wrapper,
		});

		expect(result.current.datasetName).toEqual("");
		expect(result.current.datasetType).toEqual("");
	});

	test("useDataset datasetNameに値をセットする", async () => {
		const expectDatasetName = "test";
		const { result } = renderHook(() => useDataset(), {
			wrapper,
		});

		act(() => {
			result.current.setDatasetName(expectDatasetName);
		});

		expect(result.current.datasetName).toEqual(expectDatasetName);
	});

	test("useDataset datasetTypeに値をセットする", async () => {
		const expectDatasetType = "testType";
		const { result } = renderHook(() => useDataset(), {
			wrapper,
		});

		act(() => {
			result.current.setDatasetType(expectDatasetType);
		});

		expect(result.current.datasetType).toEqual(expectDatasetType);
	});
});
