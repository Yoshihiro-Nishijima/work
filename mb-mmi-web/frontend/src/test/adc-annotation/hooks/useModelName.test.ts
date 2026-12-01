import { act, renderHook } from "@testing-library/react";
import { HTTPError } from "ky";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as api from "../../../features/adc-annotation/api/saveModelName";
import { useModelName } from "../../../features/adc-annotation/hooks/useModelName";

describe("useModelName", () => {
	afterEach(() => {
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	vi.mock("~/features/adc-annotation/hooks/useDataset", () => ({
		useDataset: () => ({ datasetName: "dataset", datasetType: "ADC" }),
	}));

	test("useModelName API成功時にonSuccessが呼ばれる", async () => {
		const mockSave = vi
			.spyOn(api, "saveModelName")
			.mockResolvedValueOnce(undefined);
		const onSuccess = vi.fn();
		const onError = vi.fn();

		const { result } = renderHook(() => useModelName());

		await act(async () => {
			await result.current.doSaveModelName("model", onSuccess, onError);
		});

		expect(mockSave).toHaveBeenCalledWith(
			"dataset",
			"model",
			expect.any(AbortSignal),
		);
		expect(onSuccess).toHaveBeenCalledWith("Succeeded in saving model.");
		expect(onError).not.toHaveBeenCalled();
	});

	test("useModelName API失敗時にonErrorが呼ばれる（APIメッセージあり）", async () => {
		const mockResponse = new Response(JSON.stringify({ error: "API Error" }), {
			status: 400,
		});
		const request = new Request("http://test");
		const error = new HTTPError(mockResponse, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		const mockSave = vi
			.spyOn(api, "saveModelName")
			.mockRejectedValueOnce(error);
		const onSuccess = vi.fn();
		const onError = vi.fn();

		const { result } = renderHook(() => useModelName());

		await act(async () => {
			await result.current.doSaveModelName("model", onSuccess, onError);
		});

		expect(mockSave).toHaveBeenCalled();
		await Promise.resolve();
		expect(onSuccess).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledWith("API Error");
	});

	test("useModelName API失敗時にonErrorが呼ばれる（APIメッセージなし）", async () => {
		const mockResponse = new Response(null, {
			status: 400,
		});
		const request = new Request("http://test");
		const error = new HTTPError(mockResponse, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		const mockSave = vi
			.spyOn(api, "saveModelName")
			.mockRejectedValueOnce(error);
		const onSuccess = vi.fn();
		const onError = vi.fn();

		const { result } = renderHook(() => useModelName());

		await act(async () => {
			await result.current.doSaveModelName("model", onSuccess, onError);
		});

		expect(mockSave).toHaveBeenCalled();
		await Promise.resolve();
		expect(onSuccess).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledWith("saveModelName fail");
	});

	test("useModelName API失敗時にonErrorが呼ばれる（一般 Error）", async () => {
		const mockSave = vi
			.spyOn(api, "saveModelName")
			.mockRejectedValueOnce(new Error("network error"));
		const onSuccess = vi.fn();
		const onError = vi.fn();

		const { result } = renderHook(() => useModelName());

		await act(async () => {
			await result.current.doSaveModelName("model", onSuccess, onError);
		});

		expect(mockSave).toHaveBeenCalled();
		expect(onSuccess).not.toHaveBeenCalled();
		expect(onError).toHaveBeenCalledWith("network error");
	});
});
