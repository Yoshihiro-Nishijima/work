import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as adcModelModule from "~/features/recipe/components/adc/ADCModel";
import * as uploadClassesModule from "~/features/recipe/components/adc/UploadClasses";
import * as adcHooks from "~/features/recipe/hooks/useADCParam";
import { ADCParam } from "~/features/recipe/layouts/ADCParam";

// -------------------------------------------------------------
// コンポーネントとフックのモック
// -------------------------------------------------------------
const useADCEnabledValueSpy = vi.spyOn(adcHooks, "useADCEnabledValue");

const adcModelSpy = vi.spyOn(adcModelModule, "ADCModel");
adcModelSpy.mockReturnValue(<div>ADCModel</div>);

const uploadClassesSpy = vi.spyOn(uploadClassesModule, "UploadClasses");
uploadClassesSpy.mockReturnValue(<div>UploadClasses</div>);

describe("ADCParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useADCEnabledValueSpy.mockReset();
	});

	test("isModelReadonly=false かつ ADCEnabled=false の場合、ADCModelとUploadClassesが正しく描画されること", () => {
		// Arrange: ADCEnabledをfalseに設定
		useADCEnabledValueSpy.mockReturnValue(false);

		// Act: コンポーネントを描画
		render(<ADCParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(adcModelSpy).toHaveBeenCalledTimes(1);
		expect(uploadClassesSpy).toHaveBeenCalledTimes(1);

		// Assert: ADCModelに正しいプロパティが渡されること
		expect(adcModelSpy).toHaveBeenCalledWith(
			{
				checked: false,
				isReadonly: false,
			},
			{},
		);

		// Assert: UploadClassesに正しいプロパティが渡されること
		expect(uploadClassesSpy).toHaveBeenCalledWith(
			{
				disabled: true,
				hidden: false,
			},
			{},
		);
	});

	test("isModelReadonly=true かつ ADCEnabled=false の場合、ADCModelとUploadClassesが正しく描画されること", () => {
		// Arrange: ADCEnabledをfalse、isModelReadonlyをtrueに設定
		useADCEnabledValueSpy.mockReturnValue(false);

		// Act: コンポーネントを描画
		render(<ADCParam isModelReadonly />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(adcModelSpy).toHaveBeenCalledTimes(1);
		expect(uploadClassesSpy).toHaveBeenCalledTimes(1);

		// Assert: ADCModelに正しいプロパティが渡されること
		expect(adcModelSpy).toHaveBeenCalledWith(
			{
				checked: false,
				isReadonly: true,
			},
			{},
		);

		// Assert: UploadClassesに正しいプロパティが渡されること
		expect(uploadClassesSpy).toHaveBeenCalledWith(
			{
				disabled: true,
				hidden: true,
			},
			{},
		);
	});

	test("isModelReadonly=false かつ ADCEnabled=true の場合、ADCModelとUploadClassesが正しく描画されること", () => {
		// Arrange: ADCEnabledをtrueに設定
		useADCEnabledValueSpy.mockReturnValue(true);

		// Act: コンポーネントを描画
		render(<ADCParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(adcModelSpy).toHaveBeenCalledTimes(1);
		expect(uploadClassesSpy).toHaveBeenCalledTimes(1);

		// Assert: ADCModelに正しいプロパティが渡されること
		expect(adcModelSpy).toHaveBeenCalledWith(
			{
				checked: true,
				isReadonly: false,
			},
			{},
		);

		// Assert: UploadClassesに正しいプロパティが渡されること
		expect(uploadClassesSpy).toHaveBeenCalledWith(
			{
				disabled: false,
				hidden: false,
			},
			{},
		);
	});

	test("isModelReadonly=true かつ ADCEnabled=true の場合、ADCModelとUploadClassesが正しく描画されること", () => {
		// Arrange: ADCEnabledをtrue、isModelReadonlyをtrueに設定
		useADCEnabledValueSpy.mockReturnValue(true);

		// Act: コンポーネントを描画
		render(<ADCParam isModelReadonly />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(adcModelSpy).toHaveBeenCalledTimes(1);
		expect(uploadClassesSpy).toHaveBeenCalledTimes(1);

		// Assert: ADCModelに正しいプロパティが渡されること
		expect(adcModelSpy).toHaveBeenCalledWith(
			{
				checked: true,
				isReadonly: true,
			},
			{},
		);

		// Assert: UploadClassesに正しいプロパティが渡されること
		expect(uploadClassesSpy).toHaveBeenCalledWith(
			{
				disabled: false,
				hidden: true,
			},
			{},
		);
	});

	test("useADCEnabledValueが呼ばれることを検証", () => {
		// Arrange: セットアップ
		useADCEnabledValueSpy.mockReturnValue(false);

		// Act: コンポーネントを描画
		render(<ADCParam />);

		// Assert: useADCEnabledValueが呼ばれることを検証
		expect(useADCEnabledValueSpy).toHaveBeenCalledTimes(1);
	});

	test("isModelReadonlyがundefinedの場合、falseとして扱われること", () => {
		// Arrange: ADCEnabledをfalseに設定
		useADCEnabledValueSpy.mockReturnValue(false);

		// Act: isModelReadonlyを指定せずに描画
		render(<ADCParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(adcModelSpy).toHaveBeenCalledTimes(1);
		expect(uploadClassesSpy).toHaveBeenCalledTimes(1);

		// Assert: isModelReadonlyがfalseとして扱われることを検証
		expect(adcModelSpy).toHaveBeenCalledWith(
			{
				checked: false,
				isReadonly: false,
			},
			{},
		);

		expect(uploadClassesSpy).toHaveBeenCalledWith(
			{
				disabled: true,
				hidden: false,
			},
			{},
		);
	});
});
