import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as postCancelTraining from "~/features/progress-monitor/api/postCancelTraining";
import {
	cancellingTrainingIdsAtom,
	useCancelTrainingProgressInfo,
} from "~/features/progress-monitor/hooks/useCancelTrainingProgressInfo";
import type { CancelTrainingResponse } from "~/features/progress-monitor/types";

describe("useCancelTrainingProgressInfo", () => {
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	const postCancelTrainingSpy = vi.spyOn(
		postCancelTraining,
		"postCancelTraining",
	);

	const cancellingTrainingIdsAtomGetSpy = vi.spyOn(
		cancellingTrainingIdsAtom,
		"read",
	);

	const cancellingTrainingIdsAtomSetSpy = vi.spyOn(
		cancellingTrainingIdsAtom,
		"write",
	);

	const responseData: CancelTrainingResponse = {
		status: "OK",
		details: "Success",
	};

	describe("stateの確認", () => {
		test("stateの初期値の確認", async () => {
			const { result } = renderHook(
				() => {
					return useCancelTrainingProgressInfo();
				},
				{
					wrapper,
				},
			);
			// 初期値の確認
			expect(result.current.cancellingTrainingIds).toEqual([]);
		});

		test("stateのset時の確認", async () => {
			postCancelTrainingSpy.mockResolvedValue(responseData);
			cancellingTrainingIdsAtomGetSpy.mockReturnValue([1]);
			const { result } = renderHook(
				() => {
					return useCancelTrainingProgressInfo();
				},
				{
					wrapper,
				},
			);
			// set値の確認
			expect(result.current.cancellingTrainingIds).toEqual([1]);
		});
	});

	describe("doCancelの確認", () => {
		test("selectedTrainingIdが指定された場合、APIが実行されること", async () => {
			const selectedTrainingId = 99;
			cancellingTrainingIdsAtomGetSpy.mockReturnValueOnce([1]);
			const { result } = renderHook(() => useCancelTrainingProgressInfo(), {
				wrapper,
			});
			postCancelTrainingSpy.mockResolvedValue(responseData);
			result.current.doCancel(selectedTrainingId);
			// doCancelが実行されること
			expect(postCancelTrainingSpy).toBeCalled();
			// 引数が想定通り渡ったことの確認
			expect(postCancelTrainingSpy).toBeCalledWith(
				{ id: selectedTrainingId },
				new AbortController().signal,
			);
			// キャンセル中IDとして追加されること
			await waitFor(() => {
				expect(cancellingTrainingIdsAtomSetSpy).toBeCalledWith(
					expect.any(Function),
					expect.any(Function),
					[1, 99],
				);
			});
		});

		test("APIが実行され、postCancelJob実行時のエラー処理の確認", async () => {
			const selectedTrainingId = 99;
			cancellingTrainingIdsAtomGetSpy.mockReturnValueOnce([1]);
			const { result } = renderHook(
				() => {
					return useCancelTrainingProgressInfo();
				},
				{
					wrapper,
				},
			);
			postCancelTrainingSpy.mockReturnValue(Promise.reject(new Error("fail")));
			result.current.doCancel(selectedTrainingId);
			expect(postCancelTrainingSpy).toBeCalled();

			// キャンセル中IDとして追加されていないこと
			expect(cancellingTrainingIdsAtomSetSpy).not.toBeCalled();
		});
	});
});
