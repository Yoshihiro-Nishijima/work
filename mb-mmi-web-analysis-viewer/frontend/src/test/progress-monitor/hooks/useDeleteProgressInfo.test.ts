import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { HTTPError } from "ky";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as deleteDeleteProgressModule from "~/features/progress-monitor/api/deleteDeleteProgress";
import * as postRetryDeleteProgressModule from "~/features/progress-monitor/api/postRetryDeleteProgress";
import { useDeleteProgressInfo } from "~/features/progress-monitor/hooks/useDeleteProgressInfo";
import type { DeleteProgressInfo } from "~/features/progress-monitor/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

// テスト用行データ
const rows: DeleteProgressInfo[] = [
	{
		name: "result_1",
		toolData: "toolData_1",
		status: 0,
		processTime: 10,
		executionDate: 1700000000,
		reExecuted: 0,
		class: "cls",
		idw: "idw",
		idp: "idp",
		recipe: "rcp",
		port: "A",
		slotNo: 1,
		lotID: "lot",
		processID: "proc",
		jobType: "JobType",
		operator: "op",
		comment: "c1",
		imageNum: 1,
		error: "",
		diskSize: 1,
		isLocked: 0,
		idx: 1,
		deleteStatus: "Queued",
		deleteError: undefined,
		restorable: true,
	},
	{
		name: "result_2",
		toolData: "toolData_2",
		status: 0,
		processTime: 20,
		executionDate: 1700000002,
		reExecuted: 0,
		class: "cls",
		idw: "idw",
		idp: "idp",
		recipe: "rcp",
		port: "A",
		slotNo: 2,
		lotID: "lot",
		processID: "proc",
		jobType: "JobType",
		operator: "op",
		comment: "c2",
		imageNum: 2,
		error: "",
		diskSize: 2,
		isLocked: 0,
		idx: 2,
		deleteStatus: "Running",
		deleteError: undefined,
		restorable: false,
	},
];

describe("useDeleteProgressInfo (revised)", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});

	const deleteDeleteProgressSpy = vi.spyOn(
		deleteDeleteProgressModule,
		"deleteDeleteProgress",
	);

	const postRetryDeleteProgressSpy = vi.spyOn(
		postRetryDeleteProgressModule,
		"postRetryDeleteProgress",
	);

	// 行未選択時は API を呼ばない
	test("restore: 行未選択時 API呼び出しなし", async () => {
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		const ret = await result.current.restore();
		expect(ret).toBeUndefined();
		expect(deleteDeleteProgressSpy).not.toHaveBeenCalled();
	});

	// restore 成功時は undefined を返却
	test("restore: 成功時 undefined 返却 & API呼び出し", async () => {
		deleteDeleteProgressSpy.mockResolvedValue(undefined);
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			// restore 可の行を選択
			result.current.setSelectedRow(rows[0]);
		});
		const ret = await result.current.restore();
		expect(ret).toBeUndefined();
		expect(deleteDeleteProgressSpy).toHaveBeenCalledTimes(1);
		expect(deleteDeleteProgressSpy.mock.calls[0][0]).toStrictEqual({
			name: rows[0].name,
		});
	});

	// HTTPError 時は構造化情報 (message/status)
	test("restore: HTTPError 時 レスポンス本文を返す", async () => {
		const response = new Response("ERR_BODY", { status: 500 });
		const request = new Request("http://test");
		const httpError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		deleteDeleteProgressSpy.mockRejectedValue(httpError);
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rows[0]);
		});
		const ret = await result.current.restore();
		await waitFor(() => {
			expect(ret?.message).toBe("ERR_BODY");
			expect(ret?.status).toBe(500);
		});
	});

	// errorDate があれば retry 可能
	test("retryable: errorDate ありで true", () => {
		const rowWithError: DeleteProgressInfo = {
			...rows[0],
			deleteStatus: "Failed",
		};
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rowWithError);
		});
		expect(result.current.retryable).toBe(true);
	});

	// errorDate が無ければ retry 不可
	test("retryable: errorDate なしで false", () => {
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rows[0]);
		});
		expect(result.current.retryable).toBe(false);
	});

	// retryable=false 条件では API 呼び出し無し
	test("retry: retryable=false で API 呼び出し無し", async () => {
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rows[0]);
		});
		const ret = await result.current.retry();
		expect(ret).toBeUndefined();
		expect(postRetryDeleteProgressSpy).not.toHaveBeenCalled();
	});

	// retry 成功時は undefined
	test("retry: 成功時 undefined 返却 & API 呼び出し", async () => {
		postRetryDeleteProgressSpy.mockResolvedValue(undefined);
		const rowWithError: DeleteProgressInfo = {
			...rows[0],
			deleteStatus: "Failed",
		};
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rowWithError);
		});
		const ret = await result.current.retry();
		expect(ret).toBeUndefined();
		expect(postRetryDeleteProgressSpy).toHaveBeenCalledTimes(1);
		expect(postRetryDeleteProgressSpy.mock.calls[0][0]).toBe(rowWithError.name);
	});

	// retry HTTPError で本文抽出
	test("retry: HTTPError 本文抽出", async () => {
		const response = new Response("RETRY_ERR", { status: 500 });
		const request = new Request("http://test/retry");
		const httpError = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		postRetryDeleteProgressSpy.mockRejectedValue(httpError);
		const rowWithError: DeleteProgressInfo = {
			...rows[0],
			deleteStatus: "Failed",
		};
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rowWithError);
		});
		const ret = await result.current.retry();
		await waitFor(() => {
			expect(ret).toBe("RETRY_ERR");
		});
	});

	// retry 一般 Error で message 抽出
	test("retry: 一般 Error message 抽出", async () => {
		postRetryDeleteProgressSpy.mockRejectedValue(new Error("retry fail"));
		const rowWithError: DeleteProgressInfo = {
			...rows[0],
			deleteStatus: "Failed",
		};
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rowWithError);
		});
		const ret = await result.current.retry();
		expect(ret).toBe("retry fail");
	});

	// restore 一般 Error で message 抽出
	test("restore: 一般的なError時 messageを返す", async () => {
		deleteDeleteProgressSpy.mockRejectedValue(new Error("fail"));
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rows[0]);
		});
		const ret = await result.current.restore();
		expect(ret?.message).toBe("fail");
	});

	// 選択解除で初期状態へ戻る
	test("選択解除で selectedRow undefined, restorable=false", () => {
		const { result } = renderHook(() => useDeleteProgressInfo(), { wrapper });
		act(() => {
			result.current.setSelectedRow(rows[0]);
		});
		act(() => {
			result.current.setSelectedRow(undefined);
		});
		expect(result.current.selectedRow).toBeUndefined();
	});
});
