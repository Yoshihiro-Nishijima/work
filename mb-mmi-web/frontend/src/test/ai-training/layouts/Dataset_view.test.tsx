import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as CreateDatasetView from "~/features/ai-training/components/CreateDatasetView";
import * as OptionView from "~/features/ai-training/components/OptionView";
import { Dataset } from "~/features/ai-training/layouts/Dataset";

// 子ビューをスパイして単純な出力へ差し替え
const createDatasetViewSpy = vi.spyOn(CreateDatasetView, "CreateDatasetView");
createDatasetViewSpy.mockReturnValue(<div>CreateDatasetView</div>);
const optionViewSpy = vi.spyOn(OptionView, "OptionView");
optionViewSpy.mockReturnValue(<div>OptionView</div>);

const getTab = (name: string) => screen.getByRole("tab", { name });
const expectSelected = (name: string) =>
	expect(getTab(name).getAttribute("aria-selected")).toBe("true");
const expectNotSelected = (name: string) =>
	expect(getTab(name).getAttribute("aria-selected")).toBe("false");

const expectDisabled = (name: string) => {
	const el = getTab(name);
	const ariaDisabled = el.getAttribute("aria-disabled") === "true";
	const propDisabled = (el as HTMLButtonElement).hasAttribute("disabled");
	expect(ariaDisabled || propDisabled).toBe(true);
};

describe("Dataset Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("初期表示: CREATE NEW DATASET タブ選択 & OPTION disabled", () => {
		render(<Dataset />);
		// タブ存在 (存在確認は null でないことをチェック)
		expect(getTab("CREATE NEW DATASET")).not.toBeNull();
		expect(getTab("OPTION")).not.toBeNull();

		// 状態 (初期 index=0 想定)
		expectSelected("CREATE NEW DATASET");
		expectNotSelected("OPTION");
		expectDisabled("OPTION");
		expect(createDatasetViewSpy).toBeCalled();
		expect(optionViewSpy).not.toBeCalled();
	});

	test("OPTION クリック試行: disabled のため遷移しない", async () => {
		render(<Dataset />);
		const user = userEvent.setup();
		// CREATE NEW DATASET選択
		await user.click(getTab("CREATE NEW DATASET"));

		const optionTab = getTab("OPTION");
		expectDisabled("OPTION");

		// pointer-events:none で userEvent が失敗するため強制クリック
		fireEvent.click(optionTab);

		// 遷移していないこと
		expectSelected("CREATE NEW DATASET");
		expectNotSelected("OPTION");
		expect(optionViewSpy).not.toBeCalled();
	});
});
