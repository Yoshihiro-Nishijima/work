import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { JOBPROGRESS_SHOW_INTERVAL } from "~/config";
import * as getJobProgressList from "~/features/progress-monitor/api/getJobProgressList";
import * as postCancelJob from "~/features/progress-monitor/api/postCancelJob";
import { useJobProgressInfo } from "~/features/progress-monitor/hooks/useJobProgressInfo";
import type { JobProgressInfo } from "~/features/progress-monitor/types";

const jobs = [
	{
		id: 1,
		idx: 0,
		name: "name1",
		status: "Running",
		processStatus: "Executing Engine",
		executionDate: 1669275168,
		jobType: "Trainable D2DB",
		class: "class",
		idw: "idw",
		idp: "idp",
		recipe: "",
		port: "A",
		slotNo: 1,
		lotID: "lot",
		processID: "process",
		operator: "operator",
		numberOfImages: 10,
		numberOfFinished: 1,
		progress: 10,
		estimatedFinishDate: 1669275168,
		cancelable: true,
	},
	{
		id: 2,
		idx: 1,
		name: "name2",
		status: "Running",
		processStatus: "Executing Engine",
		executionDate: 1669275168,
		jobType: "Trainable D2DB",
		class: "class",
		idw: "idw",
		idp: "idp",
		recipe: "",
		port: "A",
		slotNo: 1,
		lotID: "lot",
		processID: "process",
		operator: "operator",
		numberOfImages: 10,
		numberOfFinished: 5,
		progress: 80,
		estimatedFinishDate: 1670275168,
		cancelable: false,
	},
];
const testJobProgressInfo = [
	{
		idx: 0,
		id: jobs[0].id,
		name: jobs[0].name,
		status: jobs[0].status,
		processStatus: jobs[0].processStatus,
		executionDate: jobs[0].executionDate,
		jobType: jobs[0].jobType,
		class: jobs[0].class,
		idw: jobs[0].idw,
		idp: jobs[0].idp,
		recipe: jobs[0].recipe,
		port: jobs[0].port,
		slotNo: jobs[0].slotNo,
		lotID: jobs[0].lotID,
		processID: jobs[0].processID,
		operator: jobs[0].operator,
		numberOfImages: jobs[0].numberOfImages,
		numberOfFinished: jobs[0].numberOfFinished,

		cancelable: jobs[0].cancelable,
	},
	{
		idx: 1,
		id: jobs[0].id,
		status: jobs[0].progress,
		executionDate: jobs[0].executionDate,
	},
	{
		idx: 2,
		id: jobs[1].id,
		name: jobs[1].name,
		status: jobs[1].status,
		processStatus: jobs[1].processStatus,
		executionDate: jobs[1].executionDate,
		jobType: jobs[1].jobType,
		class: jobs[1].class,
		idw: jobs[1].idw,
		idp: jobs[1].idp,
		recipe: jobs[1].recipe,
		port: jobs[1].port,
		slotNo: jobs[1].slotNo,
		lotID: jobs[1].lotID,
		processID: jobs[1].processID,
		operator: jobs[1].operator,
		numberOfImages: jobs[1].numberOfImages,
		numberOfFinished: jobs[1].numberOfFinished,

		cancelable: jobs[1].cancelable,
	},
	{
		idx: 3,
		id: jobs[1].id,
		status: jobs[1].progress,
		executionDate: jobs[1].estimatedFinishDate,
	},
] as JobProgressInfo[];

const testJobProgressInfo1 = [
	{
		idx: 0,
		id: jobs[0].id,
		name: jobs[0].name,
		status: jobs[0].status,
		processStatus: jobs[0].processStatus,
		executionDate: jobs[0].executionDate,
		jobType: jobs[0].jobType,
		class: jobs[0].class,
		idw: jobs[0].idw,
		idp: jobs[0].idp,
		recipe: jobs[0].recipe,
		port: jobs[0].port,
		slotNo: jobs[0].slotNo,
		lotID: jobs[0].lotID,
		processID: jobs[0].processID,
		operator: jobs[0].operator,
		numberOfImages: jobs[0].numberOfImages,
		numberOfFinished: jobs[0].numberOfFinished,

		cancelable: jobs[0].cancelable,
	},
	{
		idx: 1,
		id: jobs[0].id,
		status: jobs[0].progress,
		executionDate: jobs[0].estimatedFinishDate,
	},
] as JobProgressInfo[];

const testJobProgressInfo2 = [
	{
		idx: 0,
		id: jobs[1].id,
		name: jobs[1].name,
		status: jobs[1].status,
		processStatus: jobs[1].processStatus,
		executionDate: jobs[1].executionDate,
		jobType: jobs[1].jobType,
		class: jobs[1].class,
		idw: jobs[1].idw,
		idp: jobs[1].idp,
		recipe: jobs[1].recipe,
		port: jobs[1].port,
		slotNo: jobs[1].slotNo,
		lotID: jobs[1].lotID,
		processID: jobs[1].processID,
		operator: jobs[1].operator,
		numberOfImages: jobs[1].numberOfImages,
		numberOfFinished: jobs[1].numberOfFinished,
		cancelable: jobs[1].cancelable,
	},
	{
		idx: 1,
		id: jobs[1].id,
		status: jobs[1].progress,
		executionDate: jobs[1].estimatedFinishDate,
	},
] as JobProgressInfo[];

describe("useJobProgressInfo", () => {
	const getJobProgressListSpy = vi.spyOn(
		getJobProgressList,
		"getJobProgressList",
	);
	getJobProgressListSpy
		.mockResolvedValue([jobs[0], jobs[1]])
		// 1回目の応答
		.mockReturnValueOnce(Promise.resolve([jobs[0]]))
		// 2回目の応答
		.mockReturnValueOnce(Promise.resolve([jobs[1]]));
	beforeEach(() => {
		vi.clearAllMocks();
		// timer を止めて、時間を操作できるようにする
		vi.useFakeTimers();
	});
	afterEach(() => {
		// timer を戻す
		vi.restoreAllMocks();
		cleanup();
	});

	test("定期的に jobProgressInfos がセットされること", async () => {
		const { result } = renderHook(() => useJobProgressInfo(), {
			wrapper: Provider,
		});
		// 初期値
		expect(result.current.jobProgressInfos).toStrictEqual([]);

		// １回目データ取得後
		await act(async () => {
			vi.advanceTimersByTime(1000);
		});
		expect(result.current.jobProgressInfos).toStrictEqual(testJobProgressInfo1);
		// 2回目データ取得後
		await act(async () => {
			vi.advanceTimersByTime(JOBPROGRESS_SHOW_INTERVAL);
		});
		expect(result.current.jobProgressInfos).toStrictEqual(testJobProgressInfo2);

		// 3回目データ取得後
		await act(async () => {
			vi.advanceTimersByTime(JOBPROGRESS_SHOW_INTERVAL);
		});
		expect(result.current.jobProgressInfos).toStrictEqual(testJobProgressInfo);
	});

	describe("setSelectedJobProgressIdxの確認", () => {
		test("引数に数値以外が渡った場合、selectedJobProgress・cancelableが想定通り設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(Number("ABC"));
			});
			expect(result.current.cancelable).toBe(false);
			expect(result.current.selectedJobProgress).toBeUndefined();
		});

		test("引数にjobProgressInfosの件数以上の数値が渡った場合、selectedJobProgress・cancelableが想定通り設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(100);
			});
			expect(result.current.cancelable).toBe(false);
			expect(result.current.selectedJobProgress).toBeUndefined();
		});

		test("引数に1が渡った場合、selectedJobProgressに1行目のデータが設定されること、rowSelectionが想定通り設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(1);
			});
			expect(result.current.cancelable).toBe(jobs[0].cancelable);
			expect(result.current.selectedJobProgress).toEqual(
				expect.objectContaining({
					name: jobs[0].name,
					cancelable: jobs[0].cancelable,
				}),
			);
			expect(result.current.rowSelection).toEqual([0, 1]);
		});
	});

	describe("rowSelection、setRowSelectionの確認", () => {
		test("setSelectedJobProgressIdxの引数に2の倍数が渡った場合、rowSelectionが想定通り設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(2);
			});
			expect(result.current.rowSelection).toEqual([2, 3]);
		});

		test("setSelectedJobProgressIdxの引数に2の倍数以外が渡った場合、rowSelectionが想定通り設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(1);
			});
			expect(result.current.rowSelection).toEqual([0, 1]);
		});
	});

	describe("selectedJobProgressの確認", () => {
		test("初期状態ではselectedJobProgressがundefinedであること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});

			expect(result.current.selectedJobProgress).toBeUndefined();
		});

		test("setSelectedJobProgressIdxで行を選択するとselectedJobProgressが設定されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0);
			});
			expect(result.current.selectedJobProgress).toEqual(
				expect.objectContaining({
					id: jobs[0].id,
					name: jobs[0].name,
					cancelable: jobs[0].cancelable,
				}),
			);
		});

		test("無効なインデックスを指定するとselectedJobProgressがundefinedになること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0);
			});
			expect(result.current.selectedJobProgress).toBeDefined();

			act(() => {
				result.current.setSelectedJobProgressIdx(999);
			});
			expect(result.current.selectedJobProgress).toBeUndefined();
		});
	});

	describe("cancelableの確認", () => {
		test("selectedJobProgressが未選択の場合、cancelableがfalseであること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});

			expect(result.current.cancelable).toBe(false);
		});

		test("cancelable=trueのジョブを選択すると、cancelableがtrueになること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0); // jobs[0] is cancelable
			});
			expect(result.current.cancelable).toBe(true);
		});

		test("cancelable=falseのジョブを選択すると、cancelableがfalseになること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(2); // jobs[1] is not cancelable
			});
			expect(result.current.cancelable).toBe(false);
		});
	});

	describe("cancel関数の確認", () => {
		test("selectedJobProgressが未選択の場合、cancelがundefinedを返すこと", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});

			const cancelResult = await result.current.cancel();
			expect(cancelResult).toBeUndefined();
		});

		test("cancelable=falseのジョブでcancelを呼ぶとundefinedを返すこと", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(2); // jobs[1] is not cancelable
			});

			const cancelResult = await result.current.cancel();
			expect(cancelResult).toBeUndefined();
		});

		test("cancelable=trueのジョブでcancelを呼ぶとpostCancelJobが実行されること", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const postCancelJobSpy = vi.spyOn(postCancelJob, "postCancelJob");
			postCancelJobSpy.mockResolvedValue({});

			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0); // jobs[0] is cancelable
			});

			await act(async () => {
				await result.current.cancel();
			});

			expect(postCancelJobSpy).toHaveBeenCalledWith(
				{ name: jobs[0].name },
				expect.any(AbortSignal),
			);
		});

		test("postCancelJobが成功した場合、undefinedを返すこと", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const postCancelJobSpy = vi.spyOn(postCancelJob, "postCancelJob");
			postCancelJobSpy.mockResolvedValue({});

			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0);
			});

			let cancelResult: string | undefined;
			await act(async () => {
				cancelResult = await result.current.cancel();
			});

			expect(cancelResult).toBeUndefined();
		});

		test("postCancelJobがエラーの場合、エラーメッセージを返すこと", async () => {
			const getJobProgressListSpy = vi.spyOn(
				getJobProgressList,
				"getJobProgressList",
			);
			getJobProgressListSpy.mockReturnValue(
				Promise.resolve([jobs[0], jobs[1]]),
			);
			const postCancelJobSpy = vi.spyOn(postCancelJob, "postCancelJob");
			const errorMessage = "Cancel failed";

			// HTTPErrorとして正しくモック
			const mockResponse = new Response(
				JSON.stringify({ message: errorMessage }),
				{
					status: 500,
					headers: { "Content-Type": "application/json" },
				},
			);

			// HTTPErrorをシミュレート（kyのHTTPErrorに近い形）
			const error = Object.assign(new Error("HTTP Error"), {
				response: mockResponse,
				name: "HTTPError",
			});

			postCancelJobSpy.mockRejectedValue(error);

			const { result } = renderHook(() => useJobProgressInfo(), {
				wrapper: Provider,
			});
			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			act(() => {
				result.current.setSelectedJobProgressIdx(0);
			});

			let cancelResult: string | undefined;
			await act(async () => {
				cancelResult = await result.current.cancel();
			});

			expect(cancelResult).toBe(errorMessage);
		});
	});
});
