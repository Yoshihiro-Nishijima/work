import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ADCModel } from "~/features/recipe/components/adc/ADCModel";

import * as hooks from "~/features/recipe/hooks";

const setAdcEnabled = vi.fn();
const setAdcModel = vi.fn();

const testModels: string[] = ["test1", "test2", "test3"];
const useADCModelsSpy = vi.spyOn(hooks, "useADCModels");
const useADCModelSpy = vi.spyOn(hooks, "useADCModel");
const useSetADCEnabledSpy = vi.spyOn(hooks, "useSetADCEnabled");
useSetADCEnabledSpy.mockReturnValue(setAdcEnabled);

describe("ADCModel Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	// isReadonly=false 管理画面のInspectionタブ(adc=true時にModel選択可能)
	test("管理画面 Inspectionタブでの描画確認(isReadonly=false adc=false adcModel=''のとき)", () => {
		useADCModelSpy.mockReturnValue(["", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});
		render(<ADCModel checked={false} isReadonly={false} />);

		expect(screen.queryByDisplayValue("")).not.toBeNull();

		// adc switch off→on
		const checkboxAdc = screen.getByRole("checkbox", { name: "ADC" });
		expect(checkboxAdc).not.toBeNull();
		expect(checkboxAdc?.getAttribute("checked")).toBeNull();
		fireEvent.click(checkboxAdc);
		expect(setAdcEnabled).toBeCalledWith(true);
	});

	test("管理画面 Inspectionタブでの描画確認(isReadonly=false adc=true adcModel='test1'のとき)", () => {
		useADCModelSpy.mockReturnValue(["test1", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});
		render(<ADCModel checked={true} isReadonly={false} />);

		expect(screen.queryByDisplayValue("test1")).not.toBeNull();

		// adc switch on→off
		const checkboxAdc = screen.getByRole("checkbox", { name: "ADC" });
		expect(checkboxAdc).not.toBeNull();
		expect(checkboxAdc?.getAttribute("checked")).not.toBeNull();
		fireEvent.click(checkboxAdc);
		expect(setAdcEnabled).toBeCalledWith(false);
	});

	test("モデル選択で setModel が呼ばれる", async () => {
		useADCModelSpy.mockReturnValue(["", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});

		render(<ADCModel checked={true} isReadonly={false} />);

		// Autocomplete (combobox) を開いて選択肢をクリックする
		const combobox = screen.getByRole("combobox");
		fireEvent.mouseDown(combobox);
		const option = await screen.findByText("test2");
		fireEvent.click(option);

		expect(setAdcModel).toBeCalledWith("test2");
	});

	test("アクセシビリティ: ADC ラベルがチェックボックスに関連付けられている", () => {
		useADCModelSpy.mockReturnValue(["", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});

		render(<ADCModel checked={false} isReadonly={false} />);

		const checkboxAdc = screen.getByRole("checkbox", { name: "ADC" });
		expect(checkboxAdc).not.toBeNull();
		expect(screen.getByText("ADC")).not.toBeNull();
	});

	test("ComboBox データ0件確認", async () => {
		useADCModelSpy.mockReturnValue(["", setAdcModel]);
		const models: string[] = [];
		useADCModelsSpy.mockReturnValue({
			adcModels: models,
			fetchAdcModels: vi.fn(),
		});
		render(<ADCModel checked={false} isReadonly={false} />);

		expect(screen.queryByDisplayValue("")).not.toBeNull();
	});

	test("ComboBox データ1件確認", async () => {
		useADCModelSpy.mockReturnValue(["test1", setAdcModel]);
		const models: string[] = ["test1"];
		useADCModelsSpy.mockReturnValue({
			adcModels: models,
			fetchAdcModels: vi.fn(),
		});

		render(<ADCModel checked={false} isReadonly={false} />);
		expect(screen.queryByDisplayValue("test1")).not.toBeNull();
	});

	test("ComboBox データ2件確認", async () => {
		useADCModelSpy.mockReturnValue(["test2", setAdcModel]);
		const models: string[] = ["test1", "test2"];
		useADCModelsSpy.mockReturnValue({
			adcModels: models,
			fetchAdcModels: vi.fn(),
		});

		// render
		render(<ADCModel checked={false} isReadonly={false} />);
		expect(screen.queryByDisplayValue("test2")).not.toBeNull();
	});

	// isReadonly=true TestRun画面のInspectionタブ(adcの値にかかわらずModel選択不可能)
	test("TestRun画面 Inspectionタブでの描画確認(isReadonly=true adc=false adcModel=''のとき)", () => {
		useADCModelSpy.mockReturnValue(["", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});

		render(<ADCModel checked={false} isReadonly={true} />);
		expect(screen.queryByDisplayValue("")).not.toBeNull();

		// adc switch off→on
		const checkboxAdc = screen.getByRole("checkbox", { name: "ADC" });
		expect(checkboxAdc).not.toBeNull();
		expect(checkboxAdc?.getAttribute("checked")).toBeNull();
		fireEvent.click(checkboxAdc);
		expect(setAdcEnabled).toBeCalledWith(true);
	});

	test("TestRun画面 Inspectionタブでの描画確認(isReadonly=true adc=true adcModel='test1'のとき)", () => {
		useADCModelSpy.mockReturnValue(["test1", setAdcModel]);
		useADCModelsSpy.mockReturnValue({
			adcModels: testModels,
			fetchAdcModels: vi.fn(),
		});

		render(<ADCModel checked={true} isReadonly={true} />);
		expect(screen.queryByDisplayValue("test1")).not.toBeNull();

		// adc switch on→off
		const checkboxAdc = screen.getByRole("checkbox", { name: "ADC" });
		expect(checkboxAdc).not.toBeNull();
		expect(checkboxAdc?.getAttribute("checked")).not.toBeNull();
		fireEvent.click(checkboxAdc);
		expect(setAdcEnabled).toBeCalledWith(false);
	});
});
