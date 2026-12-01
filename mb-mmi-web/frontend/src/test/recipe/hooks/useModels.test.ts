import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getModels from "~/features/recipe/api/getModels";
import { useModels } from "~/features/recipe/hooks/useModels";
import modeParam from "~/mocks/mmi_mode_param.json";

describe("useModelsカスタムフックの確認", () => {
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	const getModelsSpy = vi.spyOn(getModels, "getModels");

	test("modelsの初期値の確認", async () => {
		getModelsSpy.mockResolvedValue(modeParam);
		const { result } = renderHook(() => useModels("Trainable D2D"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).toBeCalledWith(
				"Trainable D2D",
				new AbortController().signal,
			);
			expect(result.current.models).toEqual(modeParam);
		});
	});
	test("getModels実行時のエラー確認", async () => {
		getModelsSpy.mockRejectedValue(new Error("fail"));
		const { result } = renderHook(() => useModels("Trainable D2D"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).toBeCalledWith(
				"Trainable D2D",
				new AbortController().signal,
			);
			expect(result.current.models).toEqual([]);
		});
	});

	test("jobTypeがMatchingの場合の確認", async () => {
		getModelsSpy.mockResolvedValue(modeParam);
		const { result } = renderHook(() => useModels("Matching"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).not.toBeCalled();
			expect(result.current.models).toEqual([]);
		});
	});
	test("jobTypeがCameraの場合の確認", async () => {
		getModelsSpy.mockResolvedValue(modeParam);
		const { result } = renderHook(() => useModels("Camera"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).not.toBeCalled();
			expect(result.current.models).toEqual([]);
		});
	});
	test("jobTypeがC2Cの場合の確認", async () => {
		getModelsSpy.mockResolvedValue(modeParam);
		const { result } = renderHook(() => useModels("C2C"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).not.toBeCalled();
			expect(result.current.models).toEqual([]);
		});
	});
	test("jobTypeがD2Dの場合の確認", async () => {
		getModelsSpy.mockResolvedValue(modeParam);
		const { result } = renderHook(() => useModels("D2D"), {
			wrapper,
		});
		await waitFor(() => {
			expect(getModelsSpy).not.toBeCalled();
			expect(result.current.models).toEqual([]);
		});
	});
});
