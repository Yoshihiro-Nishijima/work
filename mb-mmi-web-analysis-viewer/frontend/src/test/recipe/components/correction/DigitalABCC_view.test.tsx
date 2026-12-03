import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DigitalABCC } from "~/features/recipe/components/correction";
import * as useDigitalABCC from "~/features/recipe/hooks";
import * as useJobType from "~/features/recipe/hooks";

const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const useDigitalABCCSpy = vi.spyOn(useDigitalABCC, "useDigitalABCC");

describe("DigitalABCC Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("JobTypeがCameraのとき表示しない", () => {
		useJobTypeSpy.mockReturnValue("Camera");
		useDigitalABCCSpy.mockReturnValue([
			{ enabled: true, method: "Global Linear Correction" },
			vi.fn(),
		]);
		const { container } = render(<DigitalABCC />);
		// 何も描画されない
		expect(container.firstChild).toBeNull();
	});

	test("JobTypeがTrainable D2Dのとき表示しない", () => {
		useJobTypeSpy.mockReturnValue("Trainable D2D");
		useDigitalABCCSpy.mockReturnValue([
			{ enabled: true, method: "Global Linear Correction" },
			vi.fn(),
		]);
		const { container } = render(<DigitalABCC />);
		// 何も描画されない
		expect(container.firstChild).toBeNull();
	});

	test("JobTypeがTrainable D2DBのとき表示しない", () => {
		useJobTypeSpy.mockReturnValue("Trainable D2DB");
		useDigitalABCCSpy.mockReturnValue([
			{ enabled: true, method: "Global Linear Correction" },
			vi.fn(),
		]);
		const { container } = render(<DigitalABCC />);
		// 何も描画されない
		expect(container.firstChild).toBeNull();
	});

	test("JobTypeがMatchingで abcc.enabled=true, abcc.methodがGlobal Linear Correction のとき入力が表示される", () => {
		useJobTypeSpy.mockReturnValue("Matching");
		useDigitalABCCSpy.mockReturnValue([
			{
				enabled: true,
				method: "Global Linear Correction",
				shadows: 0,
				midtones: 128,
				highlights: 255,
			},
			vi.fn(),
		]);

		render(<DigitalABCC />);

		// Digital ABCC ラベルが存在
		expect(screen.queryByText("Digital ABCC")).not.toBeNull();

		// Shadows の確認
		expect(screen.queryByText("Shadows")).not.toBeNull();
		expect(screen.queryByDisplayValue("0")).not.toBeNull();
		expect(screen.queryByDisplayValue("0")?.getAttribute("max")).toBe("255");
		expect(screen.queryByDisplayValue("0")?.getAttribute("min")).toBe("-1");
		expect(screen.queryByDisplayValue("0")?.getAttribute("step")).toBe("1");

		// Midtones の確認
		expect(screen.queryByText("Midtones")).not.toBeNull();
		expect(screen.queryByDisplayValue("128")).not.toBeNull();
		expect(screen.queryByDisplayValue("128")?.getAttribute("max")).toBe("255");
		expect(screen.queryByDisplayValue("128")?.getAttribute("min")).toBe("0");
		expect(screen.queryByDisplayValue("128")?.getAttribute("step")).toBe("1");

		// Highlights の確認
		expect(screen.queryByText("Highlights")).not.toBeNull();
		expect(screen.queryByDisplayValue("255")).not.toBeNull();
		expect(screen.queryByDisplayValue("255")?.getAttribute("max")).toBe("255");
		expect(screen.queryByDisplayValue("255")?.getAttribute("min")).toBe("-1");
		expect(screen.queryByDisplayValue("255")?.getAttribute("step")).toBe("1");

		// すべて表示されていることを確認
		const inputs = screen.getAllByDisplayValue(/^(0|128|255)$/);
		for (const input of inputs) {
			expect((input as HTMLInputElement).disabled).toBe(false);
		}
	});

	test("JobTypeがMatchingで abcc.enabled=false, abcc.methodがGlobal Linear Correction のとき入力が表示されない", () => {
		useJobTypeSpy.mockReturnValue("Matching");
		useDigitalABCCSpy.mockReturnValue([
			{
				enabled: false,
				method: "Global Linear Correction",
				shadows: 0,
				midtones: 128,
				highlights: 255,
			},
			vi.fn(),
		]);

		render(<DigitalABCC />);

		// すべて表示されていないことを確認
		const inputs = screen.getAllByDisplayValue(/^(0|128|255)$/);
		for (const input of inputs) {
			expect((input as HTMLInputElement).disabled).toBe(true);
		}
	});

	test("JobTypeがMatchingで abcc.enabled=true, abcc.methodがDeep Curve Estimation のとき入力が表示される", () => {
		useJobTypeSpy.mockReturnValue("Matching");
		useDigitalABCCSpy.mockReturnValue([
			{
				enabled: true,
				method: "Deep Curve Estimation",
				percentileThreshold: 0,
				downscalingFactor: 8,
				contrastGain: 1.5,
				brightnessBias: 0,
			},
			vi.fn(),
		]);

		render(<DigitalABCC />);

		// Percentile Threshold の確認
		expect(screen.queryByText("Percentile Threshold")).not.toBeNull();
		expect(screen.queryByDisplayValue("0.00")).not.toBeNull();
		expect(screen.queryByDisplayValue("0.00")?.getAttribute("max")).toBe("95");
		expect(screen.queryByDisplayValue("0.00")?.getAttribute("min")).toBe("0");
		expect(screen.queryByDisplayValue("0.00")?.getAttribute("step")).toBe(
			"0.01",
		);

		// Downscaling Factor の確認
		expect(screen.queryByText("Downscaling Factor")).not.toBeNull();
		expect(screen.queryByDisplayValue("8")).not.toBeNull();
		expect(screen.queryByDisplayValue("8")?.getAttribute("max")).toBe("20");
		expect(screen.queryByDisplayValue("8")?.getAttribute("min")).toBe("1");
		expect(screen.queryByDisplayValue("8")?.getAttribute("step")).toBe("1");

		// Contrast Gain の確認
		expect(screen.queryByText("Contrast Gain")).not.toBeNull();
		expect(screen.queryByDisplayValue("1.5")).not.toBeNull();
		expect(screen.queryByDisplayValue("1.5")?.getAttribute("max")).toBe("5");
		expect(screen.queryByDisplayValue("1.5")?.getAttribute("min")).toBe("0.1");
		expect(screen.queryByDisplayValue("1.5")?.getAttribute("step")).toBe("0.1");

		// Brightness Bias の確認
		expect(screen.queryByText("Brightness Bias")).not.toBeNull();
		const biasInputs = screen.getAllByDisplayValue("0");
		expect(biasInputs.length).toBeGreaterThan(0);
		const biasInput = biasInputs[biasInputs.length - 1]; // 最後の "0" が Brightness Bias
		expect(biasInput?.getAttribute("max")).toBe("50");
		expect(biasInput?.getAttribute("min")).toBe("0");
		expect(biasInput?.getAttribute("step")).toBe("1");

		// すべて表示されていることを確認
		const inputs = document.querySelectorAll('input[type="number"]');
		for (const input of inputs) {
			expect((input as HTMLInputElement).disabled).toBe(false);
		}
	});

	test("JobTypeがMatchingで abcc.enabled=false, abcc.methodがDeep Curve Estimation のとき入力が表示されない", () => {
		useJobTypeSpy.mockReturnValue("Matching");
		useDigitalABCCSpy.mockReturnValue([
			{
				enabled: false,
				method: "Deep Curve Estimation",
				percentileThreshold: 0,
				downscalingFactor: 8,
				contrastGain: 1.5,
				brightnessBias: 0,
			},
			vi.fn(),
		]);

		render(<DigitalABCC />);

		// すべて表示されていないことを確認
		const inputs = document.querySelectorAll('input[type="number"]');
		for (const input of inputs) {
			expect((input as HTMLInputElement).disabled).toBe(true);
		}
	});

	test("abcc.enabled=false のときチェックボックスをクリックすると updateABCC が呼ばれる", () => {
		useJobTypeSpy.mockReturnValue("Matching");
		const updateABCC = vi.fn();
		useDigitalABCCSpy.mockReturnValue([
			{
				enabled: false,
				method: "Deep Curve Estimation",
			},
			updateABCC,
		]);

		const { container } = render(<DigitalABCC />);

		// チェックボックスを取得してクリック
		const checkbox = container.querySelector(
			'input[type="checkbox"]',
		) as HTMLInputElement;
		expect(checkbox).not.toBeNull();
		fireEvent.click(checkbox);

		// updateABCC が { enabled: true } で呼ばれることを確認
		expect(updateABCC).toHaveBeenCalledWith({ enabled: true });
	});
});
