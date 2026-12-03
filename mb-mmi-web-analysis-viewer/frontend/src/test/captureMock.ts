/**
 * 共通モックキャプチャユーティリティ
 *
 * 目的:
 *  - vi.mock のボイラープレート削減
 *  - コンポーネントに渡された props の捕捉
 *  - テスト毎に容易にリセット
 *  - 型安全 (ジェネリック) + シンプルな API
 *  - テストファイル間のモック競合を防止（名前空間機能）
 *
 * 使用例:
 *  // 0. 名前空間定義(ユニークである必要があるので、テストファイル名が適当)
 *  const namespace = ""MyComponent.test"";
 *  // 1. vi.mock 内でモックを定義・登録（テストファイルの先頭）
 *  vi.mock("@mui/material/Box", () => {
 *    const handle = defineComponentCapture("Box", {
 *      testId: "box-mock",
 *      renderLabel: () => "BOX",
 *      namespace: "MyComponent.test", // テストファイル固有の名前空間. 変数指定不可.
 *    });
 *    registerToGlobalRegistry(handle);
 *    return { default: handle.comp };
 *  });
 *
 *  // 2. テスト前にキャプチャ結果をリセット(afterEachでも可)
 *  beforeEach(() => {
 *    resetGlobalCaptureRegistry(namespace);
 *  });
 *  // 3. テスト後にモック定義をクリア
 * 	afterAll(() => {
 * 		clearGlobalCaptureRegistry(namespace);
 * 	});
 *
 *  // 4. テスト内でキャプチャした props を検証
 *  test("Box に正しい props が渡される", () => {
 *    render(<MyComponent />);
 *    const box = getFromGlobalRegistry("Box", namespace);
 *    expect(box?.getCaptured()).toHaveLength(1);
 *    expect(box?.getLast()).toMatchObject({ sx: { mx: 3 } });
 *  });
 */

import React from "react"; // createElement 使用のため

export interface MockCaptureOptions<TProps extends object> {
	/** data-testid に設定する値 (未指定なら `${exportName}-mock`) */
	testId?: string;
	/** モック要素内に表示する内容 (未指定なら exportName をそのまま表示) */
	renderLabel?: (props: TProps) => React.ReactNode;
	/** 呼び出し回数が 0 のとき自動で warn するか */
	warnIfNeverCalled?: boolean;
	/** StrictMode 等で 2 回以上呼び出された時に warn するしきい値 */
	warnIfOverCalls?: number;
}

export interface MockCaptureHandle<TProps extends object> {
	getCaptured: () => TProps[];
	getLast: () => TProps | undefined;
	resetCaptured: () => void;
}

/** 文字列を簡易 kebab 化 (testId 自動生成用) */
function toKebabCase(value: string): string {
	return value
		.replace(/([a-z])([A-Z])/g, "$1-$2")
		.replace(/\s+/g, "-")
		.toLowerCase();
}

export interface DefinedComponentCapture<TProps extends object>
	extends MockCaptureHandle<TProps> {
	comp: (props: TProps) => React.ReactElement;
	readonly testId?: string;
	readonly exportName?: string;
	readonly namespace?: string;
	readonly fullKey: string;
}

export function defineComponentCapture<TProps extends object>(
	exportName: string,
	options: Omit<
		MockCaptureOptions<TProps>,
		"warnIfNeverCalled" | "warnIfOverCalls"
	> & { namespace?: string } = {},
): DefinedComponentCapture<TProps> {
	const captured: TProps[] = [];
	const {
		testId = `${toKebabCase(exportName)}-mock`,
		renderLabel,
		namespace,
	} = options;
	const fullKey = namespace ? `${namespace}:${exportName}` : exportName;
	const comp = (props: TProps) => {
		captured.push(props);
		return React.createElement(
			"div",
			{ "data-testid": testId },
			renderLabel ? renderLabel(props) : exportName,
		);
	};
	return {
		comp,
		getCaptured: () => captured,
		getLast: () => captured[captured.length - 1],
		resetCaptured: () => {
			captured.length = 0;
		},
		testId,
		exportName,
		namespace,
		fullKey,
	};
}

// グローバルレジストリ (hoist-safe): factory 内のみで handle を生成し外側で参照不要にする
function getGlobalCaptureRegistry() {
	const g = globalThis as unknown as {
		__captureRegistry?: Map<string, DefinedComponentCapture<object>>;
	};
	if (!g.__captureRegistry) {
		g.__captureRegistry = new Map();
	}
	return g.__captureRegistry;
}

// グローバルレジストリのクリーンアップ
// namespace指定時: その名前空間のモックのみ削除
// namespace未指定時: 全てのモックを削除
export function clearGlobalCaptureRegistry(namespace?: string) {
	const registry = getGlobalCaptureRegistry();
	if (namespace) {
		// 指定された名前空間のキーのみ削除
		const keysToDelete: string[] = [];
		for (const [key, handle] of registry.entries()) {
			if (handle.namespace === namespace) {
				handle.resetCaptured();
				keysToDelete.push(key);
			}
		}
		for (const key of keysToDelete) {
			registry.delete(key);
		}
	} else {
		// 全て削除
		for (const handle of registry.values()) {
			handle.resetCaptured();
		}
		registry.clear();
	}
}

// グローバルレジストリのキャプチャデータのみをリセット（モック自体は残す）
// namespace指定時: その名前空間のキャプチャのみリセット
// namespace未指定時: 全てのキャプチャをリセット
export function resetGlobalCaptureRegistry(namespace?: string) {
	const registry = getGlobalCaptureRegistry();
	if (namespace) {
		// 指定された名前空間のキャプチャのみリセット
		for (const handle of registry.values()) {
			if (handle.namespace === namespace) {
				handle.resetCaptured();
			}
		}
	} else {
		// 全てリセット
		for (const handle of registry.values()) {
			handle.resetCaptured();
		}
	}
}

// グローバルレジストリにハンドルを登録するヘルパー関数
export function registerToGlobalRegistry<TProps extends object>(
	handle: DefinedComponentCapture<TProps>,
): void {
	getGlobalCaptureRegistry().set(
		handle.fullKey,
		handle as unknown as DefinedComponentCapture<object>,
	);
}

// グローバルレジストリから名前空間付きで取得するヘルパー関数
export function getFromGlobalRegistry(
	exportName: string,
	namespace?: string,
): DefinedComponentCapture<object> | undefined {
	const key = namespace ? `${namespace}:${exportName}` : exportName;
	return getGlobalCaptureRegistry().get(key);
}
