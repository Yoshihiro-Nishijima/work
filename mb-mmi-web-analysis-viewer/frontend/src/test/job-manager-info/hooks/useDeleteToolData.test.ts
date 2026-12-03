import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// useDeleteToolData が依存する API をモック化
vi.mock("~/features/job-manager-info/api/getResults", () => ({
	getResults: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/postLockToolData", () => ({
	postLockToolData: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/deleteLockToolData", () => ({
	deleteLockToolData: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/postDeleteQueue", () => ({
	postDeleteQueue: vi.fn(),
}));

import * as deleteLockMod from "~/features/job-manager-info/api/deleteLockToolData";
import * as getResultsMod from "~/features/job-manager-info/api/getResults";
import * as deleteQueueMod from "~/features/job-manager-info/api/postDeleteQueue";
import * as postLockMod from "~/features/job-manager-info/api/postLockToolData";
import { useDeleteToolData } from "~/features/job-manager-info/hooks/useDeleteToolData";

describe("useDeleteToolData", () => {
	type MockFn = {
		mockResolvedValueOnce: (v: unknown) => void;
		mockRejectedValueOnce: (e: unknown) => void;
	} & ((...args: unknown[]) => unknown);

	const getResults = getResultsMod.getResults as unknown as MockFn;
	const postLock = postLockMod.postLockToolData as unknown as MockFn;
	const deleteLock = deleteLockMod.deleteLockToolData as unknown as MockFn;
	const postDelete = deleteQueueMod.postDeleteQueue as unknown as MockFn;

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	describe("getResultsByToolData", () => {
		test("ToolData空配列はResult空配列を返す", async () => {
			// Arrange
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData([]);

			// Assert
			expect(res).toEqual([]);
			expect(getResults).not.toHaveBeenCalled();
		});

		test("正常系: Result一覧を返す", async () => {
			// Arrange
			const mockResults = [
				{ name: "result1", toolData: "tool1", isLocked: 0 },
				{ name: "result2", toolData: "tool1", isLocked: 0 },
			];
			getResults.mockResolvedValueOnce({ results: mockResults, total: 2 });
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData(["tool1"]);

			// Assert
			expect(res).toEqual(mockResults);
			expect(getResults).toHaveBeenCalledWith(
				{
					start: 0,
					limit: 10000,
					filter: {
						items: [
							{ field: "toolData", operator: "isAnyOf", value: ["tool1"] },
						],
					},
					sort: [{ field: "executionData", direction: "asc" }],
				},
				expect.any(AbortSignal),
			);
		});

		test("ロック中のResultが含まれる場合、エラーメッセージを返す", async () => {
			// Arrange
			const mockResults = [
				{ name: "result1", toolData: "tool1", isLocked: 0 },
				{ name: "result2", toolData: "tool1", isLocked: 1 },
			];
			getResults.mockResolvedValueOnce({ results: mockResults, total: 2 });
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData(["tool1"]);

			// Assert
			expect(res).toBe(
				"Failed to append the Result data to Delete List. \r\n" +
					"Please confirm that the selected Result data is not locked.",
			);
		});

		test("AbortError: 空配列を返す", async () => {
			// Arrange
			getResults.mockRejectedValueOnce({ name: "AbortError" });
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData(["tool1"]);

			// Assert
			expect(res).toEqual([]);
		});

		test("HTTPError: エラーメッセージを返す", async () => {
			// Arrange
			const fakeResponse = new Response(
				JSON.stringify({ message: "API error" }),
				{ status: 500 },
			);
			const err = { response: fakeResponse };
			getResults.mockRejectedValueOnce(err);
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData(["tool1"]);

			// Assert
			expect(res).toBe("API error");
		});

		test("一般Error: デフォルトメッセージを返す", async () => {
			// Arrange
			getResults.mockRejectedValueOnce(new Error(""));
			const { getResultsByToolData } = useDeleteToolData();

			// Act
			const res = await getResultsByToolData(["tool1"]);

			// Assert
			expect(res).toBe("getResults fail.");
		});
	});

	describe("lockToolData", () => {
		test("空文字列は何もせず undefined を返す", async () => {
			// Arrange: フックを初期化
			const { lockToolData } = useDeleteToolData();

			// Act: 空文字列でロック試行
			const res = await lockToolData("");

			// Assert: API が呼ばれず undefined を返す
			expect(res).toBeUndefined();
			expect(postLock).not.toHaveBeenCalled();
		});

		test("正常系: ロック成功で undefined を返す", async () => {
			// Arrange: API が正常に完了する
			postLock.mockResolvedValueOnce(new Response("OK", { status: 200 }));
			const { lockToolData } = useDeleteToolData();

			// Act: ツールデータをロック
			const res = await lockToolData("tool_data_1");

			// Assert: undefined を返し、API が呼ばれる
			expect(res).toBeUndefined();
			expect(postLock).toHaveBeenCalledTimes(1);
			expect(postLock).toHaveBeenCalledWith(
				"tool_data_1",
				expect.any(AbortSignal),
			);
		});

		test("HTTPError: レスポンス本文のメッセージを返す", async () => {
			// Arrange: HTTP エラーレスポンス
			const fakeResponse = new Response(
				JSON.stringify({ message: "ロック失敗" }),
				{ status: 400 },
			);
			const err = { response: fakeResponse };
			postLock.mockRejectedValueOnce(err);
			const { lockToolData } = useDeleteToolData();

			// Act: ロック試行
			const res = await lockToolData("tool_data_1");

			// Assert: エラーメッセージが返る
			expect(res).toBe("ロック失敗");
		});

		test("AbortError: undefined を返す", async () => {
			// Arrange: キャンセルエラー
			postLock.mockRejectedValueOnce({ name: "AbortError" });
			const { lockToolData } = useDeleteToolData();

			// Act: ロック試行
			const res = await lockToolData("tool_data_1");

			// Assert: undefined を返す
			expect(res).toBeUndefined();
		});

		test("一般 Error: エラーメッセージを返す", async () => {
			// Arrange: 一般的なエラー
			postLock.mockRejectedValueOnce(new Error("network failure"));
			const { lockToolData } = useDeleteToolData();

			// Act: ロック試行
			const res = await lockToolData("tool_data_1");

			// Assert: エラーメッセージが返る
			expect(res).toBe("network failure");
		});
	});

	describe("unlockToolData", () => {
		test("空文字列は何もせず undefined を返す", async () => {
			// Arrange: フックを初期化
			const { unlockToolData } = useDeleteToolData();

			// Act: 空文字列でアンロック試行
			const res = await unlockToolData("");

			// Assert: API が呼ばれず undefined を返す
			expect(res).toBeUndefined();
			expect(deleteLock).not.toHaveBeenCalled();
		});

		test("正常系: アンロック成功で undefined を返す", async () => {
			// Arrange: API が正常に完了する
			deleteLock.mockResolvedValueOnce(new Response("OK", { status: 200 }));
			const { unlockToolData } = useDeleteToolData();

			// Act: ツールデータをアンロック
			const res = await unlockToolData("tool_data_1");

			// Assert: undefined を返し、API が呼ばれる
			expect(res).toBeUndefined();
			expect(deleteLock).toHaveBeenCalledTimes(1);
			expect(deleteLock).toHaveBeenCalledWith(
				"tool_data_1",
				expect.any(AbortSignal),
			);
		});

		test("HTTPError: レスポンス本文のメッセージを返す", async () => {
			// Arrange: HTTP エラーレスポンス
			const fakeResponse = new Response(
				JSON.stringify({ error: "アンロック失敗" }),
				{ status: 500 },
			);
			const err = { response: fakeResponse };
			deleteLock.mockRejectedValueOnce(err);
			const { unlockToolData } = useDeleteToolData();

			// Act: アンロック試行
			const res = await unlockToolData("tool_data_1");

			// Assert: エラーメッセージが返る
			expect(res).toBe("アンロック失敗");
		});

		test("AbortError: undefined を返す", async () => {
			// Arrange: キャンセルエラー
			deleteLock.mockRejectedValueOnce({ name: "AbortError" });
			const { unlockToolData } = useDeleteToolData();

			// Act: アンロック試行
			const res = await unlockToolData("tool_data_1");

			// Assert: undefined を返す
			expect(res).toBeUndefined();
		});

		test("一般 Error: エラーメッセージを返す", async () => {
			// Arrange: 一般的なエラー
			deleteLock.mockRejectedValueOnce(new Error("network failure"));
			const { unlockToolData } = useDeleteToolData();

			// Act: アンロック試行
			const res = await unlockToolData("tool_data_1");

			// Assert: エラーメッセージが返る
			expect(res).toBe("network failure");
		});
	});

	describe("deleteToolData", () => {
		test("空配列は何もせず undefined を返す", async () => {
			// Arrange: フックを初期化
			const { deleteToolData } = useDeleteToolData();

			// Act: 空配列で削除試行
			const res = await deleteToolData([]);

			// Assert: API が呼ばれず undefined を返す
			expect(res).toBeUndefined();
			expect(postDelete).not.toHaveBeenCalled();
		});

		test("正常系: 削除成功で undefined を返す", async () => {
			// Arrange: API が正常に完了する
			postDelete.mockResolvedValueOnce({ ok: true });
			const { deleteToolData } = useDeleteToolData();

			// Act: ツールデータを削除
			const res = await deleteToolData(["tool_data_1", "tool_data_2"]);

			// Assert: undefined を返し、API が呼ばれる
			expect(res).toBeUndefined();
			expect(postDelete).toHaveBeenCalledTimes(1);
			expect(postDelete).toHaveBeenCalledWith(
				{ toolDatas: ["tool_data_1", "tool_data_2"] },
				expect.any(AbortSignal),
			);
		});

		test("HTTPError: レスポンス本文のメッセージを返す", async () => {
			// Arrange: HTTP エラーレスポンス (テキスト形式)
			const fakeResponse = new Response("削除キューエラー", { status: 400 });
			const err = { response: fakeResponse };
			postDelete.mockRejectedValueOnce(err);
			const { deleteToolData } = useDeleteToolData();

			// Act: 削除試行
			const res = await deleteToolData(["tool_data_1"]);

			// Assert: エラーメッセージが返る
			expect(res).toBe("削除キューエラー");
		});

		test("AbortError: undefined を返す", async () => {
			// Arrange: キャンセルエラー
			postDelete.mockRejectedValueOnce({ name: "AbortError" });
			const { deleteToolData } = useDeleteToolData();

			// Act: 削除試行
			const res = await deleteToolData(["tool_data_1"]);

			// Assert: undefined を返す
			expect(res).toBeUndefined();
		});

		test("一般 Error: エラーメッセージを返す", async () => {
			// Arrange: 一般的なエラー
			postDelete.mockRejectedValueOnce(new Error("unexpected error"));
			const { deleteToolData } = useDeleteToolData();

			// Act: 削除試行
			const res = await deleteToolData(["tool_data_1"]);

			// Assert: エラーメッセージが返る
			expect(res).toBe("unexpected error");
		});
	});
});
