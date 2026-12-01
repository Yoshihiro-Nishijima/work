import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements/TitleBar";
import { Recipe } from "~/features/misc/layouts/Recipe";
import * as RecipeModule from "~/features/recipe";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------
// Recipe.tsx内で使用しているローカル変数
const HEADER_HEIGHT = "36px";

const TitleBarSpy = vi.spyOn(TitleBar, "TitleBar");
TitleBarSpy.mockReturnValue(<div>TitleBar</div>);
const RecipeCommonParameterSpy = vi.spyOn(
	RecipeModule,
	"RecipeCommonParameter",
);
RecipeCommonParameterSpy.mockReturnValue(<div>RecipeCommonParameter</div>);
const RecipeModeParameterSpy = vi.spyOn(RecipeModule, "RecipeModeParameter");
RecipeModeParameterSpy.mockReturnValue(<div>RecipeModeParameter</div>);
const ReExecuteSpy = vi.spyOn(RecipeModule, "ReExecute");
ReExecuteSpy.mockReturnValue(<div>ReExecute</div>);

describe("Recipe Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示", async () => {
		const { queryByText } = render(<Recipe />);

		expect(queryByText("RecipeCommonParameter")).not.toBeNull();
		expect(queryByText("RecipeModeParameter")).not.toBeNull();
		expect(queryByText("ReExecute")).not.toBeNull();
		expect(TitleBarSpy).toBeCalledWith(
			{ title: "Recipe", sx: { height: HEADER_HEIGHT }, enableShadow: true },
			{},
		);
	});
});
