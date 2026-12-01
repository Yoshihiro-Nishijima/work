import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DesignSwitch } from "~/features/recipe/components/common";
import * as useSetDesignEnabled from "~/features/recipe/hooks";

const useSetDesignEnabledSpy = vi.spyOn(
	useSetDesignEnabled,
	"useSetDesignEnabled",
);

describe("DesignSwitch Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	//readonly=false
	test("DesignSwitchの描画確認(checked=false readonly=false hidden='false'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		render(<DesignSwitch checked={false} readonly={false} hidden={false} />);

		//desgin switch off→on
		const checkboxDesign = screen.getByRole("checkbox", { name: "Design" });
		expect(checkboxDesign).not.toBeNull();
		expect(checkboxDesign?.getAttribute("checked")).toBeNull();
		fireEvent.click(checkboxDesign);
		expect(setDesignEnabled).toBeCalledWith(true);
	});

	test("DesignSwitchの描画確認(checked=true readonly=false hidden='false'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		render(<DesignSwitch checked={true} readonly={false} hidden={false} />);

		//desgin switch on→off
		const checkboxDesign = screen.getByRole("checkbox", { name: "Design" });
		expect(checkboxDesign).not.toBeNull();
		expect(checkboxDesign?.getAttribute("checked")).not.toBeNull();
		fireEvent.click(checkboxDesign);
		expect(setDesignEnabled).toBeCalledWith(false);
	});

	//以降はボタンクリックできないパターン
	test("DesignSwitchの描画確認(checked=false readonly=false hidden='true'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		const { container } = render(
			<DesignSwitch checked={false} readonly={false} hidden={true} />,
		);

		// hidden=true のとき FormControlLabel に visibility: hidden が適用される
		const formControlLabel = container.querySelector("label");
		expect(formControlLabel).not.toBeNull();
		const visibility = getComputedStyle(formControlLabel as Element).visibility;
		expect(visibility).toBe("hidden");
	});

	test("DesignSwitchの描画確認(checked=true readonly=false hidden='true'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		const { container } = render(
			<DesignSwitch checked={true} readonly={false} hidden={true} />,
		);

		// hidden=true のとき FormControlLabel に visibility: hidden が適用される
		const formControlLabel = container.querySelector("label");
		expect(formControlLabel).not.toBeNull();
		const visibility = getComputedStyle(formControlLabel as Element).visibility;
		expect(visibility).toBe("hidden");
	});

	//readonly=true
	test("DesignSwitchの描画確認(checked=false readonly=true hidden='false'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		render(<DesignSwitch checked={false} readonly={true} hidden={false} />);
		const checkboxDesign = screen.getByRole("checkbox", { name: "Design" });
		fireEvent.click(checkboxDesign);
		// readonly=true なので onChange=undefined となり呼ばれない
		expect(setDesignEnabled).not.toBeCalled();
	});

	test("DesignSwitchの描画確認(checked=true readonly=true hidden='false'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		render(<DesignSwitch checked={true} readonly={true} hidden={false} />);

		const checkboxDesign = screen.getByRole("checkbox", { name: "Design" });
		fireEvent.click(checkboxDesign);
		// readonly=true なので onChange=undefined となり呼ばれない
		expect(setDesignEnabled).not.toBeCalled();
	});

	test("DesignSwitchの描画確認(checked=false readonly=true hidden='true'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		const { container } = render(
			<DesignSwitch checked={false} readonly={true} hidden={true} />,
		);

		// hidden=true のとき FormControlLabel に visibility: hidden が適用される
		const formControlLabel = container.querySelector("label");
		expect(formControlLabel).not.toBeNull();
		const visibility = getComputedStyle(formControlLabel as Element).visibility;
		expect(visibility).toBe("hidden");
	});

	test("DesignSwitchの描画確認(checked=true readonly=true hidden='true'のとき)", () => {
		const setDesignEnabled = vi.fn();
		useSetDesignEnabledSpy.mockReturnValue(setDesignEnabled);

		const { container } = render(
			<DesignSwitch checked={true} readonly={true} hidden={true} />,
		);

		// hidden=true のとき FormControlLabel に visibility: hidden が適用される
		const formControlLabel = container.querySelector("label");
		expect(formControlLabel).not.toBeNull();
		const visibility = getComputedStyle(formControlLabel as Element).visibility;
		expect(visibility).toBe("hidden");
	});
});
