import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse } from "msw";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getLoginedUser from "~/features/users/api/getLoginedUser";
import { useLoginedUser } from "~/features/users/hooks/useLoginedUser";
import type { LoginedUser } from "~/features/users/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";
const expectUser: LoginedUser = {
	loginId: "test1",
	roles: ["All"],
};

const getLoginedUserSpy = vi.spyOn(getLoginedUser, "getLoginedUser");

describe("useLoginedUser", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("正常系:認証済みでAPIから取得したユーザ情報がセットされること", async () => {
		getLoginedUserSpy.mockResolvedValue(expectUser);
		const { result } = renderHook(() => useLoginedUser(), { wrapper });
		// 初期値はundefined
		expect(result.current.loginedUser).toBeUndefined();
		// ユーザセット
		result.current.setLoginedUser();
		await waitFor(() => {
			expect(result.current.loginedUser).toStrictEqual(expectUser);
		});
	});

	test("異常系:未認証でAPIエラーとなりユーザ情報がセットされないこと", async () => {
		getLoginedUserSpy.mockRejectedValue(
			HttpResponse.json({ detail: "Unauthorized" }, { status: 401 }),
		);
		const { result } = renderHook(() => useLoginedUser(), { wrapper });
		// 初期値はundefined
		expect(result.current.loginedUser).toBeUndefined();
		// ユーザセット失敗
		result.current.setLoginedUser();
		await waitFor(() => {
			expect(result.current.loginedUser).toBeUndefined();
		});
	});
});
