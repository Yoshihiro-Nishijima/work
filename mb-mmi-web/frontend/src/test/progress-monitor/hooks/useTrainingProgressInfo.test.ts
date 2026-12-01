import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import { TRAININGPROGRESS_SHOW_INTERVAL } from "~/config";
import * as getTrainingProgressList from "~/features/progress-monitor/api/getTrainingProgressList";
import { cancellingTrainingIdsAtom } from "~/features/progress-monitor/hooks/useCancelTrainingProgressInfo";
import { useTrainingProgressInfo } from "~/features/progress-monitor/hooks/useTrainingProgressInfo";
import type { TrainingProgressInfo } from "~/features/progress-monitor/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const originalTrainings = [
	{
		id: 1,
		idx: 0,
		status: "Queued",
		processState: "",
		jobType: "Create Model",
		modelName: "TestHDL",
		progress: 10,
		submitDate: 1669275168,
		executionDate: 1669275168,
		finishProspectDate: 1669275168,
	},
	{
		id: 2,
		idx: 1,
		status: "Running",
		processState: "Learning",
		jobType: "Create Model",
		modelName: "TestHDL",
		progress: 80,
		submitDate: 1669275168,
		executionDate: 1669275168,
		finishProspectDate: 1669275168,
	},
] as TrainingProgressInfo[];

const splitTrainingProgressInfo1 = [
	{
		...originalTrainings[0],
		idx: 0,
	},
	{
		...originalTrainings[0],
		idx: 1,
	},
];

const splitTrainingProgressInfo = [
	{
		...originalTrainings[0],
		idx: 0,
	},
	{
		...originalTrainings[0],
		idx: 1,
	},
	{
		...originalTrainings[1],
		idx: 2,
	},
	{
		...originalTrainings[1],
		idx: 3,
	},
];

describe("useTrainingProgressInfo", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// timer を止めて、時間を操作できるようにする
		vi.useFakeTimers();
	});
	afterEach(() => {
		// timer を戻す
		vi.resetAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	const getTrainingProgressListSpy = vi.spyOn(
		getTrainingProgressList,
		"getTrainingProgressList",
	);

	const cancellingTrainingIdsAtomGetSpy = vi.spyOn(
		cancellingTrainingIdsAtom,
		"read",
	);
	const cancellingTrainingIdsAtomSetSpy = vi.spyOn(
		cancellingTrainingIdsAtom,
		"write",
	);

	describe("useEffectの確認", () => {
		test("定期的に trainingProgressInfos がセットされること", async () => {
			getTrainingProgressListSpy
				// 1回目の応答
				.mockReturnValueOnce(
					Promise.resolve({
						total: 2,
						results: [originalTrainings[0], originalTrainings[1]],
					}),
				)
				// 2回目の応答
				.mockReturnValueOnce(
					Promise.resolve({ total: 1, results: [originalTrainings[0]] }),
				);
			const { result } = renderHook(() => useTrainingProgressInfo(), {
				wrapper,
			});
			// 初期値
			expect(result.current.trainingProgressInfos).toStrictEqual([]);

			// １回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(1000);
			});
			expect(result.current.trainingProgressInfos).toStrictEqual(
				splitTrainingProgressInfo,
			);
			// 2回目データ取得後
			await act(async () => {
				vi.advanceTimersByTime(TRAININGPROGRESS_SHOW_INTERVAL);
			});
			expect(result.current.trainingProgressInfos).toStrictEqual(
				splitTrainingProgressInfo1,
			);
		});
	});

	describe("refreshTrainingProgressInfoの確認", () => {
		describe("cancellingTrainingIdsAtomの確認", () => {
			test("表に含まれなくなったTrainingIDをキャンセル中TrainingIDリストから除くこと", async () => {
				getTrainingProgressListSpy
					// 1回目の応答
					.mockReturnValue(
						Promise.resolve({ total: 1, results: [originalTrainings[0]] }),
					);

				cancellingTrainingIdsAtomGetSpy.mockReturnValue([1, 2]);

				renderHook(() => useTrainingProgressInfo(), {
					wrapper,
				});

				// １回目データ取得後
				await act(async () => {
					vi.advanceTimersByTime(1000);
				});

				// 表に含まれなくなったIDをキャンセル中TrainingIDリストから除くこと
				// 表に含まれるIDは残すこと
				await waitFor(() => {
					expect(cancellingTrainingIdsAtomSetSpy).toBeCalledWith(
						expect.any(Function),
						expect.any(Function),
						[1],
					);
				});
			});
		});

		describe("getTrainingProgressListの確認", () => {
			test("getTrainingProgressList実行時のエラー処理の確認", async () => {
				getTrainingProgressListSpy.mockReturnValue(
					Promise.reject(new Error("fail")),
				);
				cancellingTrainingIdsAtomGetSpy.mockReturnValue([]);
				const { result } = renderHook(() => useTrainingProgressInfo(), {
					wrapper,
				});
				// １回目データ取得後
				await act(async () => {
					vi.advanceTimersByTime(1000);
				});
				// 取得結果が空であること
				expect(result.current.trainingProgressInfos).toStrictEqual([]);
			});
		});
	});

	describe("isQueuing 確認", () => {
		test("isQueuing", async () => {
			getTrainingProgressListSpy
				// 1回目の応答
				.mockReturnValue(
					Promise.resolve({ total: 1, results: [originalTrainings[0]] }),
				);
			cancellingTrainingIdsAtomGetSpy.mockReturnValue([1, 2]);

			const { result } = renderHook(() => useTrainingProgressInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(result.current.isQueuing("TestHDL")).toBeTruthy();
				expect(result.current.isQueuing("TestModel")).toBeFalsy();
			});
		});
	});
});
