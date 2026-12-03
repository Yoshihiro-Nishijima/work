import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// mock the underlying API modules used by the hook
vi.mock("~/features/job-manager-info/api/postLockResult", () => ({
	postLockResult: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/deleteLockResult", () => ({
	deleteLockResult: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/postLastResultToolData", () => ({
	postLastResultToolData: vi.fn(),
}));
vi.mock("~/features/job-manager-info/api/postDeleteQueue", () => ({
	postDeleteQueue: vi.fn(),
}));

import * as deleteLockMod from "~/features/job-manager-info/api/deleteLockResult";
import * as deleteQueueMod from "~/features/job-manager-info/api/postDeleteQueue";
import * as lastToolMod from "~/features/job-manager-info/api/postLastResultToolData";
import * as postLockMod from "~/features/job-manager-info/api/postLockResult";
import { useDeleteResult } from "~/features/job-manager-info/hooks/useDeleteResult";

describe("useDeleteResult", () => {
	type MockFn = {
		mockResolvedValueOnce: (v: unknown) => void;
		mockRejectedValueOnce: (e: unknown) => void;
	} & ((...args: unknown[]) => unknown);

	const postLock = postLockMod.postLockResult as unknown as MockFn;
	const deleteLock = deleteLockMod.deleteLockResult as unknown as MockFn;
	const postLast = lastToolMod.postLastResultToolData as unknown as MockFn;
	const postDelete = deleteQueueMod.postDeleteQueue as unknown as MockFn;

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	test("lockResults 空文字列は何もしない", async () => {
		const { lockResult: lockResults } = useDeleteResult();
		const res = await lockResults("");
		expect(res).toBeUndefined();
		expect(postLock).not.toHaveBeenCalled();
	});

	test("lockResults 正常系 returns undefined", async () => {
		postLock.mockResolvedValueOnce({ ok: true });
		const { lockResult: lockResults } = useDeleteResult();
		const res = await lockResults("a");
		expect(res).toBeUndefined();
		expect(postLock).toHaveBeenCalled();
	});

	test("lockResults HTTPError のメッセージ抽出を返す", async () => {
		const fakeResponse = new Response(
			JSON.stringify({ message: "lock failed" }),
			{ status: 400 },
		);
		const err = { response: fakeResponse };
		postLock.mockRejectedValueOnce(err);
		const { lockResult: lockResults } = useDeleteResult();
		const res = await lockResults("a");
		expect(res).toBe("lock failed");
	});

	test("lockResults AbortError はundefinedを返す", async () => {
		postLock.mockRejectedValueOnce({ name: "AbortError" });
		const { lockResult: lockResults } = useDeleteResult();
		const res = await lockResults("a");
		expect(res).toBeUndefined();
	});

	test("unlockResults 空文字列は何もしない", async () => {
		const { unlockResult: unlockResults } = useDeleteResult();
		const res = await unlockResults("");
		expect(res).toBeUndefined();
		expect(deleteLock).not.toHaveBeenCalled();
	});

	test("unlockResults 正常系 returns undefined", async () => {
		deleteLock.mockResolvedValueOnce({ ok: true });
		const { unlockResult: unlockResults } = useDeleteResult();
		const res = await unlockResults("a");
		expect(res).toBeUndefined();
		expect(deleteLock).toHaveBeenCalled();
	});

	test("checkLastResults 空配列は undefined を返す", async () => {
		const { checkLastResults } = useDeleteResult();
		const res = await checkLastResults([]);
		expect(res).toBeUndefined();
		expect(postLast).not.toHaveBeenCalled();
	});

	test("checkLastResults 正常系 ToolData 配列を返す", async () => {
		postLast.mockResolvedValueOnce(["TD1", "TD2"]);
		const { checkLastResults } = useDeleteResult();
		const res = await checkLastResults(["a"]);
		expect(res).toEqual(["TD1", "TD2"]);
	});

	test("checkLastResults エラーはメッセージ文字列を返す", async () => {
		const fakeResponse = new Response(JSON.stringify({ error: "problem" }), {
			status: 500,
		});
		postLast.mockRejectedValueOnce({ response: fakeResponse });
		const { checkLastResults } = useDeleteResult();
		const res = await checkLastResults(["a"]);
		expect(res).toBe("problem");
	});

	test("deleteResults 空配列は何もしない", async () => {
		const { deleteResults } = useDeleteResult();
		const res = await deleteResults([]);
		expect(res).toBeUndefined();
		expect(postDelete).not.toHaveBeenCalled();
	});

	test("deleteResults 正常系 returns undefined", async () => {
		// Arrange
		postDelete.mockResolvedValueOnce({ ok: true });
		const { deleteResults } = useDeleteResult();

		// Act
		const res = await deleteResults(["a"]);

		// Assert
		expect(res).toBeUndefined();
		expect(postDelete).toHaveBeenCalledWith(
			{ resultNames: ["a"] },
			expect.any(AbortSignal),
		);
	});

	test("deleteResults エラーはメッセージ文字列を返す", async () => {
		// Arrange
		const fakeResponse = new Response("plain error text", { status: 400 });
		postDelete.mockRejectedValueOnce({ response: fakeResponse });
		const { deleteResults } = useDeleteResult();

		// Act
		const res = await deleteResults(["a"]);

		// Assert
		expect(res).toBe("plain error text");
		expect(postDelete).toHaveBeenCalledWith(
			{ resultNames: ["a"] },
			expect.any(AbortSignal),
		);
	});
});
