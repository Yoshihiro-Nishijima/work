import { renderHook } from "@testing-library/react";
import { useSetAtom } from "jotai";
import { describe, expect, test } from "vitest";
import {
	mapNotificationSetterAtom,
	useMapNotification,
} from "~/features/integrated-viewer-map/hooks/useMapNotification";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

describe("mapNotificationSetterAtom", () => {
	test("メッセージを設定すると通知が開く", () => {
		const { result, rerender } = renderHook(
			() => {
				return {
					setter: useSetAtom(mapNotificationSetterAtom),
					...useMapNotification(),
				};
			},
			{ wrapper },
		);
		// 初期状態: 通知は閉じている
		expect(result.current.notification.isOpen).toBe(false);
		expect(result.current.notification.message).toBe("");

		// メッセージを設定
		result.current.setter("エラーメッセージ");
		rerender();

		// 通知が開いてメッセージが設定される
		expect(result.current.notification.isOpen).toBe(true);
		expect(result.current.notification.message).toBe("エラーメッセージ");
	});

	test("空文字列を設定しても通知は開かない", () => {
		const { result, rerender } = renderHook(
			() => {
				return {
					setter: useSetAtom(mapNotificationSetterAtom),
					...useMapNotification(),
				};
			},
			{ wrapper },
		);

		// 空文字列を設定
		result.current.setter("");
		rerender();

		// 通知は開かない
		expect(result.current.notification.isOpen).toBe(false);
		expect(result.current.notification.message).toBe("");
	});

	test("複数回メッセージを設定した場合、最初のメッセージのみ有効", () => {
		const { result, rerender } = renderHook(
			() => {
				return {
					setter: useSetAtom(mapNotificationSetterAtom),
					...useMapNotification(),
				};
			},
			{ wrapper },
		);

		// 最初のメッセージを設定
		result.current.setter("最初のエラー");
		rerender();
		expect(result.current.notification.message).toBe("最初のエラー");

		// 2回目のメッセージは無視される（既に設定済みのため）
		result.current.setter("2番目のエラー");
		rerender();
		expect(result.current.notification.message).toBe("最初のエラー");
	});
});

describe("useMapNotification", () => {
	test("初期状態では通知が閉じている", () => {
		const { result } = renderHook(() => useMapNotification(), { wrapper });

		expect(result.current.notification.isOpen).toBe(false);
		expect(result.current.notification.message).toBe("");
	});

	test("resetNotification を呼ぶと通知がリセットされる", () => {
		const { result, rerender } = renderHook(
			() => {
				return {
					setter: useSetAtom(mapNotificationSetterAtom),
					...useMapNotification(),
				};
			},
			{ wrapper },
		);

		// メッセージを設定
		result.current.setter("テストエラー");
		rerender();
		expect(result.current.notification.isOpen).toBe(true);
		expect(result.current.notification.message).toBe("テストエラー");

		// リセット
		result.current.resetNotification();
		rerender();
		expect(result.current.notification.isOpen).toBe(false);
		expect(result.current.notification.message).toBe("");
	});

	test("リセット後に再度メッセージを設定できる", () => {
		const { result, rerender } = renderHook(
			() => {
				return {
					setter: useSetAtom(mapNotificationSetterAtom),
					...useMapNotification(),
				};
			},
			{ wrapper },
		);

		// 最初のメッセージ
		result.current.setter("エラー1");
		rerender();
		expect(result.current.notification.message).toBe("エラー1");

		// リセット
		result.current.resetNotification();
		rerender();
		expect(result.current.notification.isOpen).toBe(false);

		// 再度メッセージを設定
		result.current.setter("エラー2");
		rerender();
		expect(result.current.notification.isOpen).toBe(true);
		expect(result.current.notification.message).toBe("エラー2");
	});
});
