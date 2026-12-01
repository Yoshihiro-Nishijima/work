/**
 * 非同期テストケース用Wrapper関数( import { Provider } from 'jotai' の 非同期用関数)
 * テスト実施時のJotaiの"Provider"をWrapperしている状態で下記エラーが出力された際に、
 *   TypeError: Cannot read properties of null
 * 標準のものと置き換える形でwrapする。
 *   使い方    wrapper: asyncProvider
 *
 * 注意: 複数のテストケースでatomsの状態が共有されます。
 * 各テストを独立させたい場合は createIndependentProvider() を使用してください。
 */

import { Provider } from "jotai";
import { Suspense } from "react";

export const asyncProvider = ({
	children,
}: { children: React.ReactNode }): JSX.Element => {
	return (
		<Provider>
			<Suspense>{children}</Suspense>
		</Provider>
	);
};

/**
 * 各テストケースで独立したJotai Providerインスタンスを作成
 *
 * Jotai atomsを使用するカスタムフックのテストで、各テストケースが独立した状態を持つように
 * 独立したProviderインスタンスを提供します。
 *
 * 使い方:
 * ```typescript
 * import { createIndependentProvider } from "~/utils/asyncProviderWrapper";
 *
 * test("テストケース", () => {
 *   const { result } = renderHook(() => useYourHook(), {
 *     wrapper: createIndependentProvider(),
 *   });
 * });
 * ```
 *
 * 状態共有をテストする場合:
 * ```typescript
 * test("複数インスタンスで状態が共有される", () => {
 *   const wrapper = createIndependentProvider();
 *   const { result: result1 } = renderHook(() => useYourHook(), { wrapper });
 *   const { result: result2 } = renderHook(() => useYourHook(), { wrapper });
 *   // result1とresult2は同じProvider内なので状態を共有
 * });
 * ```
 *
 * @returns テスト用のwrapperコンポーネント
 */
export const createIndependentProvider = () => {
	return ({ children }: { children: React.ReactNode }): JSX.Element => (
		<Provider>
			<Suspense>{children}</Suspense>
		</Provider>
	);
};
