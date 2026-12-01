import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as CustomComponents from "~/features/recipe/components/custom";
import { CustomParam } from "~/features/recipe/layouts/CustomParam";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const categorySelectSpy = vi.spyOn(CustomComponents, "CategorySelect");
categorySelectSpy.mockReturnValue(<div>CategorySelect</div>);

const toneSelectSpy = vi.spyOn(CustomComponents, "ToneSelect");
toneSelectSpy.mockReturnValue(<div>ToneSelect</div>);

const customLayerSettingSpy = vi.spyOn(CustomComponents, "CustomLayerSetting");
customLayerSettingSpy.mockReturnValue(<div>CustomLayerSetting</div>);

describe("CustomParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("isReadonly=false の場合、全てのコンポーネントのisReadonlyがfalseであること", () => {
		// Arrange: isReadonlyをfalseに設定

		// Act: コンポーネントを描画
		render(<CustomParam isReadonly={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(categorySelectSpy).toHaveBeenCalledTimes(1);
		expect(toneSelectSpy).toHaveBeenCalledTimes(1);
		expect(customLayerSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: CategorySelectに正しいプロパティが渡されることを検証
		expect(categorySelectSpy).toHaveBeenCalledWith({ isReadonly: false }, {});

		// Assert: ToneSelectに正しいプロパティが渡されることを検証
		expect(toneSelectSpy).toHaveBeenCalledWith({ isReadonly: false }, {});

		// Assert: CustomLayerSettingに正しいプロパティが渡されることを検証
		expect(customLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: false,
			},
			{},
		);
	});

	test("isReadonly=true の場合、全てのコンポーネントのisReadonlyがtrueであること", () => {
		// Arrange: isReadonlyをtrueに設定

		// Act: コンポーネントを描画
		render(<CustomParam isReadonly />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(categorySelectSpy).toHaveBeenCalledTimes(1);
		expect(toneSelectSpy).toHaveBeenCalledTimes(1);
		expect(customLayerSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: CategorySelectに正しいプロパティが渡されることを検証
		expect(categorySelectSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: ToneSelectに正しいプロパティが渡されることを検証
		expect(toneSelectSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: CustomLayerSettingに正しいプロパティが渡されることを検証
		expect(customLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);
	});

	test("isReadonlyがundefinedの場合、falseとして扱われること", () => {
		// Arrange: isReadonlyを指定せずにセットアップ

		// Act: コンポーネントを描画
		render(<CustomParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(categorySelectSpy).toHaveBeenCalledTimes(1);
		expect(toneSelectSpy).toHaveBeenCalledTimes(1);
		expect(customLayerSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: isReadonlyがfalseとして扱われることを検証
		expect(categorySelectSpy).toHaveBeenCalledWith({ isReadonly: false }, {});
		expect(toneSelectSpy).toHaveBeenCalledWith({ isReadonly: false }, {});
		expect(customLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: false,
			},
			{},
		);
	});
});
