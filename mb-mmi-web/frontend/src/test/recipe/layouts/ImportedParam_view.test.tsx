import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as designLayerDataGridModule from "~/features/recipe/components/imported/DesignLayerDataGrid";
import * as importedLayerSettingModule from "~/features/recipe/components/imported/ImportedLayerSeting";
import * as offsetXYModule from "~/features/recipe/components/imported/OffsetXY";
import { ImportedParam } from "~/features/recipe/layouts/ImportedParam";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const importedLayerSettingSpy = vi.spyOn(
	importedLayerSettingModule,
	"ImportedLayerSetting",
);
importedLayerSettingSpy.mockReturnValue(<div>ImportedLayerSetting</div>);

const offsetXYSpy = vi.spyOn(offsetXYModule, "OffsetXY");
offsetXYSpy.mockReturnValue(<div>OffsetXY</div>);

const designLayerDataGridSpy = vi.spyOn(
	designLayerDataGridModule,
	"DesignLayerDataGrid",
);
designLayerDataGridSpy.mockReturnValue(<div>DesignLayerDataGrid</div>);

describe("ImportedParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("props未指定の場合、ImportedLayerSettingとOffsetXYのisReadonlyがundefined、DesignLayerDataGridのisTestRunとdisabledがundefinedであること", () => {
		// Arrange: props未指定

		// Act: コンポーネントを描画
		render(<ImportedParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: undefined,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: undefined }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: undefined,
				disabled: undefined,
			},
			{},
		);
	});

	test("isTestRun=trueの場合、ImportedLayerSettingとOffsetXYのisReadonlyがtrue、DesignLayerDataGridのisTestRunがtrue/disabledがundefinedであること", () => {
		// Arrange: isTestRun=true

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: true,
				disabled: undefined,
			},
			{},
		);
	});

	test("isTestRun=falseの場合、ImportedLayerSettingとOffsetXYのisReadonlyがundefined、DesignLayerDataGridのisTestRunがfalse/disabledがundefinedであること", () => {
		// Arrange: isTestRun=false

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: undefined,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: undefined }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: false,
				disabled: undefined,
			},
			{},
		);
	});

	test("disabled=trueの場合、ImportedLayerSettingとOffsetXYのisReadonlyがtrue、DesignLayerDataGridのisTestRunがundefined/disabledがtrueであること", () => {
		// Arrange: disabled=true

		// Act: コンポーネントを描画
		render(<ImportedParam disabled />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: undefined,
				disabled: true,
			},
			{},
		);
	});

	test("disabled=falseの場合、ImportedLayerSettingとOffsetXYのisReadonlyがfalse、DesignLayerDataGridのisTestRunがundefined/disabledがfalseであること", () => {
		// Arrange: disabled=false

		// Act: コンポーネントを描画
		render(<ImportedParam disabled={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: false,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: false }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: undefined,
				disabled: false,
			},
			{},
		);
	});

	test("isTestRun=trueかつdisabled=trueの場合、ImportedLayerSettingとOffsetXYのisReadonlyがtrue、DesignLayerDataGridの両プロパティがtrueであること", () => {
		// Arrange: isTestRun=true, disabled=true

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun disabled />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: true,
				disabled: true,
			},
			{},
		);
	});

	test("isTestRun=trueかつdisabled=falseの場合、ImportedLayerSettingとOffsetXYのisReadonlyがtrue、DesignLayerDataGridのisTestRunがtrue/disabledがfalseであること", () => {
		// Arrange: isTestRun=true, disabled=false

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun disabled={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: true,
				disabled: false,
			},
			{},
		);
	});

	test("isTestRun=falseかつdisabled=trueの場合、ImportedLayerSettingとOffsetXYのisReadonlyがtrue、DesignLayerDataGridのisTestRunがfalse/disabledがtrueであること", () => {
		// Arrange: isTestRun=false, disabled=true

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun={false} disabled />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: true,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: false,
				disabled: true,
			},
			{},
		);
	});

	test("isTestRun=falseかつdisabled=falseの場合、ImportedLayerSettingとOffsetXYのisReadonlyがfalse、DesignLayerDataGridの両プロパティがfalseであること", () => {
		// Arrange: isTestRun=false, disabled=false

		// Act: コンポーネントを描画
		render(<ImportedParam isTestRun={false} disabled={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledTimes(1);
		expect(offsetXYSpy).toHaveBeenCalledTimes(1);
		expect(designLayerDataGridSpy).toHaveBeenCalledTimes(1);

		// Assert: ImportedLayerSettingに正しいプロパティが渡されることを検証
		expect(importedLayerSettingSpy).toHaveBeenCalledWith(
			{
				isReadonly: false,
			},
			{},
		);

		// Assert: OffsetXYに正しいプロパティが渡されることを検証
		expect(offsetXYSpy).toHaveBeenCalledWith({ isReadonly: false }, {});

		// Assert: DesignLayerDataGridに正しいプロパティが渡されることを検証
		expect(designLayerDataGridSpy).toHaveBeenCalledWith(
			{
				isTestRun: false,
				disabled: false,
			},
			{},
		);
	});
});
